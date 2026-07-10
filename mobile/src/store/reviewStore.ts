import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Question, ReviewItem } from '../types';
import { todayStr, addDaysStr, isDue, withinLastDays } from '../utils/dates';
import { logger } from '../utils/logger';

// Spaced-repetition retention layer (free, client-side, offline).
// After a passage is read, its comprehension questions become review cards that
// resurface on a spacing schedule (a simplified SM-2). Re-testing days later is
// what converts "I read it" into "I remember it" — the testing + spacing effects.

const STORAGE_KEY = '@readflow_reviews';
const WEEKLY_KEY = '@readflow_weekly_review';
const WEEKLY_WINDOW_DAYS = 7;
const WEEKLY_CAP = 25;

const START_EASE = 2.5;
const MIN_EASE = 1.3;
const MAX_EASE = 2.8;

interface ReviewState {
  items: Record<string, ReviewItem>; // keyed by questionId
  loaded: boolean;
  lastWeeklyReviewAt: string | null;
  loadReviews: (userId: string) => Promise<void>;
  enqueuePassage: (
    passageId: string,
    passageTitle: string,
    questions: Question[],
    userId: string,
  ) => Promise<void>;
  gradeItem: (questionId: string, correct: boolean, userId: string) => Promise<void>;
  markWeeklyReviewed: (userId: string) => Promise<void>;
  getDueItems: () => ReviewItem[];
  getWeeklyItems: () => ReviewItem[];
  getDueCount: () => number;
  getWeeklyCount: () => number;
  getTotalCount: () => number;
}

const keyFor = (userId: string) => `${STORAGE_KEY}_${userId}`;
const weeklyKeyFor = (userId: string) => `${WEEKLY_KEY}_${userId}`;

async function persist(userId: string, items: Record<string, ReviewItem>) {
  try {
    await AsyncStorage.setItem(keyFor(userId), JSON.stringify(items));
  } catch {
    // non-critical — state is live in memory
  }
}

export const useReviewStore = create<ReviewState>((set, get) => ({
  items: {},
  loaded: false,
  lastWeeklyReviewAt: null,

  loadReviews: async (userId) => {
    try {
      const [raw, weekly] = await Promise.all([
        AsyncStorage.getItem(keyFor(userId)),
        AsyncStorage.getItem(weeklyKeyFor(userId)),
      ]);
      let items: Record<string, ReviewItem> = {};
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            items = parsed as Record<string, ReviewItem>;
          }
        } catch (err) {
          logger.warn('[reviews] corrupt cache — clearing', err);
          await AsyncStorage.removeItem(keyFor(userId));
        }
      }
      set({ items, lastWeeklyReviewAt: weekly ?? null, loaded: true });
    } catch (err) {
      logger.warn('[reviews] load failed', err);
      set({ items: {}, lastWeeklyReviewAt: null, loaded: true });
    }
  },

  // Schedule a freshly-read passage's questions for future review. Existing items
  // are left untouched so re-reading never resets progress.
  enqueuePassage: async (passageId, passageTitle, questions, userId) => {
    const items = { ...get().items };
    const today = todayStr();
    let added = 0;

    for (const q of questions) {
      if (items[q.id]) continue;
      items[q.id] = {
        questionId: q.id,
        passageId,
        passageTitle,
        question: q,
        ease: START_EASE,
        interval: 0,
        repetitions: 0,
        lapses: 0,
        due: addDaysStr(today, 1), // first spaced review tomorrow
        lastReviewed: null,
        createdAt: today,
      };
      added++;
    }

    if (added > 0) {
      set({ items });
      await persist(userId, items);
    }
  },

  // Apply a simplified SM-2 update after a review answer.
  gradeItem: async (questionId, correct, userId) => {
    const items = { ...get().items };
    const item = items[questionId];
    if (!item) return;
    const today = todayStr();

    let { ease, interval, repetitions, lapses } = item;
    if (correct) {
      if (repetitions === 0) interval = 1;
      else if (repetitions === 1) interval = 3;
      else interval = Math.round(interval * ease);
      repetitions += 1;
      ease = Math.min(MAX_EASE, ease + 0.1);
    } else {
      repetitions = 0;
      interval = 1; // see it again tomorrow
      lapses += 1;
      ease = Math.max(MIN_EASE, ease - 0.2);
    }

    items[questionId] = {
      ...item,
      ease,
      interval,
      repetitions,
      lapses,
      due: addDaysStr(today, interval),
      lastReviewed: today,
    };
    set({ items });
    await persist(userId, items);
  },

  markWeeklyReviewed: async (userId) => {
    const today = todayStr();
    set({ lastWeeklyReviewAt: today });
    try {
      await AsyncStorage.setItem(weeklyKeyFor(userId), today);
    } catch {
      // non-critical
    }
  },

  getDueItems: () => Object.values(get().items).filter((it) => isDue(it.due)),
  // The week's learning: cards created in the last 7 days (capped), for a longer
  // consolidation pass — distinct from the daily due queue.
  getWeeklyItems: () =>
    Object.values(get().items)
      .filter((it) => withinLastDays(it.createdAt, WEEKLY_WINDOW_DAYS))
      .slice(0, WEEKLY_CAP),
  getDueCount: () => Object.values(get().items).filter((it) => isDue(it.due)).length,
  getWeeklyCount: () =>
    Object.values(get().items).filter((it) => withinLastDays(it.createdAt, WEEKLY_WINDOW_DAYS)).length,
  getTotalCount: () => Object.keys(get().items).length,
}));
