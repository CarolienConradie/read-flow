// Firestore security rules tests, run against the local emulator.
//
// `firebase deploy --only firestore:rules` ships these rules from CI, so they
// are production security config with no type checker and no compiler behind
// them — the only way to know they hold is to exercise them.
//
//   npm run test:rules
//
// Needs Java (the emulator is a JVM app). Plain `node --test`, no Jest: the
// emulator talks to the real firebase SDK, which fights React Native's Jest
// preset.

import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, updateDoc, deleteDoc, collection, getDocs } from 'firebase/firestore';

const here = dirname(fileURLToPath(import.meta.url));
const rules = readFileSync(resolve(here, '../firestore.rules'), 'utf8');

let env;
let alice;
let bob;
let anon;

/** Exactly the 13 fields progressStore.saveSession writes. */
const ALICE_SESSION = {
  userId: 'alice',
  passageId: 'p1',
  wpm: 300,
  comprehensionScore: 80,
  timeTaken: 60,
  difficultyLevel: 'intermediate',
  adjustedScore: 90,
  grade: 'A',
  effectiveWpm: 240,
  validity: 'valid',
  regressions: 2,
  timeToFirstScrollMs: 1200,
  createdAt: new Date(),
};

/** A session with one field replaced or added. */
const withField = (over) => ({ ...ALICE_SESSION, ...over });

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'readflow-rules-test',
    firestore: { host: '127.0.0.1', port: 8181, rules },
  });
  alice = env.authenticatedContext('alice').firestore();
  bob = env.authenticatedContext('bob').firestore();
  anon = env.unauthenticatedContext().firestore();
});

after(async () => {
  await env?.cleanup();
});

/** Seed a doc bypassing rules, so tests can exercise read/update/delete. */
async function seed(path, data) {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), path), data);
  });
}

describe('sessions — ownership', () => {
  test('a user may create their own session', async () => {
    await assertSucceeds(setDoc(doc(alice, 'sessions/s_create'), ALICE_SESSION));
  });

  test('a user may not create a session owned by someone else', async () => {
    await assertFails(
      setDoc(doc(bob, 'sessions/s_forge'), { ...ALICE_SESSION, userId: 'alice' }),
    );
  });

  test('a user may read their own session', async () => {
    await seed('sessions/s_read', ALICE_SESSION);
    await assertSucceeds(getDoc(doc(alice, 'sessions/s_read')));
  });

  test("a user may not read another user's session", async () => {
    await seed('sessions/s_private', ALICE_SESSION);
    await assertFails(getDoc(doc(bob, 'sessions/s_private')));
  });

  test("a user may not delete another user's session", async () => {
    await seed('sessions/s_del', ALICE_SESSION);
    await assertFails(deleteDoc(doc(bob, 'sessions/s_del')));
  });

  test('an anonymous visitor may not read sessions', async () => {
    await seed('sessions/s_anon', ALICE_SESSION);
    await assertFails(getDoc(doc(anon, 'sessions/s_anon')));
  });

  // RF-03. `allow update` validated only the pre-image, so the owner could
  // rewrite userId and hand the document to another account — injecting a
  // forged session into that user's history, where it feeds their averages.
  test('the owner may not reassign a session to another user', async () => {
    await seed('sessions/s_reassign', ALICE_SESSION);
    await assertFails(updateDoc(doc(alice, 'sessions/s_reassign'), { userId: 'bob' }));
  });

  test('the owner may still update their own session in place', async () => {
    await seed('sessions/s_update', ALICE_SESSION);
    await assertSucceeds(updateDoc(doc(alice, 'sessions/s_update'), { wpm: 310 }));
  });

  test('an update cannot smuggle in an invalid value', async () => {
    await seed('sessions/s_update2', ALICE_SESSION);
    await assertFails(updateDoc(doc(alice, 'sessions/s_update2'), { comprehensionScore: 500 }));
  });
});

