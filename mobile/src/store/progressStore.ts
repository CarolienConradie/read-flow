import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  Timestamp,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { ProgressState, ReadingSession, SessionResult, UserStats } from '../types';
import { calculateEffectiveWpm, bestGradeOf } from '../utils/scoring';
import { calculateStreak } from '../utils/streak';
import { logger } from '../utils/logger';
import { DEMO_USER_ID } from '../utils/demoSeed';

// Strategy:
// - Precomputed stats at `stats/{userId}` (written by Cloud Function onSessionWritten)
// - Recent sessions cached in AsyncStorage for offline & display
// - No client-side aggregation of 1000+ sessions

interface ProgressStore extends ProgressState {
  saveSession: (result: SessionResult, passageId: string, userId: string) => Promise<void>;
  loadProgress: (userId: string) => Promise<void>;
  getStats: () => UserStats;
}

const CACHE_KEY   = '@readflow_sessions';
const RECENT_LIMIT = 20;

const emptyStats: UserStats = {
  averageWpm: 0,
  averageEffectiveWpm: 0,
  averageComprehension: 0,
  averageAdjustedScore: 0,
  streak: 0,
  totalSessions: 0,
  lastSessionWpm: 0,
  lastSessionDate: null,
  bestWpm: 0,
  bestGrade: '—',
};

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
    const prev = get().stats;

    // Incremental stats update — avoids client-side aggregation of all sessions.
    // The authoritative stats live in Firestore (stats/{userId}), written by
    // the onSessionWritten Cloud Function. This is an optimistic approximation.
    const n = prev.totalSessions;
    const fresh: UserStats = {
      ...prev,
      totalSessions: n + 1,
      lastSessionWpm: result.wpm,
      lastSessionDate: now,
      averageWpm: n > 0 ? Math.round((prev.averageWpm * n + result.wpm) / (n + 1)) : result.wpm,
      averageEffectiveWpm: n > 0
        ? Math.round((prev.averageEffectiveWpm * n + result.effectiveWpm) / (n + 1))
        : result.effectiveWpm,
      averageComprehension: n > 0
        ? Math.round((prev.averageComprehension * n + result.comprehensionScore) / (n + 1))
        : result.comprehensionScore,
      averageAdjustedScore: n > 0
        ? Math.round((prev.averageAdjustedScore * n + result.adjustedScore) / (n + 1))
        : result.adjustedScore,
      bestWpm: Math.max(prev.bestWpm, result.wpm),
      bestGrade: bestGradeOf(prev.bestGrade, result.grade),
      // Derived from the sessions themselves, not carried over from `prev`:
      // `...prev` never recomputed it, so the streak stayed 0 forever.
      streak: calculateStreak(updated),
    };

    set({ sessions: updated, stats: fresh });

    // Persist to AsyncStorage cache
    try {
      await AsyncStorage.setItem(`${CACHE_KEY}_${userId}`, JSON.stringify(updated));
    } catch (err) {
      logger.warn('[progress] AsyncStorage cache write failed', err);
    }

    // Demo user is fully local — skip Firestore.
    if (userId === DEMO_USER_ID) return;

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

    // Demo user is fully local — skip Firestore.
    if (userId === DEMO_USER_ID) {
      set({ isLoading: false });
      return;
    }

    // 2. Fetch precomputed stats from stats/{userId} (O(1) read, no client aggregation).
    //    This is the primary performance win: avoids fetching 1000+ sessions.
    try {
      const statsDoc = await getDoc(doc(db, 'stats', userId));
      if (statsDoc.exists()) {
        const data = statsDoc.data() as UserStats & { updatedAt?: unknown };
        set({
          stats: {
            averageWpm: data.averageWpm ?? 0,
            averageEffectiveWpm: data.averageEffectiveWpm ?? 0,
            averageComprehension: data.averageComprehension ?? 0,
            averageAdjustedScore: data.averageAdjustedScore ?? 0,
            streak: data.streak ?? 0,
            totalSessions: data.totalSessions ?? 0,
            lastSessionWpm: data.lastSessionWpm ?? 0,
            lastSessionDate: data.lastSessionDate ?? null,
            bestWpm: data.bestWpm ?? 0,
            bestGrade: data.bestGrade ?? '—',
          },
        });
      }
    } catch (err) {
      logger.warn('[progress] stats fetch failed', err);
    }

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

    // Recompute the streak from whatever sessions we ended up with (cache or
    // server). The authoritative rollup at stats/{userId} is written by a
    // Cloud Function that is not deployed, so its streak field is never
    // present and cannot be relied on.
    set((state) => ({
      stats: { ...state.stats, streak: calculateStreak(state.sessions) },
      isLoading: false,
    }));
  },

  getStats: () => get().stats,
}));
