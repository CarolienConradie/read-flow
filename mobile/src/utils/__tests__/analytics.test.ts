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

describe('day grouping uses local calendar days', () => {
  // RF-33: these used to slice the UTC ISO string, so a session just after
  // local midnight in a positive-offset zone was attributed to the previous
  // day — the consistency score and heatmap then disagreed with the streak.
  const justAfterLocalMidnight = new Date('2026-10-06T00:30:00');

  // dailyActivity covers only recent days, so pin "now" to that day: with the
  // real clock these started failing once 2026-10-06 fell out of the window.
  beforeAll(() => {
    jest.useFakeTimers({ now: new Date('2026-10-06T23:45:00'), doNotFake: ['nextTick', 'setImmediate'] });
  });
  afterAll(() => {
    jest.useRealTimers();
  });

  const session = {
    id: 's1', userId: 'u', passageId: 'p', wpm: 250, comprehensionScore: 80,
    timeTaken: 60, difficultyLevel: 'beginner' as const, adjustedScore: 80,
    grade: 'B', createdAt: justAfterLocalMidnight.toISOString(),
  };

  it('attributes a just-after-midnight session to the local day', () => {
    const { dailyActivity } = computeAnalytics([session]);
    expect(dailyActivity.map((d) => d.date)).toContain('2026-10-06');
  });

  it('counts two sessions on the same local day as one active day', () => {
    const later = { ...session, id: 's2', createdAt: new Date('2026-10-06T23:30:00').toISOString() };
    const { dailyActivity } = computeAnalytics([session, later]);
    const forThatDay = dailyActivity.filter((d) => d.date === '2026-10-06');
    expect(forThatDay).toHaveLength(1);
    expect(forThatDay[0].sessionCount).toBe(2);
  });
});
