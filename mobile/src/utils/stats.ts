import type { ReadingSession, UserStats } from '../types';
import { calculateEffectiveWpm, countsForSpeed, bestGradeOf } from './scoring';
import { calculateStreak } from './streak';
import { todayStr } from './dates';

// Stats derived from the sessions the client already holds.
//
// The design intent was a precomputed rollup at stats/{userId}, written by the
// onSessionWritten Cloud Function. That needs Blaze, which is off the table, so
// the document never exists — and reading it was a guaranteed miss on every
// load that left every figure at 0 while sessions sat in memory unused.
//
// Caveat: the store keeps only the most recent page of sessions, so totals and
// averages describe that page rather than all time. That is a limitation of
// deriving client-side, and still strictly better than showing zeros.

export const emptyStats: UserStats = {
  averageWpm: 0,
  averageEffectiveWpm: 0,
  averageComprehension: 0,
  averageAdjustedScore: 0,
  streak: 0,
  totalSessions: 0,
  lastSessionWpm: 0,
  lastSessionDate: null,
  bestWpm: 0,
  bestGrade: '—',
};

const mean = (xs: number[]): number =>
  xs.length === 0 ? 0 : Math.round(xs.reduce((a, b) => a + b, 0) / xs.length);

export function computeStats(
  sessions: readonly ReadingSession[],
  today: string = todayStr(),
): UserStats {
  if (sessions.length === 0) return { ...emptyStats };

  // Speed is only meaningful for sessions whose pace was plausible: a
  // scroll-to-the-end at 2400 wpm must not drag the average up or take the
  // personal best. Comprehension-side figures keep every session, because an
  // honest slow read is still a real data point.
  const speedSessions = sessions.filter((s) => countsForSpeed(s.validity));

  const effectiveWpmOf = (s: ReadingSession) =>
    s.effectiveWpm ?? calculateEffectiveWpm(s.wpm, s.comprehensionScore);

  const mostRecent = sessions.reduce((a, b) =>
    new Date(b.createdAt).getTime() > new Date(a.createdAt).getTime() ? b : a,
  );

  return {
    totalSessions: sessions.length,
    averageWpm: mean(speedSessions.map((s) => s.wpm)),
    averageEffectiveWpm: mean(speedSessions.map(effectiveWpmOf)),
    averageComprehension: mean(sessions.map((s) => s.comprehensionScore)),
    averageAdjustedScore: mean(sessions.map((s) => s.adjustedScore)),
    bestWpm: speedSessions.reduce((max, s) => Math.max(max, s.wpm), 0),
    bestGrade: sessions.reduce((best, s) => bestGradeOf(best, s.grade), '—'),
    lastSessionWpm: mostRecent.wpm,
    lastSessionDate: mostRecent.createdAt,
    streak: calculateStreak(sessions, today),
  };
}
