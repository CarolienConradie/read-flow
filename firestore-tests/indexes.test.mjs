// The composite index that progressStore's history query depends on.
//
// Firestore auto-creates single-field indexes but NOT composite ones, so a
// `where` + `orderBy` on different fields fails with FAILED_PRECONDITION until
// the index exists. progressStore catches that and falls back to the cache, so
// the failure is invisible to the user — their history just never loads.
//
// Verified against the live project on 2026-10-06: it had zero composite
// indexes, so this query was failing in production for every user.

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const indexes = JSON.parse(
  readFileSync(resolve(here, '../firestore.indexes.json'), 'utf8'),
);

describe('firestore.indexes.json', () => {
  // progressStore.loadProgress:
  //   query(collection(db, 'sessions'),
  //         where('userId', '==', userId),
  //         orderBy('createdAt', 'desc'),
  //         limit(RECENT_LIMIT))
  test('covers the sessions history query', () => {
    const match = indexes.indexes.find(
      (i) =>
        i.collectionGroup === 'sessions' &&
        i.fields.length === 2 &&
        i.fields[0].fieldPath === 'userId' &&
        i.fields[0].order === 'ASCENDING' &&
        i.fields[1].fieldPath === 'createdAt' &&
        i.fields[1].order === 'DESCENDING',
    );
    assert.ok(
      match,
      'No composite index for sessions(userId ASC, createdAt DESC). ' +
        "progressStore's history query needs it, and without it that query " +
        'fails silently in production.',
    );
    assert.equal(match.queryScope, 'COLLECTION');
  });

  test('every index declares an order for each field', () => {
    for (const idx of indexes.indexes) {
      for (const f of idx.fields) {
        assert.ok(
          f.order || f.arrayConfig,
          `${idx.collectionGroup}.${f.fieldPath} has neither order nor arrayConfig`,
        );
      }
    }
  });
});
