import { ReadingSession, DifficultyLevel, PassageCategory } from '../types';
import { localDateStr } from './dates';
import { sessionDays } from './streak';

export interface WeeklyStats {
  weekLabel: string;       // "May 19–25"
  avgWpm: number;
  avgComprehension: number;
  sessionCount: number;
  avgAdjustedScore: number;
}

export interface DailyActivity {
  date: string;            // "2025-05-29"
  sessionCount: number;
  avgWpm: number;
}

export interface TimeOfDayBucket {
  label: 'Morning' | 'Afternoon' | 'Evening' | 'Night';
  hours: string;           // "6–12"
  sessionCount: number;
  avgWpm: number;
  avgComprehension: number;
}

export interface PerformanceMetrics {
  weeklyImprovement: number;     // % change in WPM vs prior week
  consistencyScore: number;      // 0–100: % of last 30 days with ≥1 session
  averageSessionDuration: number; // seconds
  speedTrend: 'improving' | 'declining' | 'stable';
  comprehensionTrend: 'improving' | 'declining' | 'stable';
  bestDifficulty: DifficultyLevel | null;
  bestCategory: PassageCategory | null;
  bestTimeOfDay: TimeOfDayBucket | null;
  peakWpm: number;
  recentWpmSlice: number[];   // last 10 WPM values, chronological
  recentCompSlice: number[];  // last 10 comprehension values
  weeklyStats: WeeklyStats[];
  dailyActivity: DailyActivity[];
  timeOfDayBuckets: TimeOfDayBucket[];
}

// ── helpers ───────────────────────────────────────────────────────────────

function avgArr(arr: number[]): number {
  return arr.length === 0 ? 0 : Math.round(arr.reduce((s, v) => s + v, 0) / arr.length);
}

function trendOf(values: number[]): 'improving' | 'declining' | 'stable' {
  if (values.length < 3) return 'stable';
  const half = Math.ceil(values.length / 2);
  const first = avgArr(values.slice(0, half));
  const second = avgArr(values.slice(half));
  const delta = second - first;
  const pct = first > 0 ? (delta / first) * 100 : 0;
  if (pct > 5) return 'improving';
  if (pct < -5) return 'declining';
  return 'stable';
}

function getTimeOfDayLabel(hour: number): TimeOfDayBucket['label'] {
  if (hour >= 6 && hour < 12)  return 'Morning';
  if (hour >= 12 && hour < 17) return 'Afternoon';
  if (hour >= 17 && hour < 21) return 'Evening';
  return 'Night';
}

function startOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay(); // 0=Sun
  d.setDate(d.getDate() - day);
  d.setHours(0, 0, 0, 0);
  return d;
}

