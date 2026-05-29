import { DifficultyLevel, SessionResult } from '../types';
import { WPM_BENCHMARKS } from '../constants/index';

// Difficulty multipliers applied to the composite score
const DIFFICULTY_MULTIPLIERS: Record<DifficultyLevel, number> = {
  beginner: 1.0,
  intermediate: 1.25,
  advanced: 1.5,
};

const DIFFICULTY_LABELS: Record<DifficultyLevel, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
};

export function calculateWpm(wordCount: number, timeTakenSeconds: number): number {
  if (timeTakenSeconds <= 0) return 0;
  const minutes = timeTakenSeconds / 60;
  return Math.round(wordCount / minutes);
}

export function calculateComprehension(correctAnswers: number, totalQuestions: number): number {
  if (totalQuestions === 0) return 0;
  return Math.round((correctAnswers / totalQuestions) * 100);
}

/**
 * Composite score 0–100 weighted: 40% WPM (relative to benchmark), 60% comprehension.
 * Multiplied by difficulty factor to reward harder passages.
 */
export function calculateAdjustedScore(
  wpm: number,
  comprehensionScore: number,
  difficulty: DifficultyLevel
): number {
  const wpmNormalised = Math.min(wpm / WPM_BENCHMARKS.fast, 1); // caps at 1.0 at 350 wpm
  const composite = wpmNormalised * 0.4 + (comprehensionScore / 100) * 0.6;
  const raw = Math.round(composite * 100);
  const adjusted = Math.round(raw * DIFFICULTY_MULTIPLIERS[difficulty]);
  return Math.min(adjusted, 150); // cap at 150 to reward advanced but not inflate unreasonably
}

export function calculateGrade(adjustedScore: number): string {
  if (adjustedScore >= 110) return 'S'; // exceptional — advanced passage + top performance
  if (adjustedScore >= 85)  return 'A';
  if (adjustedScore >= 70)  return 'B';
  if (adjustedScore >= 55)  return 'C';
  if (adjustedScore >= 40)  return 'D';
  return 'F';
}

export function getGradeColor(grade: string): string {
  const colors: Record<string, string> = {
    S: '#7C3AED',
    A: '#16A34A',
    B: '#2563EB',
    C: '#D97706',
    D: '#EA580C',
    F: '#DC2626',
  };
  return colors[grade] ?? '#6B7280';
}

export function getWpmFeedback(wpm: number, difficulty: DifficultyLevel): string {
  const label = DIFFICULTY_LABELS[difficulty];
  if (wpm === 0) return 'No speed data recorded.';
  if (wpm < WPM_BENCHMARKS.slow)
    return `${wpm} wpm on a ${label} passage. Try to move your eyes in phrase-sized chunks rather than word by word.`;
  if (wpm < WPM_BENCHMARKS.average)
    return `${wpm} wpm — below average for a ${label} passage. Reducing subvocalisation (reading aloud in your head) is the highest-leverage improvement.`;
  if (wpm < WPM_BENCHMARKS.fast)
    return `Solid — ${wpm} wpm is around average for a ${label} passage. Consistent practice will push you toward 350+ wpm.`;
  if (wpm < WPM_BENCHMARKS.speed_reader)
    return `${wpm} wpm on a ${label} passage — fast reader territory. Keep testing comprehension at this speed.`;
  return `${wpm} wpm — exceptional speed on a ${label} passage. Shift focus to sustaining comprehension above 80% at this pace.`;
}

export function getComprehensionFeedback(score: number): string {
  if (score >= 90) return 'Excellent comprehension — you absorbed the passage deeply.';
  if (score >= 75) return 'Good comprehension. You captured the key ideas.';
  if (score >= 50) return 'Fair comprehension. Slow down on topic sentences and conclusions — they carry the most information.';
  return 'Comprehension needs work. Try reading at a slower pace and pausing after each paragraph to recall the main point.';
}

export function getDifficultyBonus(difficulty: DifficultyLevel): string {
  const bonuses: Record<DifficultyLevel, string> = {
    beginner: 'No bonus',
    intermediate: '+25% score bonus',
    advanced: '+50% score bonus',
  };
  return bonuses[difficulty];
}

export function buildSessionResult(
  wordCount: number,
  timeTaken: number,
  correctAnswers: number,
  totalQuestions: number,
  difficulty: DifficultyLevel
): SessionResult {
  const wpm = calculateWpm(wordCount, timeTaken);
  const comprehensionScore = calculateComprehension(correctAnswers, totalQuestions);
  const adjustedScore = calculateAdjustedScore(wpm, comprehensionScore, difficulty);
  const grade = calculateGrade(adjustedScore);
  return {
    wpm,
    comprehensionScore,
    timeTaken,
    correctAnswers,
    totalQuestions,
    passageWordCount: wordCount,
    difficultyLevel: difficulty,
    adjustedScore,
    grade,
  };
}

export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m === 0) return `${s}s`;
  if (s === 0) return `${m}m`;
  return `${m}m ${s}s`;
}

export function formatTimeClock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}
