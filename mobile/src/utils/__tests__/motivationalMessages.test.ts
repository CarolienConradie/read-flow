import { getMotivationalMessage, getStreakMilestoneMessage, getSessionCompletionMessage } from '../motivationalMessages';
import type { MotivationalMessage } from '../motivationalMessages';
import type { UserStats } from '../../types';
import type { PerformanceMetrics } from '../analytics';

function makeStats(overrides: Partial<UserStats> = {}): UserStats {
  return {
    averageWpm: 250,
    averageEffectiveWpm: 200,
    averageComprehension: 80,
    averageAdjustedScore: 85,
    streak: 0,
    totalSessions: 0,
    lastSessionWpm: 0,
    lastSessionDate: null,
    bestWpm: 0,
    bestGrade: '—',
    ...overrides,
  };
}

function makeMetrics(overrides: Partial<PerformanceMetrics> = {}): PerformanceMetrics {
  return {
    weeklyImprovement: 0,
    consistencyScore: 50,
    averageSessionDuration: 120,
    speedTrend: 'stable',
    comprehensionTrend: 'stable',
    bestDifficulty: null,
    bestCategory: null,
    bestTimeOfDay: null,
    peakWpm: 350,
    recentWpmSlice: [200, 220, 250],
    recentCompSlice: [80, 85, 75],
    weeklyStats: [],
    dailyActivity: [],
    timeOfDayBuckets: [],
    ...overrides,
  };
}

describe('getMotivationalMessage', () => {
  it('returns first session message for new users', () => {
    const msg = getMotivationalMessage({
      stats: makeStats(),
      metrics: null,
      todaySessions: 0,
      goalCompleted: false,
      isFirstEver: true,
    });
    expect(msg.headline).toContain('first session');
  });

  it('returns goal done message when goal is completed', () => {
    const msg = getMotivationalMessage({
      stats: makeStats({ totalSessions: 10 }),
      metrics: null,
      todaySessions: 1,
      goalCompleted: true,
      isFirstEver: false,
    });
    expect(['Daily goal hit ✓', 'Target reached ✓']).toContain(msg.headline);
  });

  it('returns streak message for longer streaks', () => {
    const msg = getMotivationalMessage({
      stats: makeStats({ streak: 5, totalSessions: 20, lastSessionDate: new Date().toISOString() }),
      metrics: null,
      todaySessions: 0,
      goalCompleted: false,
      isFirstEver: false,
    });
    expect(msg.headline).toContain('5');
  });
});

describe('getStreakMilestoneMessage', () => {
  it('returns milestone for known streaks', () => {
    expect(getStreakMilestoneMessage(7)).toContain('week');
    expect(getStreakMilestoneMessage(30)).toContain('30');
  });

  it('returns null for non-milestone streaks', () => {
    expect(getStreakMilestoneMessage(5)).toBeNull();
  });
});

describe('getSessionCompletionMessage', () => {
  it('returns personal best message', () => {
    expect(getSessionCompletionMessage(300, 90, true)).toContain('personal best');
  });

  it('returns comprehension-focused message', () => {
    expect(getSessionCompletionMessage(200, 40, false)).toContain('slower');
  });
});
