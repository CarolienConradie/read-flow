import AsyncStorage from '@react-native-async-storage/async-storage';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../config/firebase';
import { Passage, Question } from '../types';
import { SAMPLE_PASSAGES, SAMPLE_QUESTIONS } from '../constants/passages';
import { logger } from '../utils/logger';

// Phase 3: content moved out of the app bundle into Firestore.
// Strategy (offline-first, never throws):
//   1. Firestore `passages`/`questions` collections — the source of truth once seeded
//      (and where AI-generated / user-imported content will land in later phases).
//   2. AsyncStorage cache — last-known-good Firestore data, for fast/offline loads.
//   3. Bundled SAMPLE_PASSAGES — guarantees the app always has content on first run,
//      offline, or before Firestore is seeded.

const PASSAGES_CACHE_KEY = '@readflow_passages_v1';

export interface PassageLibrary {
  passages: Passage[];
  questionsByPassage: Record<string, Question[]>;
}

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

/**
 * Load the passage library: Firestore → cache → bundled fallback.
 * Never throws — on any failure it degrades to cached or bundled content.
 */
export async function loadPassages(): Promise<PassageLibrary> {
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

      try {
        await AsyncStorage.setItem(PASSAGES_CACHE_KEY, JSON.stringify(library));
      } catch (err) {
        logger.warn('[passages] cache write failed (best-effort)', err);
      }
      return library;
    }
  } catch (err) {
    // Offline, unauthenticated, or a missing index — all land here, and all
    // look identical to the user. Log so monitoring can tell them apart.
    logger.warn('[passages] Firestore load failed — falling back to cache/bundle', err);
  }

  // 2. AsyncStorage cache
  try {
    const raw = await AsyncStorage.getItem(PASSAGES_CACHE_KEY);
    if (raw) {
      const cached = JSON.parse(raw) as PassageLibrary;
      if (cached.passages?.length) return cached;
    }
  } catch (err) {
    logger.warn('[passages] cache read failed — falling back to bundle', err);
  }

  // 3. Bundled fallback
  return getBundledLibrary();
}
