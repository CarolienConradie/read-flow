import { UserStats } from '../types';
import { PerformanceMetrics } from './analytics';

export interface MotivationalMessage {
  headline: string;
  sub: string;
  cta: string;
}

type Context = {
  stats: UserStats;
  metrics: PerformanceMetrics | null;
  todaySessions: number;
  goalCompleted: boolean;
  isFirstEver: boolean;
};

const HOUR = new Date().getHours();

function timeGreeting(): string {
  if (HOUR >= 5  && HOUR < 12) return 'Good morning';
  if (HOUR >= 12 && HOUR < 17) return 'Good afternoon';
  if (HOUR >= 17 && HOUR < 21) return 'Good evening';
  return 'Good night';
}

// Pools for variety
const STREAK_MESSAGES = [
  (n: number) => ({ headline: `${n}-day streak 🔥`, sub: 'You\'re building a real reading habit.', cta: 'Keep it going' }),
  (n: number) => ({ headline: `${n} days straight`, sub: 'Consistency is the secret weapon.', cta: 'Day ' + (n + 1) + ' awaits' }),
  (n: number) => ({ headline: `${n} days in a row`, sub: 'Most people quit. You didn\'t.', cta: 'One more session' }),
];

const FIRST_SESSION_MSG: MotivationalMessage = {
  headline: 'Your first session',
  sub: 'Every expert was once a beginner. Let\'s measure your baseline.',
  cta: 'Start now',
};

const GOAL_DONE_MESSAGES: MotivationalMessage[] = [
  { headline: 'Daily goal hit ✓', sub: 'You\'ve done what you set out to do today.', cta: 'Go again for bonus' },
  { headline: 'Target reached ✓', sub: 'Habit locked in for today. Extra sessions count too.', cta: 'One more?' },
];

const IMPROVEMENT_MESSAGES: MotivationalMessage[] = [
  { headline: 'You\'re improving', sub: 'Your recent sessions are trending up. Stay on it.', cta: 'Keep training' },
  { headline: 'Progress is showing', sub: 'Speed and understanding are moving together — that\'s the goal.', cta: 'Another session' },
];

const COMPREHENSION_WARNING: MotivationalMessage = {
  headline: 'Slow down to absorb more',
  sub: 'Your comprehension is dipping. Reading a little slower is what makes it stick.',
  cta: 'Focus on understanding',
};

const RETURN_MESSAGES: MotivationalMessage[] = [
  { headline: 'Welcome back', sub: 'Pick up where you left off. It gets easier from here.', cta: 'Start session' },
  { headline: 'Good to see you', sub: 'A short session today keeps momentum alive.', cta: 'Let\'s read' },
];

const DEFAULT_MESSAGES: MotivationalMessage[] = [
  { headline: 'Ready to train?', sub: 'A focused 2-minute read sharpens more than you think.', cta: 'Start session' },
  { headline: 'Your next session awaits', sub: 'Small daily improvements compound into real skill.', cta: 'Let\'s go' },
  { headline: 'Train your reading', sub: 'The best readers aren\'t born — they practise.', cta: 'Start reading' },
];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function getMotivationalMessage(ctx: Context): MotivationalMessage {
  const { stats, metrics, todaySessions, goalCompleted, isFirstEver } = ctx;

  // Highest priority first
  if (isFirstEver) return FIRST_SESSION_MSG;

  if (goalCompleted && todaySessions >= 1) {
    return pick(GOAL_DONE_MESSAGES);
  }

  if (stats.streak >= 3) {
    const fn = pick(STREAK_MESSAGES);
    return fn(stats.streak);
  }

  if (metrics?.speedTrend === 'improving') {
    return pick(IMPROVEMENT_MESSAGES);
  }

  if (metrics && metrics.recentCompSlice.length >= 3) {
    const recentAvg = metrics.recentCompSlice.reduce((a, b) => a + b, 0) / metrics.recentCompSlice.length;
    if (recentAvg < 50) return COMPREHENSION_WARNING;
  }

  if (stats.totalSessions > 0 && stats.lastSessionDate) {
    const lastDate = new Date(stats.lastSessionDate);
    const daysSince = Math.floor((Date.now() - lastDate.getTime()) / 86400000);
    if (daysSince >= 2) return pick(RETURN_MESSAGES);
  }

  return pick(DEFAULT_MESSAGES);
}

export function getStreakMilestoneMessage(streak: number): string | null {
  const milestones: Record<number, string> = {
    3:   '3 days straight — the habit is forming.',
    7:   'One full week! You\'re building something real.',
    14:  'Two weeks consistent. Most people never get here.',
    30:  '30 days. You\'re a reading athlete now.',
    60:  '60-day streak. Extraordinary discipline.',
    100: '100 days. That\'s elite.',
  };
  return milestones[streak] ?? null;
}

export function getSessionCompletionMessage(wpm: number, comprehension: number, isPersonalBest: boolean): string {
  if (isPersonalBest) return '🏆 New personal best — your effective speed just moved.';
  if (comprehension >= 90 && wpm >= 250) return 'Speed and understanding in sync — that\'s exactly the goal.';
  if (comprehension >= 85) return 'Excellent comprehension. The understanding is there.';
  if (wpm >= 300 && comprehension < 70) return 'Quick read — just make sure the understanding keeps up.';
  if (comprehension < 50) return 'Try reading a little slower — understanding is what compounds.';
  return 'Good session. Consistency beats intensity.';
}

export { timeGreeting };
