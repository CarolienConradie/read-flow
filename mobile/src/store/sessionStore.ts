import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Passage,
  Question,
  SessionResult,
  SessionState,
  SessionFilters,
} from '../types';
import { SAMPLE_PASSAGES, SAMPLE_QUESTIONS } from '../constants/passages';
import { loadPassages as loadPassagesFromSource } from '../services/passageService';

const AUTO_SAVE_KEY = '@readflow_session_draft';

interface SessionStore extends SessionState {
  setFilters: (filters: Partial<SessionFilters>) => void;
  loadPassages: () => Promise<void>;
  loadPassage: (passageId?: string) => void;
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

export const useSessionStore = create<SessionStore>((set, get) => ({
  ...initialState,

  setFilters: (filters) => {
    set((s) => ({ filters: { ...s.filters, ...filters } }));
  },

  // Refresh the passage library from Firestore (falls back to cache/bundle).
  // Safe to call on every SessionSetup mount — never blocks or breaks the UI.
  loadPassages: async () => {
    try {
      const { passages, questionsByPassage } = await loadPassagesFromSource();
      if (passages.length === 0) return;
      set({ passages, questionsByPassage });

      // Make sure currentPassage still exists in the (possibly refreshed) library.
      const { currentPassage, filters } = get();
      const stillThere = currentPassage && passages.some((p) => p.id === currentPassage.id);
      if (!stillThere) {
        const pool = filterPassages(passages, filters);
        const next = (pool.length > 0 ? pool : passages)[0];
        set({ currentPassage: next, currentQuestions: questionsByPassage[next.id] ?? [] });
      }
    } catch {
      // Offline / no content — bundled fallback already in place.
    }
  },

  getFilteredPassages: () => {
    const { passages, filters } = get();
    return filterPassages(passages, filters);
  },

  loadPassage: (passageId) => {
    const { passages, questionsByPassage } = get();
    let passage: Passage;
    if (passageId) {
      passage = passages.find((p) => p.id === passageId)
        ?? get().getFilteredPassages()[0]
        ?? passages[0];
    } else {
      const pool = get().getFilteredPassages();
      const source = pool.length > 0 ? pool : passages;
      passage = source[Math.floor(Math.random() * source.length)];
    }
    const questions = questionsByPassage[passage.id] ?? [];
    set({ currentPassage: passage, currentQuestions: questions, sessionResult: null });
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
    } catch {
      // non-critical — silently ignore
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
    // Preserve the loaded library + the user's filters; pick a fresh currentPassage.
    const { passages, questionsByPassage, filters } = get();
    const pool = filterPassages(passages, filters);
    const next = (pool.length > 0 ? pool : passages)[0] ?? SAMPLE_PASSAGES[0];
    set({
      ...initialState,
      passages,
      questionsByPassage,
      filters,
      currentPassage: next,
      currentQuestions: next ? (questionsByPassage[next.id] ?? []) : [],
    });
  },
}));
