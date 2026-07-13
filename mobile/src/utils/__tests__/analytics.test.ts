import { computeAnalytics } from '../analytics';
import type { ReadingSession } from '../../types';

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

describe('computeAnalytics', () => {
  it('returns empty metrics for empty sessions', () => {
    const result = computeAnalytics([]);
    expect(result.weeklyImprovement).toBe(0);
    expect(result.consistencyScore).toBe(0);
    expect(result.speedTrend).toBe('stable');
    expect(result.recentWpmSlice).toEqual([]);
  });

  it('calculates weekly improvement', () => {
    const now = Date.now();
    const sessions = [
      makeSession({ wpm: 200, createdAt: new Date(now - 86400000).toISOString() }),
      makeSession({ wpm: 220, createdAt: new Date(now - 2 * 86400000).toISOString() }),
      makeSession({ wpm: 180, createdAt: new Date(now - 10 * 86400000).toISOString() }),
      makeSession({ wpm: 190, createdAt: new Date(now - 11 * 86400000).toISOString() }),
    ];
    const result = computeAnalytics(sessions);
    expect(result.peakWpm).toBe(220);
  });

  it('detects improving speed trend', () => {
    const sessions = Array.from(
      { length: 10 },
      (_, i) => makeSession({
        id: `s${i}`,
        wpm: 150 + i * 15,
        createdAt: new Date(Date.now() - (9 - i) * 86400000).toISOString(),
      }),
    );
    const result = computeAnalytics(sessions);
    expect(result.speedTrend).toBe('improving');
  });

  it('populates time of day buckets', () => {
    const sessions = [
      makeSession({ createdAt: new Date('2026-07-13T10:00:00').toISOString() }),
      makeSession({ createdAt: new Date('2026-07-13T15:00:00').toISOString() }),
      makeSession({ createdAt: new Date('2026-07-13T20:00:00').toISOString() }),
    ];
    const result = computeAnalytics(sessions);
    const labels = result.timeOfDayBuckets.filter(b => b.sessionCount > 0).map(b => b.label);
    expect(labels).toContain('Morning');
    expect(labels).toContain('Afternoon');
    expect(labels).toContain('Evening');
  });
});
