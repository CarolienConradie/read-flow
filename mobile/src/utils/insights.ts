import { ReadingSession } from '../types';
import { PerformanceMetrics } from './analytics';
import { WPM_BENCHMARKS } from '../constants';

export type InsightCategory = 'speed' | 'comprehension' | 'consistency' | 'timing' | 'pattern';
export type InsightSentiment = 'positive' | 'neutral' | 'warning';

export interface Insight {
  id: string;
  category: InsightCategory;
  sentiment: InsightSentiment;
  icon: string;
  title: string;
  body: string;
}

function avgArr(arr: number[]): number {
  return arr.length === 0 ? 0 : arr.reduce((s, v) => s + v, 0) / arr.length;
}

// ── individual insight generators ─────────────────────────────────────────

function speedTrendInsight(m: PerformanceMetrics): Insight | null {
  if (m.recentWpmSlice.length < 3) return null;
  const avg = Math.round(avgArr(m.recentWpmSlice));
  if (m.speedTrend === 'improving') {
    return {
      id: 'speed_trend_up',
      category: 'speed',
      sentiment: 'positive',
      icon: '📈',
      title: 'Reading speed is climbing',
      body: `Your last ${m.recentWpmSlice.length} sessions average ${avg} wpm — a measurable upward trend. Keep the daily habit going.`,
    };
  }
  if (m.speedTrend === 'declining') {
    return {
      id: 'speed_trend_down',
      category: 'speed',
      sentiment: 'warning',
      icon: '📉',
      title: 'Speed has dipped recently',
      body: `Your recent sessions average ${avg} wpm, down from your earlier pace. Try shorter, more focused sessions to rebuild momentum.`,
    };
  }
  return {
    id: 'speed_stable',
    category: 'speed',
    sentiment: 'neutral',
    icon: '➡️',
    title: 'Speed is holding steady',
    body: `Consistent at ~${avg} wpm. To push further, practise expanding your eye-span — try reading 2–3 words at a time instead of one.`,
  };
}

function weeklyImprovementInsight(m: PerformanceMetrics): Insight | null {
  if (m.weeklyImprovement === 0) return null;
  if (m.weeklyImprovement > 0) {
    return {
      id: 'weekly_up',
      category: 'speed',
      sentiment: 'positive',
      icon: '🚀',
      title: `+${m.weeklyImprovement}% faster this week`,
      body: `Your average WPM is up ${m.weeklyImprovement}% compared to last week. That's real, compounding progress.`,
    };
  }
  return {
    id: 'weekly_down',
    category: 'speed',
    sentiment: 'warning',
    icon: '⚠️',
    title: `Speed dipped ${Math.abs(m.weeklyImprovement)}% this week`,
    body: `A slight drop vs last week — often caused by harder passages or less frequent practice. Consistency matters more than intensity.`,
  };
}

function speedVsComprehensionInsight(m: PerformanceMetrics, sessions: ReadingSession[]): Insight | null {
  if (sessions.length < 5) return null;

  // Correlation: rank sessions by WPM, check if high WPM => low comprehension
  const sorted = [...sessions].sort((a, b) => a.wpm - b.wpm);
  const bottomHalf = sorted.slice(0, Math.floor(sorted.length / 2));
  const topHalf    = sorted.slice(Math.floor(sorted.length / 2));
  const avgCompLow  = Math.round(avgArr(bottomHalf.map(s => s.comprehensionScore)));
  const avgCompHigh = Math.round(avgArr(topHalf.map(s => s.comprehensionScore)));
  const drop = avgCompLow - avgCompHigh;

  if (drop >= 15) {
    return {
      id: 'speed_comp_tradeoff',
      category: 'comprehension',
      sentiment: 'warning',
      icon: '⚖️',
      title: 'Comprehension drops when you speed up',
      body: `Your comprehension averages ${avgCompHigh}% on fast sessions vs ${avgCompLow}% on slower ones. Aim for speed that keeps comprehension above 75%.`,
    };
  }
  if (drop <= -5) {
    return {
      id: 'speed_comp_positive',
      category: 'comprehension',
      sentiment: 'positive',
      icon: '🎯',
      title: 'Speed and comprehension are aligned',
      body: `Faster sessions aren't hurting your understanding — you're reading with genuine efficiency, not just rushing.`,
    };
  }
  return null;
}

function comprehensionConsistencyInsight(m: PerformanceMetrics): Insight | null {
  if (m.recentCompSlice.length < 3) return null;
  const avg = Math.round(avgArr(m.recentCompSlice));
  const min = Math.min(...m.recentCompSlice);
  const max = Math.max(...m.recentCompSlice);
  const variance = max - min;

  if (avg >= 80) {
    return {
      id: 'comp_high',
      category: 'comprehension',
      sentiment: 'positive',
      icon: '🧠',
      title: 'Comprehension is strong',
      body: `Averaging ${avg}% in recent sessions. You're not just reading fast — you're retaining what matters.`,
    };
  }
  if (variance >= 30) {
    return {
      id: 'comp_inconsistent',
      category: 'comprehension',
      sentiment: 'warning',
      icon: '🎲',
      title: 'Comprehension varies widely',
      body: `Scores range from ${min}% to ${max}% across recent sessions. Inconsistency often signals distraction or rushing. Try pausing after each paragraph to lock in the main idea.`,
    };
  }
  if (avg < 50) {
    return {
      id: 'comp_low',
      category: 'comprehension',
      sentiment: 'warning',
      icon: '📚',
      title: 'Comprehension needs attention',
      body: `Recent comprehension averages ${avg}%. Slow down by 15–20% and actively ask yourself "what was the main point?" after each section.`,
    };
  }
  return null;
}

