import AsyncStorage from '@react-native-async-storage/async-storage';
import { collection, getDocs } from 'firebase/firestore';
import { z } from 'zod';
import { db } from '../config/firebase';
import { IS_DEMO_BUILD } from '../config/appMode';
import { Passage, Question } from '../types';
import { SAMPLE_PASSAGES, SAMPLE_QUESTIONS } from '../constants/passages';
import { logger } from '../utils/logger';

// Content loading, offline-first and never throwing:
//   1. Firestore `passages`/`questions` — the source of truth once seeded.
//   2. AsyncStorage — last-known-good Firestore data, for fast/offline loads.
//   3. Bundled SAMPLE_PASSAGES — always available, first run or offline.
//
// The cache tier used to trust whatever it found (`JSON.parse(raw) as
// PassageLibrary`, checking only that `passages` was non-empty). It had no
// schema version, no age limit and no shape check, and it outranks the bundled
// content — so a single bad write stuck permanently, and a partial one could
// serve passages with no questions at all, scoring the reader 0/0.

const PASSAGES_CACHE_KEY = '@readflow_passages_v1';

/** Bump when the cached shape changes; older envelopes are discarded. */
export const PASSAGE_CACHE_SCHEMA_VERSION = 2;

/** Beyond this the cache stops outranking the bundled content. */
export const CACHE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export interface PassageLibrary {
  passages: Passage[];
  questionsByPassage: Record<string, Question[]>;
}

// zod is already a dependency and used for forms; the content boundary
// deserves the same treatment, since this data outlives a single launch.
const passageSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  text: z.string().min(1),
  wordCount: z.number().int().positive(),
  difficultyLevel: z.enum(['beginner', 'intermediate', 'advanced']),
  topic: z.string(),
  category: z.enum(['science', 'psychology', 'lifestyle', 'general']),
  estimatedMinutes: z.number().nonnegative(),
});

const questionSchema = z.object({
  id: z.string().min(1),
  passageId: z.string().min(1),
  question: z.string().min(1),
  options: z.array(z.string()).min(2),
  correctAnswer: z.number().int().nonnegative(),
});

const librarySchema = z.object({
  passages: z.array(passageSchema).min(1),
  questionsByPassage: z.record(z.string(), z.array(questionSchema).min(1)),
});

const envelopeSchema = z.object({
  version: z.literal(PASSAGE_CACHE_SCHEMA_VERSION),
  savedAt: z.number(),
  library: librarySchema,
});

/** The content shipped in the binary — synchronous fallback, always available. */
export function getBundledLibrary(): PassageLibrary {
  return { passages: SAMPLE_PASSAGES, questionsByPassage: SAMPLE_QUESTIONS };
}

function groupQuestions(questions: Question[]): Record<string, Question[]> {
  const byPassage: Record<string, Question[]> = {};
  for (const q of questions) {
    (byPassage[q.passageId] ||= []).push(q);
  }
  return byPassage;
}

/** A library is only usable if at least one passage has questions to ask. */
function isUsable(library: PassageLibrary): boolean {
  return library.passages.some((p) => (library.questionsByPassage[p.id]?.length ?? 0) > 0);
}

async function readCache(): Promise<PassageLibrary | null> {
  let raw: string | null;
  try {
    raw = await AsyncStorage.getItem(PASSAGES_CACHE_KEY);
  } catch (err) {
    logger.warn('[passages] cache read failed — falling back to bundle', err);
    return null;
  }
  if (!raw) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    logger.warn('[passages] cache is not valid JSON — discarding', err);
    await discardCache();
    return null;
  }

  // Rejects older schema versions and anything written before the envelope
  // existed, both of which would previously have been served as-is.
  const result = envelopeSchema.safeParse(parsed);
  if (!result.success) {
    logger.warn('[passages] cache failed validation — discarding', result.error.message);
    await discardCache();
    return null;
  }

  if (Date.now() - result.data.savedAt > CACHE_MAX_AGE_MS) {
    logger.info('[passages] cache is stale — preferring bundled content');
    return null;
  }

  const library = result.data.library as PassageLibrary;
  if (!isUsable(library)) {
    logger.warn('[passages] cached library has no answerable passages — discarding');
    await discardCache();
    return null;
  }
  return library;
}

async function discardCache(): Promise<void> {
  try {
    await AsyncStorage.removeItem(PASSAGES_CACHE_KEY);
  } catch {
    // best-effort — the validation above rejects it again next time
  }
}

async function writeCache(library: PassageLibrary): Promise<void> {
  try {
    await AsyncStorage.setItem(
      PASSAGES_CACHE_KEY,
      JSON.stringify({
        version: PASSAGE_CACHE_SCHEMA_VERSION,
        savedAt: Date.now(),
        library,
      }),
    );
  } catch (err) {
    logger.warn('[passages] cache write failed (best-effort)', err);
  }
}

/**
 * Load the passage library: Firestore → cache → bundled fallback.
 * Never throws — on any failure it degrades to cached or bundled content.
 */
export async function loadPassages(): Promise<PassageLibrary> {
  // The public demo build has no Firestore: it reads the bundled set only.
  if (IS_DEMO_BUILD) return getBundledLibrary();

  // 1. Firestore (source of truth when populated)
  try {
    const [pSnap, qSnap] = await Promise.all([
      getDocs(collection(db, 'passages')),
      getDocs(collection(db, 'questions')),
    ]);

    if (!pSnap.empty) {
      const passages = pSnap.docs.map(
        (d) => ({ id: d.id, ...(d.data() as Omit<Passage, 'id'>) }) as Passage,
      );
      const questions = qSnap.docs.map(
        (d) => ({ id: d.id, ...(d.data() as Omit<Question, 'id'>) }) as Question,
      );
      const library: PassageLibrary = { passages, questionsByPassage: groupQuestions(questions) };

      // A half-seeded Firestore — passages present, questions missing — used to
      // be cached and served, giving the reader a quiz with no questions and a
      // comprehension score of 0.
      if (isUsable(library)) {
        await writeCache(library);
        return library;
      }
      logger.warn('[passages] Firestore has passages but no questions — ignoring it');
    }
  } catch (err) {
    // Offline, unauthenticated, or a missing index — all land here, and all
    // look identical to the user. Log so monitoring can tell them apart.
    logger.warn('[passages] Firestore load failed — falling back to cache/bundle', err);
  }

  // 2. AsyncStorage cache
  const cached = await readCache();
  if (cached) return cached;

  // 3. Bundled fallback
  return getBundledLibrary();
}
