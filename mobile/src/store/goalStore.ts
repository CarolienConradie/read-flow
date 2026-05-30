import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface DailyGoal {
  targetSessions: number;      // default 1
  reminderEnabled: boolean;
  reminderHour: number;        // 0–23
  reminderMinute: number;
}

interface GoalState {
  goal: DailyGoal;
  todaySessions: number;
  todayCompleted: boolean;
  setGoal: (partial: Partial<DailyGoal>) => Promise<void>;
  recordSession: () => Promise<void>;
  loadGoal: () => Promise<void>;
  getTodayProgress: () => number;  // 0–1
}

const STORAGE_KEY = '@readflow_goal';
const SESSIONS_KEY = '@readflow_daily_sessions';

const DEFAULT_GOAL: DailyGoal = {
  targetSessions: 1,
  reminderEnabled: false,
  reminderHour: 8,
  reminderMinute: 0,
};

/** Local-timezone date string — avoids UTC offset shifting the day boundary. */
function todayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const useGoalStore = create<GoalState>((set, get) => ({
  goal: DEFAULT_GOAL,
  todaySessions: 0,
  todayCompleted: false,

  setGoal: async (partial) => {
    const updated = { ...get().goal, ...partial };
    set({ goal: updated });
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  },

  recordSession: async () => {
    const key = `${SESSIONS_KEY}_${todayKey()}`;
    const stored = await AsyncStorage.getItem(key);
    const count = stored ? parseInt(stored, 10) + 1 : 1;
    await AsyncStorage.setItem(key, String(count));
    const completed = count >= get().goal.targetSessions;
    set({ todaySessions: count, todayCompleted: completed });
  },

  loadGoal: async () => {
    const [goalRaw, sessionsRaw] = await Promise.all([
      AsyncStorage.getItem(STORAGE_KEY),
      AsyncStorage.getItem(`${SESSIONS_KEY}_${todayKey()}`),
    ]);
    const goal: DailyGoal = goalRaw ? { ...DEFAULT_GOAL, ...JSON.parse(goalRaw) } : DEFAULT_GOAL;
    const todaySessions = sessionsRaw ? parseInt(sessionsRaw, 10) : 0;
    set({ goal, todaySessions, todayCompleted: todaySessions >= goal.targetSessions });
  },

  getTodayProgress: () => {
    const { goal, todaySessions } = get();
    return Math.min(todaySessions / goal.targetSessions, 1);
  },
}));
