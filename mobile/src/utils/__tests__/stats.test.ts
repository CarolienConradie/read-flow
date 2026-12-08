import { computeStats } from '../stats';
import type { ReadingSession } from '../../types';

// RF-26: stats came only from the stats/{userId} rollup written by
// onSessionWritten. That function needs Blaze and is not deployed, so the
// document never exists — and loadProgress left every figure at 0 on restart
// even with sessions loaded. The dashboard showed zeros until the user
// finished another session.

const session = (over: Partial<ReadingSession> = {}): ReadingSession => ({
  id: 's', userId: 'u', passageId: 'p',
  wpm: 250, comprehensionScore: 80, timeTaken: 60,
  difficultyLevel: 'intermediate', adjustedScore: 90, grade: 'B',
  effectiveWpm: 200, validity: 'valid', regressions: 0, timeToFirstScrollMs: 0,
  createdAt: new Date('2026-10-06T12:00:00').toISOString(),
  ...over,
});

describe('computeStats', () => {
  it('is all zeros for no sessions', () => {
    const s = computeStats([]);
    expect(s.totalSessions).toBe(0);
    expect(s.averageWpm).toBe(0);
    expect(s.bestWpm).toBe(0);
    expect(s.bestGrade).toBe('—');
    expect(s.lastSessionDate).toBeNull();
  });

  it('derives averages from the sessions it is given', () => {
    const s = computeStats([
      session({ wpm: 200, comprehensionScore: 70, effectiveWpm: 140, adjustedScore: 80 }),
      session({ wpm: 300, comprehensionScore: 90, effectiveWpm: 270, adjustedScore: 100 }),
    ]);
    expect(s.totalSessions).toBe(2);
    expect(s.averageWpm).toBe(250);
    expect(s.averageComprehension).toBe(80);
    expect(s.averageEffectiveWpm).toBe(205);
    expect(s.averageAdjustedScore).toBe(90);
  });

  it('excludes skims from speed averages but still counts them as sessions', () => {
    const s = computeStats([
      session({ wpm: 250, validity: 'valid' }),
      session({ wpm: 2400, validity: 'too_fast' }), // scrolled to the end
    ]);
    expect(s.totalSessions).toBe(2);
    expect(s.averageWpm).toBe(250);  // not 1325
    expect(s.bestWpm).toBe(250);     // a skim is not a personal best
  });

  it('keeps the best grade rather than the most recent', () => {
    const s = computeStats([
      session({ grade: 'A', createdAt: new Date('2026-10-06T12:00:00').toISOString() }),
      session({ grade: 'S', createdAt: new Date('2026-10-05T12:00:00').toISOString() }),
    ]);
    expect(s.bestGrade).toBe('S');
  });

  it('takes last-session values from the most recent session, whatever the order', () => {
    const s = computeStats([
      session({ wpm: 111, createdAt: new Date('2026-10-04T12:00:00').toISOString() }),
      session({ wpm: 222, createdAt: new Date('2026-10-06T12:00:00').toISOString() }),
      session({ wpm: 333, createdAt: new Date('2026-10-05T12:00:00').toISOString() }),
    ]);
    expect(s.lastSessionWpm).toBe(222);
    expect(s.lastSessionDate).toBe(new Date('2026-10-06T12:00:00').toISOString());
  });

  it('computes the streak from local calendar days', () => {
    const s = computeStats([
      session({ createdAt: new Date('2026-10-06T12:00:00').toISOString() }),
      session({ createdAt: new Date('2026-10-05T12:00:00').toISOString() }),
    ], '2026-10-06');
    expect(s.streak).toBe(2);
  });

  it('survives sessions with legacy/missing optional fields', () => {
    const legacy = { ...session() } as ReadingSession;
    delete (legacy as Partial<ReadingSession>).effectiveWpm;
    delete (legacy as Partial<ReadingSession>).validity;
    const s = computeStats([legacy]);
    expect(s.totalSessions).toBe(1);
    expect(Number.isFinite(s.averageEffectiveWpm)).toBe(true);
  });

  it('never produces NaN when every session is excluded from speed', () => {
    const s = computeStats([session({ wpm: 3000, validity: 'too_fast' })]);
    expect(s.averageWpm).toBe(0);
    expect(s.bestWpm).toBe(0);
    expect(s.totalSessions).toBe(1);
  });
});