function consistencyInsight(m: PerformanceMetrics): Insight | null {
  if (m.consistencyScore >= 70) {
    return {
      id: 'consistency_high',
      category: 'consistency',
      sentiment: 'positive',
      icon: '🔥',
      title: `${m.consistencyScore}% consistency this month`,
      body: `You've had sessions on ${Math.round(m.consistencyScore * 0.3)} of the last 30 days. Consistent practice beats sporadic intensity every time.`,
    };
  }
  if (m.consistencyScore >= 30) {
    return {
      id: 'consistency_medium',
      category: 'consistency',
      sentiment: 'neutral',
      icon: '📅',
      title: 'Reading a few times a week',
      body: `You're active but with gaps. Even a 5-minute session on off-days keeps the habit alive and prevents the "restart" tax.`,
    };
  }
  return {
    id: 'consistency_low',
    category: 'consistency',
    sentiment: 'warning',
    icon: '💤',
    title: 'Sessions are infrequent',
    body: `Only ${m.consistencyScore}% of days this month had a session. The biggest gains come from frequency, not length — one passage per day is enough.`,
  };
}

function timeOfDayInsight(m: PerformanceMetrics): Insight | null {
  const best = m.bestTimeOfDay;
  if (!best || best.sessionCount < 2) return null;

  const others = m.timeOfDayBuckets.filter(b => b.label !== best.label && b.sessionCount > 0);
  const nextBest = others.sort((a, b) => b.avgWpm - a.avgWpm)[0];
  const delta = nextBest ? best.avgWpm - nextBest.avgWpm : 0;

  if (delta >= 15) {
    return {
      id: 'best_time',
      category: 'timing',
      sentiment: 'positive',
      icon: '⏰',
      title: `You perform best in the ${best.label.toLowerCase()}`,
      body: `${best.label} sessions average ${best.avgWpm} wpm — ${delta} wpm more than your next-best window. Schedule your sessions for ${best.hours}.`,
    };
  }
  return {
    id: 'time_consistent',
    category: 'timing',
    sentiment: 'neutral',
    icon: '⏰',
    title: `Performance is steady across time slots`,
    body: `Your best window is ${best.label} (${best.avgWpm} wpm avg), but you perform similarly at other times. Routine matters more than the exact hour.`,
  };
}

function difficultyInsight(m: PerformanceMetrics, sessions: ReadingSession[]): Insight | null {
  if (!m.bestDifficulty || sessions.length < 4) return null;

  const advancedSessions = sessions.filter(s => s.difficultyLevel === 'advanced');
  if (advancedSessions.length >= 2) {
    const avgAdvComp = Math.round(avgArr(advancedSessions.map(s => s.comprehensionScore)));
    if (avgAdvComp >= 70) {
      return {
        id: 'advanced_ready',
        category: 'pattern',
        sentiment: 'positive',
        icon: '🏋️',
        title: 'Ready for advanced passages',
        body: `You're averaging ${avgAdvComp}% comprehension on advanced texts. Challenging material is where the biggest reading gains are made.`,
      };
    }
  }

  if (m.bestDifficulty === 'beginner' && sessions.length >= 5) {
    return {
      id: 'try_harder',
      category: 'pattern',
      sentiment: 'neutral',
      icon: '💡',
      title: 'Consider stepping up difficulty',
      body: `Most of your sessions are at beginner level. Intermediate passages will challenge your speed and comprehension in more useful ways.`,
    };
  }
  return null;
}

function shortSessionInsight(sessions: ReadingSession[]): Insight | null {
  if (sessions.length < 5) return null;
  const short  = sessions.filter(s => s.timeTaken <= 90);
  const longer = sessions.filter(s => s.timeTaken > 90);
  if (short.length < 2 || longer.length < 2) return null;

  const shortWpm  = Math.round(avgArr(short.map(s => s.wpm)));
  const longerWpm = Math.round(avgArr(longer.map(s => s.wpm)));
  const diff = shortWpm - longerWpm;

  if (diff >= 20) {
    return {
      id: 'short_sessions_faster',
      category: 'pattern',
      sentiment: 'positive',
      icon: '⚡',
      title: 'You read faster in short sessions',
      body: `Sessions under 90 seconds average ${shortWpm} wpm vs ${longerWpm} wpm for longer ones. High-focus short reads may be your sweet spot.`,
    };
  }
  if (diff <= -20) {
    return {
      id: 'long_sessions_better',
      category: 'pattern',
      sentiment: 'positive',
      icon: '🕐',
      title: 'Longer sessions bring out your best',
      body: `You read ${Math.abs(diff)} wpm faster in sessions over 90 seconds. You warm up well — don't cut sessions short.`,
    };
  }
  return null;
}

// ── main export ───────────────────────────────────────────────────────────

export function generateInsights(
  sessions: ReadingSession[],
  metrics: PerformanceMetrics
): Insight[] {
  const candidates: (Insight | null)[] = [
    speedTrendInsight(metrics),
    weeklyImprovementInsight(metrics),
    speedVsComprehensionInsight(metrics, sessions),
    comprehensionConsistencyInsight(metrics),
    consistencyInsight(metrics),
    timeOfDayInsight(metrics),
    difficultyInsight(metrics, sessions),
    shortSessionInsight(sessions),
  ];

  return candidates
    .filter((i): i is Insight => i !== null)
    .sort((a, b) => {
      // warnings first, then positives, then neutral
      const order: InsightSentiment[] = ['warning', 'positive', 'neutral'];
      return order.indexOf(a.sentiment) - order.indexOf(b.sentiment);
    })
    .slice(0, 6); // cap at 6 insights to avoid overwhelm
}
