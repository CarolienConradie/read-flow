import { ReadingSession, DifficultyLevel } from '../types';

export interface DifficultyRecommendation {
  level: DifficultyLevel;
  reason: string;
  confidence: 'high' | 'medium' | 'low';
}

function avg(arr: number[]): number {
  return arr.length === 0 ? 0 : arr.reduce((a, b) => a + b, 0) / arr.length;
}

function stdDev(arr: number[]): number {
  if (arr.length < 2) return 0;
  const mean = avg(arr);
  const variance = arr.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / arr.length;
  return Math.sqrt(variance);
}

/**
 * Returns a recommended difficulty level based on the user's recent session history.
 * Uses the last N sessions (default 5) to assess:
 *  - average comprehension score
 *  - WPM consistency (std dev)
 *  - current difficulty distribution
 */
export function recommendDifficulty(sessions: ReadingSession[]): DifficultyRecommendation | null {
  if (sessions.length < 3) return null;

  const recent = [...sessions]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 7);

  const compScores  = recent.map(s => s.comprehensionScore);
  const wpmValues   = recent.map(s => s.wpm);
  const avgComp     = avg(compScores);
  const avgWpm      = avg(wpmValues);
  const wpmConsistency = stdDev(wpmValues);
  const isConsistent   = wpmConsistency < avgWpm * 0.2;  // <20% CV = consistent

  // Current difficulty distribution (last 7)
  const diffCounts: Record<DifficultyLevel, number> = { beginner: 0, intermediate: 0, advanced: 0 };
  for (const s of recent) diffCounts[s.difficultyLevel]++;
  const currentMode = (Object.entries(diffCounts) as [DifficultyLevel, number][])
    .sort((a, b) => b[1] - a[1])[0][0];

  // ── Decision tree ─────────────────────────────────────────────────────────

  // Mastery signals: high comprehension + consistency + currently at or below intermediate
  if (avgComp >= 82 && isConsistent && currentMode !== 'advanced') {
    const next: DifficultyLevel = currentMode === 'beginner' ? 'intermediate' : 'advanced';
    return {
      level: next,
      reason: `You're averaging ${Math.round(avgComp)}% comprehension with consistent speed — try ${next} passages to keep growing.`,
      confidence: avgComp >= 88 ? 'high' : 'medium',
    };
  }

  // Struggling signals: low comprehension
  if (avgComp < 50 && currentMode !== 'beginner') {
    const prev: DifficultyLevel = currentMode === 'advanced' ? 'intermediate' : 'beginner';
    return {
      level: prev,
      reason: `Comprehension has averaged ${Math.round(avgComp)}% recently. Stepping back to ${prev} will rebuild your foundation.`,
      confidence: 'high',
    };
  }

  // In the zone but inconsistent speed — stay at current level
  if (!isConsistent && avgComp >= 60) {
    return {
      level: currentMode,
      reason: `Your speed is still settling (±${Math.round(wpmConsistency)} wpm). More ${currentMode} sessions will lock it in.`,
      confidence: 'medium',
    };
  }

  // Good comp at beginner — nudge up
  if (avgComp >= 75 && currentMode === 'beginner') {
    return {
      level: 'intermediate',
      reason: `Solid comprehension at beginner level. Intermediate passages will challenge you more meaningfully.`,
      confidence: 'medium',
    };
  }

  return null;
}

/**
 * Returns which difficulty a user should focus on based on where they perform best,
 * weighted by session count.
 */
export function getBestFitDifficulty(sessions: ReadingSession[]): DifficultyLevel | null {
  if (sessions.length < 5) return null;

  const byDiff: Record<DifficultyLevel, { comp: number[]; wpm: number[] }> = {
    beginner:     { comp: [], wpm: [] },
    intermediate: { comp: [], wpm: [] },
    advanced:     { comp: [], wpm: [] },
  };

  for (const s of sessions) {
    byDiff[s.difficultyLevel].comp.push(s.comprehensionScore);
    byDiff[s.difficultyLevel].wpm.push(s.wpm);
  }

  let best: DifficultyLevel | null = null;
  let bestScore = -1;

  for (const [diff, data] of Object.entries(byDiff) as [DifficultyLevel, typeof byDiff[DifficultyLevel]][]) {
    if (data.comp.length < 2) continue;
    // Composite: 60% comprehension + 40% normalised WPM
    const compScore = avg(data.comp);
    const wpmScore  = Math.min(avg(data.wpm) / 350, 1) * 100;
    const score     = compScore * 0.6 + wpmScore * 0.4;
    if (score > bestScore) { bestScore = score; best = diff; }
  }

  return best;
}
