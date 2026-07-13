import { recommendDifficulty, getBestFitDifficulty } from '../adaptiveDifficulty';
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

describe('recommendDifficulty', () => {
  it('returns null for fewer than 3 sessions', () => {
    expect(recommendDifficulty([])).toBeNull();
    expect(recommendDifficulty([makeSession(), makeSession()])).toBeNull();
  });

  it('recommends advancing when comprehension is high and consistent', () => {
    const sessions = Array.from(
      { length: 7 },
      (_, i) => makeSession({
        id: `s${i}`,
        wpm: 240 + i,
        comprehensionScore: 85,
        difficultyLevel: 'intermediate',
        createdAt: new Date(Date.now() - i * 86400000).toISOString(),
      }),
    );
    const result = recommendDifficulty(sessions);
    expect(result?.level).toBe('advanced');
    expect(result?.confidence).toBe('medium');
  });

  it('recommends stepping back when comprehension is low', () => {
    const sessions = Array.from(
      { length: 7 },
      (_, i) => makeSession({
        id: `s${i}`,
        comprehensionScore: 40,
        difficultyLevel: 'advanced',
        createdAt: new Date(Date.now() - i * 86400000).toISOString(),
      }),
    );
    const result = recommendDifficulty(sessions);
    expect(result?.level).toBe('intermediate');
    expect(result?.confidence).toBe('high');
  });
});

describe('getBestFitDifficulty', () => {
  it('returns null for fewer than 5 sessions', () => {
    expect(getBestFitDifficulty([])).toBeNull();
  });

  it('returns the best difficulty based on performance', () => {
    const sessions = [
      makeSession({ id: 's1', difficultyLevel: 'beginner', comprehensionScore: 90, wpm: 200, createdAt: new Date(Date.now() - 86400000).toISOString() }),
      makeSession({ id: 's2', difficultyLevel: 'beginner', comprehensionScore: 85, wpm: 210, createdAt: new Date(Date.now() - 2 * 86400000).toISOString() }),
      makeSession({ id: 's3', difficultyLevel: 'intermediate', comprehensionScore: 95, wpm: 300, createdAt: new Date(Date.now() - 3 * 86400000).toISOString() }),
      makeSession({ id: 's4', difficultyLevel: 'intermediate', comprehensionScore: 90, wpm: 310, createdAt: new Date(Date.now() - 4 * 86400000).toISOString() }),
      makeSession({ id: 's5', difficultyLevel: 'advanced', comprehensionScore: 70, wpm: 250, createdAt: new Date(Date.now() - 5 * 86400000).toISOString() }),
    ];
    const result = getBestFitDifficulty(sessions);
    expect(result).toBe('intermediate');
  });
});
