import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Passage,
  SessionResult,
  SessionState,
  SessionFilters,
} from '../types';
import { SAMPLE_PASSAGES, SAMPLE_QUESTIONS } from '../constants/passages';
import { loadPassages as loadPassagesFromSource } from '../services/passageService';
import { logger } from '../utils/logger';

const AUTO_SAVE_KEY = '@readflow_session_draft';

interface SessionStore extends SessionState {
  setFilters: (filters: Partial<SessionFilters>) => void;
  loadPassages: () => Promise<void>;
  loadPassage: (passageId?: string) => void;
  advancePassage: () => void;
  setRecentPassageIds: (ids: string[]) => void;
  getFilteredPassages: () => Passage[];
  startSession: () => void;
  pauseSession: () => void;
  resumeSession: () => void;
  endSession: () => number;
  setResult: (result: SessionResult) => void;
  autoSave: (elapsed: number, scrollProgress: number) => Promise<void>;
  clearAutoSave: () => Promise<void>;
  loadAutoSave: () => Promise<{ elapsed: number; scrollProgress: number } | null>;
  resetSession: () => void;
}

const defaultFilters: SessionFilters = { difficulty: 'any', category: 'any' };

// The bundled passages seed the store synchronously, so the Start button works
// the instant SessionSetup mounts (no async gap — preserves the Phase 1 fix).
// loadPassages() then refreshes from Firestore in the background.
const initialState: SessionState = {
  passages: SAMPLE_PASSAGES,
  questionsByPassage: SAMPLE_QUESTIONS,
  currentPassage: SAMPLE_PASSAGES[0],
  currentQuestions: SAMPLE_QUESTIONS[SAMPLE_PASSAGES[0].id] ?? [],
  recentPassageIds: [],
  sessionResult: null,
  isSessionActive: false,
  isPaused: false,
  startTime: null,
  pausedAt: null,
  pausedDuration: 0,
  filters: defaultFilters,
  autoSaveKey: null,
};

function filterPassages(passages: Passage[], filters: SessionFilters): Passage[] {
  return passages.filter((p) => {
    const diffOk = filters.difficulty === 'any' || p.difficultyLevel === filters.difficulty;
    const catOk = filters.category === 'any' || p.category === filters.category;
    return diffOk && catOk;
  });
}

/**
 * Choose the next passage to show: prefer one not read recently (and never the
 * one we're avoiding, e.g. the one just read). If every candidate has been read
 * recently, fall back to the least-recently-read so the library still rotates
 * instead of repeating — this stops "Read Another" handing back the same piece
 * (and re-showing questions you'd start to memorise).
 */
function pickNext(pool: Passage[], recentIds: string[], avoidId?: string): Passage {
  const fresh = pool.filter((p) => p.id !== avoidId && !recentIds.includes(p.id));
  if (fresh.length > 0) return fresh[Math.floor(Math.random() * fresh.length)];

  const candidates = pool.filter((p) => p.id !== avoidId);
  const arr = candidates.length > 0 ? candidates : pool;
  // recentIds is most-recent-first → a larger index (or absence) means read longer ago.
  const age = (id: string) => {
    const i = recentIds.indexOf(id);
    return i === -1 ? Infinity : i;
  };
  return [...arr].sort((a, b) => age(b.id) - age(a.id))[0];
}