// RF-16. Scoring is entirely client-side, so the rules were the only place a
// forged number could be stopped — and they checked nothing but ownership. A
// signed-in user could write wpm: 999999, grade: 'S' and arbitrary extra keys.
describe('sessions — field validation', () => {
  test('a complete, well-formed session is accepted', async () => {
    await assertSucceeds(setDoc(doc(alice, 'sessions/v_ok'), ALICE_SESSION));
  });

  test('a session missing a required field is rejected', async () => {
    const { grade, ...incomplete } = ALICE_SESSION;
    await assertFails(setDoc(doc(alice, 'sessions/v_missing'), incomplete));
  });

  test('unknown extra fields are rejected', async () => {
    await assertFails(
      setDoc(doc(alice, 'sessions/v_extra'), withField({ isAdmin: true })),
    );
  });

  test('comprehension above 100 is rejected', async () => {
    await assertFails(setDoc(doc(alice, 'sessions/v_comp'), withField({ comprehensionScore: 101 })));
  });

  test('negative comprehension is rejected', async () => {
    await assertFails(setDoc(doc(alice, 'sessions/v_negcomp'), withField({ comprehensionScore: -1 })));
  });

  test('an adjusted score above the 150 ceiling is rejected', async () => {
    await assertFails(setDoc(doc(alice, 'sessions/v_adj'), withField({ adjustedScore: 99999 })));
  });

  test('an absurd wpm is rejected', async () => {
    await assertFails(setDoc(doc(alice, 'sessions/v_wpm'), withField({ wpm: 999999 })));
  });

  test('a wpm that is high but physically reachable is accepted', async () => {
    // 244 words finished in one second is ~14,600 wpm. The validity
    // classifier's job is to call that a skim; the rules must still store it.
    await assertSucceeds(
      setDoc(doc(alice, 'sessions/v_fast'), withField({ wpm: 14640, validity: 'too_fast' })),
    );
  });

  test('an unknown grade is rejected', async () => {
    await assertFails(setDoc(doc(alice, 'sessions/v_grade'), withField({ grade: 'A+' })));
  });

  test('an unknown validity is rejected', async () => {
    await assertFails(setDoc(doc(alice, 'sessions/v_validity'), withField({ validity: 'perfect' })));
  });

  test('an unknown difficulty is rejected', async () => {
    await assertFails(setDoc(doc(alice, 'sessions/v_diff'), withField({ difficultyLevel: 'godlike' })));
  });

  test('a wrongly-typed field is rejected', async () => {
    await assertFails(setDoc(doc(alice, 'sessions/v_type'), withField({ wpm: '300' })));
  });

  test('a future-dated session is rejected', async () => {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await assertFails(setDoc(doc(alice, 'sessions/v_future'), withField({ createdAt: tomorrow })));
  });

  test('a session queued offline and flushed later is still accepted', async () => {
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    await assertSucceeds(setDoc(doc(alice, 'sessions/v_past'), withField({ createdAt: yesterday })));
  });
});

describe('passages and questions — client-read-only', () => {
  test('a signed-in user may read passages', async () => {
    await assertSucceeds(getDocs(collection(alice, 'passages')));
  });

  test('an anonymous visitor may not read passages', async () => {
    await assertFails(getDocs(collection(anon, 'passages')));
  });

  test('a user may not write passages', async () => {
    await assertFails(setDoc(doc(alice, 'passages/p_evil'), { text: 'x' }));
  });

  test('a user may not write questions', async () => {
    await assertFails(setDoc(doc(alice, 'questions/q_evil'), { question: 'x' }));
  });
});

describe('stats — server-written only', () => {
  test('a user may read their own stats', async () => {
    await seed('stats/alice', { averageWpm: 250, streak: 3 });
    await assertSucceeds(getDoc(doc(alice, 'stats/alice')));
  });

  test("a user may not read another user's stats", async () => {
    await seed('stats/alice', { averageWpm: 250, streak: 3 });
    await assertFails(getDoc(doc(bob, 'stats/alice')));
  });

  test('a user may not write their own stats', async () => {
    await assertFails(setDoc(doc(alice, 'stats/alice'), { averageWpm: 9999, streak: 999 }));
  });
});
