// Realistic demo sessions so the app "feels alive" for the demo account.
// Sessions span the last ~30 days with a modest upward trend so charts,
// insights, and streaks all have something meaningful to render.

import { ReadingSession, DifficultyLevel, UserStats } from '../types';
import { SAMPLE_PASSAGES } from '../constants/passages';
import { calculateEffectiveWpm } from './scoring';
import { addDaysStr, localDateStr, todayStr } from './dates';

export const DEMO_USER_ID = 'demo-user';
export const DEMO_EMAIL = 'demo@example.com';
export const DEMO_PASSWORD = 'password';

function pick<T>(arr: T[], seed: number): T {
  return arr[Math.abs(seed) % arr.length];
}

function gradeFor(adjusted: number): string {
  if (adjusted >= 95) return 'S';
  if (adjusted >= 85) return 'A';
  if (adjusted >= 70) return 'B';
  if (adjusted >= 55) return 'C';
  if (adjusted >= 40) return 'D';
  return 'F';
}

/** Build 28 sessions across the last 32 days, roughly one/day with rest days. */
export function buildDemoSessions(userId: string = DEMO_USER_ID): ReadingSession[] {
  const sessions: ReadingSession[] = [];
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;

  // Skip a few days randomly so the streak/consistency looks realistic.
  const skipDays = new Set([3, 9, 15, 22]);

  const passages = SAMPLE_PASSAGES.length ? SAMPLE_PASSAGES : [];
  const difficulties: DifficultyLevel[] = ['beginner', 'intermediate', 'advanced'];

  for (let d = 32; d >= 0; d--) {
    if (skipDays.has(d)) continue;

    const passage = pick(passages, d * 7);
    if (!passage) continue;

    // Trend: WPM improves slowly from ~180 → ~260 with day-to-day noise.
    const progress = 1 - d / 32; // 0 → 1
    const baseWpm = 180 + progress * 80;
    const noise = ((d * 37) % 30) - 15;
    const wpm = Math.round(baseWpm + noise);

    const comprehension = Math.min(100, Math.max(35, 65 + progress * 25 + (((d * 13) % 20) - 10)));
    const effectiveWpm = calculateEffectiveWpm(wpm, comprehension);
    const timeTaken = Math.round((passage.wordCount / wpm) * 60);
    const adjustedScore = Math.round((wpm / 400) * 40 + comprehension * 0.6);
    const difficulty = pick(difficulties, d);

    const createdAt = new Date(now - d * day - (d % 3) * 3_600_000).toISOString();

    sessions.push({
      id: `demo_${userId}_${d}`,
      userId,
      passageId: passage.id,
      wpm,
      comprehensionScore: Math.round(comprehension),
      timeTaken,
      difficultyLevel: difficulty,
      adjustedScore,
      grade: gradeFor(adjustedScore),
      effectiveWpm,
      validity: 'valid',
      regressions: Math.max(0, Math.round(3 - progress * 2 + ((d * 5) % 3))),
      timeToFirstScrollMs: 800 + ((d * 71) % 1200),
      createdAt,
    });
  }

  return sessions;
}

const GRADE_RANK = ['S', 'A', 'B', 'C', 'D', 'F'];

/**
 * Stats for the demo reader, derived from its local sessions.
 *
 * Real accounts take their stats from Firestore; the demo has none, so without
 * this the dashboard showed a full session list and chart beside "0 sessions"
 * and an em-dash for every figure.
 */
export function deriveDemoStats(sessions: ReadingSession[]): UserStats {
  const n = sessions.length;
  const avg = (pick: (s: ReadingSession) => number) =>
    n ? Math.round(sessions.reduce((sum, s) => sum + pick(s), 0) / n) : 0;

  const newest = [...sessions].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];

  // Consecutive days with a session, counting back from today — or from
  // yesterday, so an unbroken run is not shown as 0 before today's session.
  const days = new Set(sessions.map((s) => localDateStr(new Date(s.createdAt))));
  let day = days.has(todayStr()) ? todayStr() : addDaysStr(todayStr(), -1);
  let streak = 0;
  while (days.has(day)) {
    streak++;
    day = addDaysStr(day, -1);
  }

  const bestGrade = sessions
    .map((s) => s.grade)
    .filter((g) => GRADE_RANK.includes(g))
    .sort((a, b) => GRADE_RANK.indexOf(a) - GRADE_RANK.indexOf(b))[0];

  return {
    averageWpm: avg((s) => s.wpm),
    averageEffectiveWpm: avg((s) => s.effectiveWpm ?? 0),
    averageComprehension: avg((s) => s.comprehensionScore),
    averageAdjustedScore: avg((s) => s.adjustedScore),
    streak,
    totalSessions: n,
    lastSessionWpm: newest?.wpm ?? 0,
    lastSessionDate: newest?.createdAt ?? null,
    bestWpm: n ? Math.max(...sessions.map((s) => s.wpm)) : 0,
    bestGrade: bestGrade ?? '—',
  };
}
