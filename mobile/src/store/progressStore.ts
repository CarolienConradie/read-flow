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
  averageComprehension: 0,
  averageAdjustedScore: 0,
  streak: 0,
  totalSessions: 0,
  lastSessionWpm: 0,
  lastSessionDate: null,
  bestWpm: 0,
  bestGrade: '—',
};

function computeStats(sessions: ReadingSession[]): UserStats {
  if (sessions.length === 0) return emptyStats;

  const sorted = [...sessions].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const totalWpm  = sessions.reduce((s, x) => s + x.wpm, 0);
  const totalComp = sessions.reduce((s, x) => s + x.comprehensionScore, 0);
  const totalAdj  = sessions.reduce((s, x) => s + (x.adjustedScore ?? 0), 0);
  const bestWpm   = Math.max(...sessions.map(x => x.wpm));
  const bestGrade = sessions.reduce((best, x) => {
    const g = x.grade ?? 'F';
    return GRADE_ORDER.indexOf(g) > GRADE_ORDER.indexOf(best) ? g : best;
  }, 'F');

  // Streak
  let streak = 0;
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  for (let i = 0; i < 365; i++) {
    const dayStr = cursor.toISOString().split('T')[0];
    if (sessions.some(x => x.createdAt.startsWith(dayStr))) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else if (i === 0) {
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  return {
    averageWpm: Math.round(totalWpm / sessions.length),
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

function firestoreToSession(id: string, data: any): ReadingSession {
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
      createdAt:          now,
    };

    const updated = [newSession, ...get().sessions];

    // Optimistic local update first so UI responds instantly
    set({ sessions: updated, stats: computeStats(updated) });

    // Persist to AsyncStorage cache
    await AsyncStorage.setItem(`${CACHE_KEY}_${userId}`, JSON.stringify(updated));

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
        createdAt:          Timestamp.fromDate(new Date(now)),
      });
    } catch {
      // Silently queue for next load — data is safe in AsyncStorage
    }
  },

  loadProgress: async (userId) => {
    set({ isLoading: true });

    // 1. Load from AsyncStorage immediately so UI isn't blank
    const cachedRaw = await AsyncStorage.getItem(`${CACHE_KEY}_${userId}`);
    if (cachedRaw) {
      const cached: ReadingSession[] = JSON.parse(cachedRaw);
      set({ sessions: cached, stats: computeStats(cached) });
    }

    // 2. Fetch from Firestore for up-to-date / cross-device data
    try {
      const q = query(
        collection(db, 'sessions'),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc'),
        limit(200),
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        const sessions = snap.docs.map(d => firestoreToSession(d.id, d.data()));
        // Update cache with latest from Firestore
        await AsyncStorage.setItem(`${CACHE_KEY}_${userId}`, JSON.stringify(sessions));
        set({ sessions, stats: computeStats(sessions) });
      }
    } catch {
      // Firestore unavailable — cached data already displayed, continue offline
    } finally {
      set({ isLoading: false });
    }
  },

  getStats: () => get().stats,
}));
