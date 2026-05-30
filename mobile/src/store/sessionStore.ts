import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Passage,
  Question,
  SessionResult,
  SessionState,
  SessionFilters,
  DifficultyLevel,
  PassageCategory,
} from '../types';
import { SAMPLE_PASSAGES, SAMPLE_QUESTIONS } from '../constants/passages';

const AUTO_SAVE_KEY = '@readflow_session_draft';

interface SessionStore extends SessionState {
  setFilters: (filters: Partial<SessionFilters>) => void;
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

// Pre-load the first passage so the Start button is enabled the moment
// SessionSetupScreen mounts — no useEffect delay required.
const initialState: SessionState = {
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

export const useSessionStore = create<SessionStore>((set, get) => ({
  ...initialState,

  setFilters: (filters) => {
    set((s) => ({ filters: { ...s.filters, ...filters } }));
  },

  getFilteredPassages: () => {
    const { filters } = get();
    return SAMPLE_PASSAGES.filter((p) => {
      const diffOk = filters.difficulty === 'any' || p.difficultyLevel === filters.difficulty;
      const catOk = filters.category === 'any' || p.category === filters.category;
      return diffOk && catOk;
    });
  },

  loadPassage: (passageId) => {
    let passage: Passage;
    if (passageId) {
      passage = SAMPLE_PASSAGES.find((p) => p.id === passageId) ?? get().getFilteredPassages()[0] ?? SAMPLE_PASSAGES[0];
    } else {
      const pool = get().getFilteredPassages();
      const source = pool.length > 0 ? pool : SAMPLE_PASSAGES;
      passage = source[Math.floor(Math.random() * source.length)];
    }
    const questions = SAMPLE_QUESTIONS[passage.id] ?? [];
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
    set({ ...initialState, filters: get().filters }); // preserve user's filter choices
  },
}));
