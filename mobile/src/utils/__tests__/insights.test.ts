import { generateInsights } from '../insights';
import type { ReadingSession } from '../../types';
import type { PerformanceMetrics } from '../analytics';

function makeSession(overrides: Partial<ReadingSession> = {}): ReadingSession {
  return {
    id: 's1',
    userId: 'u1',
    passageId: 'p1',
    wpm: 250,
    comprehensionScore: 80,
    timeTaken: 120,
    difficultyLevel: 'intermediate',
    adjustedScore: 85,
    grade: 'A',
    createdAt: new Date().toISOString(),
    effectiveWpm: 200,
    validity: 'valid',
    regressions: 0,
    timeToFirstScrollMs: 5000,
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

describe('generateInsights', () => {
  it('returns an array of insights', () => {
    const sessions = [makeSession()];
    const metrics = makeMetrics();
    const insights = generateInsights(sessions, metrics);
    expect(Array.isArray(insights)).toBe(true);
  });

  it('returns at most 6 insights', () => {
    const sessions = Array.from({ length: 20 }, (_, i) => makeSession({ id: `s${i}`, wpm: 200 + i }));
    const metrics = makeMetrics({
      recentWpmSlice: sessions.slice(-10).map(s => s.wpm),
      recentCompSlice: sessions.slice(-10).map(s => s.comprehensionScore),
      speedTrend: 'improving',
      weeklyImprovement: 15,
    });
    const insights = generateInsights(sessions, metrics);
    expect(insights.length).toBeLessThanOrEqual(6);
  });

  it('sorts warnings first', () => {
    const sessions = [makeSession()];
    const metrics = makeMetrics({ speedTrend: 'declining' });
    const insights = generateInsights(sessions, metrics);
    if (insights.length > 0) {
      expect(insights[0].sentiment).toBe('warning');
    }
  });
});
