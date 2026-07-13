jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(() => Promise.resolve()),
  getItem: jest.fn(() => Promise.resolve(null)),
  removeItem: jest.fn(() => Promise.resolve()),
}));

import { useGoalStore } from '../goalStore';

beforeEach(() => {
  useGoalStore.setState({
    goal: { targetSessions: 1, reminderEnabled: false, reminderHour: 8, reminderMinute: 0 },
    todaySessions: 0,
    todayCompleted: false,
  });
});

describe('goalStore', () => {
  it('initializes with defaults', () => {
    const s = useGoalStore.getState();
    expect(s.goal.targetSessions).toBe(1);
    expect(s.todaySessions).toBe(0);
    expect(s.todayCompleted).toBe(false);
  });

  it('getTodayProgress returns 0 when no sessions', () => {
    expect(useGoalStore.getState().getTodayProgress()).toBe(0);
  });

  it('getTodayProgress returns correct ratio', () => {
    useGoalStore.setState({ todaySessions: 2, goal: { targetSessions: 4, reminderEnabled: false, reminderHour: 8, reminderMinute: 0 } });
    expect(useGoalStore.getState().getTodayProgress()).toBe(0.5);
  });

  it('getTodayProgress caps at 1', () => {
    useGoalStore.setState({ todaySessions: 5, goal: { targetSessions: 3, reminderEnabled: false, reminderHour: 8, reminderMinute: 0 } });
    expect(useGoalStore.getState().getTodayProgress()).toBe(1);
  });
});
