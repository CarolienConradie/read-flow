import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  collection,
  doc,
  setDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  Timestamp,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { ProgressState, ReadingSession, SessionResult, UserStats } from '../types';
import { calculateEffectiveWpm } from '../utils/scoring';
import { computeStats, emptyStats } from '../utils/stats';
import { logger } from '../utils/logger';
import { DEMO_USER_ID } from '../utils/demoSeed';
import { IS_DEMO_BUILD } from '../config/appMode';

// Strategy:
// - Recent sessions cached in AsyncStorage for offline & display, backed by a
//   capped Firestore query
// - Stats derived from those sessions (see utils/stats)
//
// The original design put a precomputed rollup at `stats/{userId}`, written by
// the onSessionWritten Cloud Function, so the client never aggregated. That
// function needs Blaze and is not deployed, so the rollup does not exist. If
// it is ever deployed, prefer it over the derivation — it would cover all
// sessions rather than the most recent page.

/**
 * The demo reader is fully local: its sessions live in AsyncStorage and its
 * stats are derived from them. In the public demo build every user is the demo
 * reader, and there is no Firestore to fall back to.
 */
const isLocalOnly = (userId: string) => IS_DEMO_BUILD || userId === DEMO_USER_ID;

interface ProgressStore extends ProgressState {
  saveSession: (result: SessionResult, passageId: string, userId: string) => Promise<void>;
  loadProgress: (userId: string) => Promise<void>;
  getStats: () => UserStats;
}

const CACHE_KEY   = '@readflow_sessions';
const RECENT_LIMIT = 20;

type FirestoreSessionDoc = Omit<ReadingSession, 'id' | 'createdAt'> & {
  createdAt: Timestamp | string;
};

function firestoreToSession(id: string, data: FirestoreSessionDoc): ReadingSession {
  return {
    id,
    userId:             data.userId,
    passageId:          data.passageId,
    wpm:                data.wpm,
    comprehensionScore: data.comprehensionScore,
    timeTaken:          data.timeTaken,
    difficultyLevel:    data.difficultyLevel,
    adjustedScore:      data.adjustedScore ?? 0,
    grade:              data.grade ?? 'F',
    effectiveWpm:       data.effectiveWpm ?? calculateEffectiveWpm(data.wpm, data.comprehensionScore),
    validity:           data.validity ?? 'valid',
    regressions:        data.regressions ?? 0,
    timeToFirstScrollMs: data.timeToFirstScrollMs ?? 0,
    createdAt:          data.createdAt instanceof Timestamp
                          ? data.createdAt.toDate().toISOString()
                          : data.createdAt,
  };
}

export const useProgressStore = create<ProgressStore>((set, get) => ({
  stats: emptyStats,
  sessions: [],
  isLoading: false,

  saveSession: async (result, passageId, userId) => {
    const id = `session_${userId}_${Date.now()}`;
    const now = new Date().toISOString();

    const newSession: ReadingSession = {
      id,
      userId,
      passageId,
      wpm:                result.wpm,
      comprehensionScore: result.comprehensionScore,
      timeTaken:          result.timeTaken,
      difficultyLevel:    result.difficultyLevel,
      adjustedScore:      result.adjustedScore,
      grade:              result.grade,
      effectiveWpm:       result.effectiveWpm,
      validity:           result.validity,
      regressions:        result.regressions,
      timeToFirstScrollMs: result.timeToFirstScrollMs,
      createdAt:          now,
    };

    const updated = [newSession, ...get().sessions];

    // Derived from the sessions themselves. This used to be an incremental
    // update seeded from `prev`, which came from the stats/{userId} rollup —
    // a document that never exists, so the running totals started from zero
    // on every launch and the streak was never recomputed at all.
    set({ sessions: updated, stats: computeStats(updated) });

    // Persist to AsyncStorage cache
    try {
      await AsyncStorage.setItem(`${CACHE_KEY}_${userId}`, JSON.stringify(updated));
    } catch (err) {
      logger.warn('[progress] AsyncStorage cache write failed', err);
    }

    // Demo user is fully local — skip Firestore.
    if (isLocalOnly(userId)) return;

    // Write to Firestore (non-blocking — failure doesn't break the session)
    try {
      await setDoc(doc(db, 'sessions', id), {
        userId,
        passageId,
        wpm:                result.wpm,
        comprehensionScore: result.comprehensionScore,
        timeTaken:          result.timeTaken,
        difficultyLevel:    result.difficultyLevel,
        adjustedScore:      result.adjustedScore,
        grade:              result.grade,
        effectiveWpm:       result.effectiveWpm,
        validity:           result.validity,
        regressions:        result.regressions,
        timeToFirstScrollMs: result.timeToFirstScrollMs,
        createdAt:          Timestamp.fromDate(new Date(now)),
      });
    } catch (err) {
      logger.warn('[progress] Firestore session write failed (queued locally)', err);
    }
  },

  loadProgress: async (userId) => {
    set({ isLoading: true });

    // 1. Load from AsyncStorage cache — fast (~5ms). Clear loading state
    //    immediately so the UI renders without waiting for the network.
    const cachedRaw = await AsyncStorage.getItem(`${CACHE_KEY}_${userId}`);
    let hydrated = false;
    if (cachedRaw) {
      try {
        const parsed = JSON.parse(cachedRaw);
        if (Array.isArray(parsed)) {
          set({ sessions: parsed as ReadingSession[], isLoading: false });
          hydrated = true;
        }
      } catch (err) {
        logger.warn('[progress] corrupt cache — clearing', err);
        await AsyncStorage.removeItem(`${CACHE_KEY}_${userId}`);
      }
    }
    if (!hydrated) {
      // New user (or bad cache) — show empty state with a loading skeleton
      // until the server returns data. We keep isLoading = true for the
      // Firestore fetch below; Dashboard's HomeSkeleton will handle it.
    }

    // Demo user is fully local — skip Firestore, but still derive stats from
    // the seeded sessions. Returning here without deriving left the demo
    // account showing a populated session list and chart beside a 0 streak,
    // 0 sessions and an em-dash for every figure.
    if (isLocalOnly(userId)) {
      set((state) => ({ stats: computeStats(state.sessions), isLoading: false }));
      return;
    }

    // NOTE: there used to be a getDoc on stats/{userId} here, described as the
    // primary performance win. It is written only by the onSessionWritten
    // Cloud Function, which needs Blaze and is not deployed, so the document
    // never exists — the read was a guaranteed miss on every load, and its
    // absence left every figure at 0. Stats are derived from the sessions
    // below instead. If the functions are ever deployed, prefer the rollup
    // here and fall back to the derivation.

    // 3. Fetch recent sessions (display only — not for aggregation).
    //    Limited to RECENT_LIMIT items so the dashboard and analytics
    //    screens have data for lists and charts without the cost of a
    //    full scan.
    try {
      const q = query(
        collection(db, 'sessions'),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc'),
        limit(RECENT_LIMIT),
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        const sessions = snap.docs.map(d => firestoreToSession(d.id, d.data() as FirestoreSessionDoc));
        await AsyncStorage.setItem(`${CACHE_KEY}_${userId}`, JSON.stringify(sessions));
        set({ sessions });
      }
    } catch (err) {
      logger.warn('[progress] Firestore sync failed — showing cached data', err);
    }

    // Derive stats from whatever sessions we ended up with — cache or server.
    set((state) => ({ stats: computeStats(state.sessions), isLoading: false }));
  },

  getStats: () => get().stats,
}));
