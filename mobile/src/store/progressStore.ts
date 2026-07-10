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
import { calculateEffectiveWpm, countsForSpeed } from '../utils/scoring';
import { logger } from '../utils/logger';
import { DEMO_USER_ID } from '../utils/demoSeed';

// Strategy: write to Firestore (source of truth) + mirror to AsyncStorage (offline cache).
// On load: try Firestore first, fall back to AsyncStorage if offline.

interface ProgressStore extends ProgressState {
  saveSession: (result: SessionResult, passageId: string, userId: string) => Promise<void>;
  loadProgress: (userId: string) => Promise<void>;
  getStats: () => UserStats;
}

const CACHE_KEY   = '@readflow_sessions';
const GRADE_ORDER = ['F', 'D', 'C', 'B', 'A', 'S'];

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

/** Returns a local-timezone date string like "2026-05-30" — avoids UTC conversion bugs. */
function localDateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function computeStats(sessions: ReadingSession[]): UserStats {
  if (sessions.length === 0) return emptyStats;

  const sorted = [...sessions].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  // Speed metrics only count sessions whose measured wpm we trust (excludes
  // skims and walk-aways). Comprehension and adjusted score use every session.
  const speedSessions = sessions.filter(x => countsForSpeed(x.validity));
  const effOf = (x: ReadingSession) => x.effectiveWpm ?? calculateEffectiveWpm(x.wpm, x.comprehensionScore);

  const totalWpm  = speedSessions.reduce((s, x) => s + x.wpm, 0);
  const totalEff  = speedSessions.reduce((s, x) => s + effOf(x), 0);
  const totalComp = sessions.reduce((s, x) => s + x.comprehensionScore, 0);
  const totalAdj  = sessions.reduce((s, x) => s + (x.adjustedScore ?? 0), 0);
  const bestWpm   = speedSessions.length ? Math.max(...speedSessions.map(x => x.wpm)) : 0;
  const bestGrade = sessions.reduce((best, x) => {
    const g = x.grade ?? 'F';
    return GRADE_ORDER.indexOf(g) > GRADE_ORDER.indexOf(best) ? g : best;
  }, 'F');

  // Streak — use local date strings so UTC+N timezones don't shift the day boundary
  let streak = 0;
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0); // local midnight
  for (let i = 0; i < 365; i++) {
    const dayStr = localDateStr(cursor);
    if (sessions.some(x => localDateStr(new Date(x.createdAt)) === dayStr)) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else if (i === 0) {
      // Today has no session yet — check yesterday before breaking
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  return {
    averageWpm: speedSessions.length ? Math.round(totalWpm / speedSessions.length) : 0,
    averageEffectiveWpm: speedSessions.length ? Math.round(totalEff / speedSessions.length) : 0,
    averageComprehension: Math.round(totalComp / sessions.length),
    averageAdjustedScore: Math.round(totalAdj / sessions.length),
    streak,
    totalSessions: sessions.length,
    lastSessionWpm: sorted[0].wpm,
    lastSessionDate: sorted[0].createdAt,
    bestWpm,
    bestGrade,
  };
}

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

    // Optimistic local update first so UI responds instantly
    set({ sessions: updated, stats: computeStats(updated) });

    // Persist to AsyncStorage cache (non-critical — optimistic update already applied)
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

    // 1. Load from AsyncStorage — fast (~5ms). Clear loading state immediately
    //    so the UI renders without waiting for the network.
    const cachedRaw = await AsyncStorage.getItem(`${CACHE_KEY}_${userId}`);
    let hydrated = false;
    if (cachedRaw) {
      try {
        const parsed = JSON.parse(cachedRaw);
        if (Array.isArray(parsed)) {
          set({ sessions: parsed as ReadingSession[], stats: computeStats(parsed), isLoading: false });
          hydrated = true;
        }
      } catch (err) {
        logger.warn('[progress] corrupt cache — clearing', err);
        await AsyncStorage.removeItem(`${CACHE_KEY}_${userId}`);
      }
    }
    if (!hydrated) {
      set({ isLoading: false }); // New user (or bad cache) — show empty state
    }

    // Demo user is fully local — skip Firestore.
    if (userId === DEMO_USER_ID) return;

    // 2. Background Firestore sync — updates UI if fresher data exists,
    //    but never blocks the screen from showing.
    try {
      const q = query(
        collection(db, 'sessions'),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc'),
        limit(200),
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        const sessions = snap.docs.map(d => firestoreToSession(d.id, d.data() as FirestoreSessionDoc));
        await AsyncStorage.setItem(`${CACHE_KEY}_${userId}`, JSON.stringify(sessions));
        set({ sessions, stats: computeStats(sessions) });
      }
    } catch (err) {
      logger.warn('[progress] Firestore sync failed — showing cached data', err);
    }
  },

  getStats: () => get().stats,
}));