export const useSessionStore = create<SessionStore>((set, get) => ({
  ...initialState,

  setFilters: (filters) => {
    set((s) => ({ filters: { ...s.filters, ...filters } }));
  },

  setRecentPassageIds: (ids) => set({ recentPassageIds: ids }),

  // Refresh the passage library from Firestore (falls back to cache/bundle).
  // Safe to call on every SessionSetup mount — never blocks or breaks the UI.
  loadPassages: async () => {
    try {
      const { passages, questionsByPassage } = await loadPassagesFromSource();
      if (passages.length === 0) return;
      set({ passages, questionsByPassage });

      // Make sure currentPassage still exists in the (possibly refreshed) library.
      const { currentPassage, filters, recentPassageIds } = get();
      const stillThere = currentPassage && passages.some((p) => p.id === currentPassage.id);
      if (!stillThere) {
        const pool = filterPassages(passages, filters);
        if (pool.length > 0) {
          const next = pickNext(pool, recentPassageIds, undefined);
          set({ currentPassage: next, currentQuestions: questionsByPassage[next.id] ?? [] });
        }
      }
    } catch {
      // Offline / no content — bundled fallback already in place.
    }
  },

  getFilteredPassages: () => {
    const { passages, filters } = get();
    return filterPassages(passages, filters);
  },

  // Pick a fresh passage to read next (respects filters, avoids the current one
  // and recently-read ones). Used by Shuffle, "Read Another", and stale-current sync.
  advancePassage: () => {
    const { passages, filters, recentPassageIds, currentPassage, questionsByPassage } = get();
    const pool = filterPassages(passages, filters);
    if (pool.length === 0) return;
    const next = pickNext(pool, recentPassageIds, currentPassage?.id);
    set({ currentPassage: next, currentQuestions: questionsByPassage[next.id] ?? [], sessionResult: null });
  },

  loadPassage: (passageId) => {
    // No id → pick the next fresh passage. Explicit id → load exactly that one
    // (e.g. the user tapped a specific passage in the list).
    if (!passageId) {
      get().advancePassage();
      return;
    }
    const { passages, questionsByPassage } = get();
    const passage = passages.find((p) => p.id === passageId)
      ?? get().getFilteredPassages()[0]
      ?? passages[0];
    set({ currentPassage: passage, currentQuestions: questionsByPassage[passage.id] ?? [], sessionResult: null });
  },

  startSession: () => {
    set({
      isSessionActive: true,
      isPaused: false,
      startTime: Date.now(),
      pausedAt: null,
      pausedDuration: 0,
      autoSaveKey: `session_${Date.now()}`,
    });
  },

  pauseSession: () => {
    if (!get().isSessionActive || get().isPaused) return;
    set({ isPaused: true, pausedAt: Date.now() });
  },

  resumeSession: () => {
    const { isPaused, pausedAt, pausedDuration } = get();
    if (!isPaused || !pausedAt) return;
    const addedPause = Date.now() - pausedAt;
    set({ isPaused: false, pausedAt: null, pausedDuration: pausedDuration + addedPause });
  },

  endSession: () => {
    const { startTime, pausedDuration, pausedAt } = get();
    const now = Date.now();
    const finalPausedDuration = pausedAt ? pausedDuration + (now - pausedAt) : pausedDuration;
    const activeMs = now - (startTime ?? now) - finalPausedDuration;
    const timeTaken = Math.max(Math.round(activeMs / 1000), 1);
    set({ isSessionActive: false, isPaused: false });
    return timeTaken;
  },

  setResult: (result) => set({ sessionResult: result }),

  autoSave: async (elapsed, scrollProgress) => {
    const { currentPassage, autoSaveKey } = get();
    if (!currentPassage || !autoSaveKey) return;
    try {
      await AsyncStorage.setItem(
        AUTO_SAVE_KEY,
        JSON.stringify({ passageId: currentPassage.id, elapsed, scrollProgress, savedAt: Date.now() })
      );
    } catch (err) {
      logger.debug('[session] autosave write failed', err);
    }
  },

  clearAutoSave: async () => {
    try { await AsyncStorage.removeItem(AUTO_SAVE_KEY); } catch {}
  },

  loadAutoSave: async () => {
    try {
      const raw = await AsyncStorage.getItem(AUTO_SAVE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      // discard saves older than 2 hours
      if (Date.now() - data.savedAt > 2 * 60 * 60 * 1000) {
        await AsyncStorage.removeItem(AUTO_SAVE_KEY);
        return null;
      }
      return { elapsed: data.elapsed, scrollProgress: data.scrollProgress };
    } catch {
      return null;
    }
  },

  resetSession: () => {
    // Preserve the library, filters and recent-read history; advance to a fresh
    // passage (never the one just read) so "Read Another" doesn't repeat it.
    const { passages, questionsByPassage, filters, recentPassageIds, currentPassage } = get();
    const pool = filterPassages(passages, filters);
    const next = pool.length > 0
      ? pickNext(pool, recentPassageIds, currentPassage?.id)
      : (passages[0] ?? SAMPLE_PASSAGES[0]);
    set({
      ...initialState,
      passages,
      questionsByPassage,
      filters,
      recentPassageIds,
      currentPassage: next,
      currentQuestions: next ? (questionsByPassage[next.id] ?? []) : [],
    });
  },
}));