function formatWeekLabel(start: Date): string {
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${months[start.getMonth()]} ${start.getDate()}–${end.getDate()}`;
}

// ── main compute ──────────────────────────────────────────────────────────

export function computeAnalytics(sessions: ReadingSession[]): PerformanceMetrics {
  const empty: PerformanceMetrics = {
    weeklyImprovement: 0,
    consistencyScore: 0,
    averageSessionDuration: 0,
    speedTrend: 'stable',
    comprehensionTrend: 'stable',
    bestDifficulty: null,
    bestCategory: null,
    bestTimeOfDay: null,
    peakWpm: 0,
    recentWpmSlice: [],
    recentCompSlice: [],
    weeklyStats: [],
    dailyActivity: [],
    timeOfDayBuckets: [],
  };

  if (sessions.length === 0) return empty;

  const sorted = [...sessions].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  const recent10 = sorted.slice(-10);
  const recentWpmSlice  = recent10.map(s => s.wpm);
  const recentCompSlice = recent10.map(s => s.comprehensionScore);

  // Weekly improvement
  const now = new Date();
  const sevenDaysAgo  = new Date(now.getTime() - 7  * 86400000);
  const fourteenAgo   = new Date(now.getTime() - 14 * 86400000);
  const thisWeek  = sessions.filter(s => new Date(s.createdAt) >= sevenDaysAgo);
  const lastWeek  = sessions.filter(s => {
    const d = new Date(s.createdAt);
    return d >= fourteenAgo && d < sevenDaysAgo;
  });
  const thisWpmAvg = avgArr(thisWeek.map(s => s.wpm));
  const lastWpmAvg = avgArr(lastWeek.map(s => s.wpm));
  const weeklyImprovement = lastWpmAvg > 0
    ? Math.round(((thisWpmAvg - lastWpmAvg) / lastWpmAvg) * 100)
    : 0;

  // Consistency: % of last 30 days with ≥1 session
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400000);
  const recentSessions = sessions.filter(s => new Date(s.createdAt) >= thirtyDaysAgo);
  const activeDays = sessionDays(recentSessions).size;
  const consistencyScore = Math.round((activeDays / 30) * 100);

  // Avg session duration
  const averageSessionDuration = avgArr(sessions.map(s => s.timeTaken));

  // Trends
  const speedTrend        = trendOf(sorted.map(s => s.wpm));
  const comprehensionTrend = trendOf(sorted.map(s => s.comprehensionScore));

  // Peak WPM
  const peakWpm = Math.max(...sessions.map(s => s.wpm));

  // Best difficulty (by avg adjusted score)
  const byDifficulty = new Map<string, number[]>();
  for (const s of sessions) {
    if (!byDifficulty.has(s.difficultyLevel)) byDifficulty.set(s.difficultyLevel, []);
    byDifficulty.get(s.difficultyLevel)!.push(s.adjustedScore);
  }
  let bestDifficulty: DifficultyLevel | null = null;
  let bestDiffScore = -1;
  for (const [diff, scores] of byDifficulty) {
    const avg = avgArr(scores);
    if (avg > bestDiffScore) { bestDiffScore = avg; bestDifficulty = diff as DifficultyLevel; }
  }

  // Best category — requires passage data; fall back to null if absent
  const byCategory = new Map<string, number[]>();
  for (const s of sessions) {
    const cat = (s.passage?.category) ?? null;
    if (!cat) continue;
    if (!byCategory.has(cat)) byCategory.set(cat, []);
    byCategory.get(cat)!.push(s.comprehensionScore);
  }
  let bestCategory: PassageCategory | null = null;
  let bestCatScore = -1;
  for (const [cat, scores] of byCategory) {
    const avg = avgArr(scores);
    if (avg > bestCatScore) { bestCatScore = avg; bestCategory = cat as PassageCategory; }
  }

  // Time of day buckets
  const todBucketMap = new Map<TimeOfDayBucket['label'], { wpm: number[]; comp: number[] }>();
  const todConfig: TimeOfDayBucket[] = [
    { label: 'Morning',   hours: '6–12',  sessionCount: 0, avgWpm: 0, avgComprehension: 0 },
    { label: 'Afternoon', hours: '12–17', sessionCount: 0, avgWpm: 0, avgComprehension: 0 },
    { label: 'Evening',   hours: '17–21', sessionCount: 0, avgWpm: 0, avgComprehension: 0 },
    { label: 'Night',     hours: '21–6',  sessionCount: 0, avgWpm: 0, avgComprehension: 0 },
  ];

  for (const s of sessions) {
    const hour = new Date(s.createdAt).getHours();
    const lbl  = getTimeOfDayLabel(hour);
    if (!todBucketMap.has(lbl)) todBucketMap.set(lbl, { wpm: [], comp: [] });
    todBucketMap.get(lbl)!.wpm.push(s.wpm);
    todBucketMap.get(lbl)!.comp.push(s.comprehensionScore);
  }

  const timeOfDayBuckets: TimeOfDayBucket[] = todConfig.map(cfg => {
    const data = todBucketMap.get(cfg.label);
    return data
      ? { ...cfg, sessionCount: data.wpm.length, avgWpm: avgArr(data.wpm), avgComprehension: avgArr(data.comp) }
      : cfg;
  });

  let bestTimeOfDay: TimeOfDayBucket | null = null;
  for (const b of timeOfDayBuckets) {
    if (b.sessionCount > 0 && (bestTimeOfDay === null || b.avgWpm > bestTimeOfDay.avgWpm)) {
      bestTimeOfDay = b;
    }
  }

  // Weekly stats (last 8 weeks)
  const weekMap = new Map<number, { wpm: number[]; comp: number[]; scores: number[] }>();
  for (const s of sessions) {
    const sw = startOfWeek(new Date(s.createdAt)).getTime();
    if (!weekMap.has(sw)) weekMap.set(sw, { wpm: [], comp: [], scores: [] });
    weekMap.get(sw)!.wpm.push(s.wpm);
    weekMap.get(sw)!.comp.push(s.comprehensionScore);
    weekMap.get(sw)!.scores.push(s.adjustedScore);
  }
  const weeklyStats: WeeklyStats[] = Array.from(weekMap.entries())
    .sort(([a], [b]) => a - b)
    .slice(-8)
    .map(([ts, data]) => ({
      weekLabel: formatWeekLabel(new Date(ts)),
      avgWpm: avgArr(data.wpm),
      avgComprehension: avgArr(data.comp),
      sessionCount: data.wpm.length,
      avgAdjustedScore: avgArr(data.scores),
    }));

  // Daily activity (last 30 days)
  const dailyMap = new Map<string, number[]>();
  for (const s of recentSessions) {
    // Local calendar day, not a slice of the UTC timestamp — otherwise a
    // 01:00 session in UTC+2 is attributed to the previous day, and the
    // heatmap disagrees with the streak about which days were active.
    const day = localDateStr(new Date(s.createdAt));
    if (!dailyMap.has(day)) dailyMap.set(day, []);
    dailyMap.get(day)!.push(s.wpm);
  }
  const dailyActivity: DailyActivity[] = Array.from(dailyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, wpmArr]) => ({ date, sessionCount: wpmArr.length, avgWpm: avgArr(wpmArr) }));

  return {
    weeklyImprovement,
    consistencyScore,
    averageSessionDuration,
    speedTrend,
    comprehensionTrend,
    bestDifficulty,
    bestCategory,
    bestTimeOfDay,
    peakWpm,
    recentWpmSlice,
    recentCompSlice,
    weeklyStats,
    dailyActivity,
    timeOfDayBuckets,
  };
}
