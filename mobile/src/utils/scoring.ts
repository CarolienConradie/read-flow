import { DifficultyLevel, SessionResult, SessionValidity, ReadingTelemetry } from '../types';
import { WPM_BENCHMARKS } from '../constants/index';

// ── Reading-speed plausibility thresholds ────────────────────────────────────
// Rayner et al. (2016): comprehension collapses past ~400–500 wpm; genuine
// reading-with-understanding above ~600 wpm is not supported by the evidence.
export const MAX_PLAUSIBLE_WPM = 600;   // above this + low comprehension = a skim
export const SKIM_SPEED_WPM    = 800;   // speed alone betrays a skim — above the genuine reading ceiling
export const ABSURD_WPM        = 1200;  // physically impossible as reading — scrolled to the end
export const MIN_PLAUSIBLE_WPM = 40;    // below this, the reader likely stepped away
const CHANCE_COMPREHENSION     = 30;    // ≈ chance on a 4-option quiz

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
 * The honest headline metric: reading speed weighted by how much was actually
 * understood. Skimming (fast but low comprehension) collapses this number, which
 * is the whole point — you can't game it by scrolling.
 */
export function calculateEffectiveWpm(wpm: number, comprehensionScore: number): number {
  return Math.round(wpm * (comprehensionScore / 100));
}

/**
 * Below this, wpm carries too little information to invalidate a session.
 * The timer has one-second granularity, so on a 40-word passage a single tick
 * either way moves the figure by hundreds of wpm.
 */
export const MIN_WORDS_FOR_SPEED_JUDGEMENT = 100;

/**
 * Scroll-backs that count as evidence the reader actually worked through the
 * text. One is noise — a thumb slip, or overshooting and correcting.
 */
export const MIN_REGRESSIONS_FOR_ENGAGEMENT = 3;

/** Signals beyond raw speed and comprehension, where they are available. */
export interface ValiditySignals {
  wordCount?: number;
  telemetry?: ReadingTelemetry;
}

/**
 * Classify whether a session's measured speed can be trusted as real reading.
 * This is what stops a 2376-wpm / 25%-comprehension scroll from being graded "S".
 *
 * The two extra signals only ever SOFTEN a `too_fast` call, never add one.
 * Wrongly telling an honest reader they skimmed is worse than missing a skim —
 * the comprehension quiz already catches the latter, and the whole premise of
 * the app is that the reader can trust the number.
 */
export function classifyValidity(
  wpm: number,
  comprehensionScore: number,
  signals: ValiditySignals = {},
): SessionValidity {
  // Physically impossible as reading, at any length, whatever else happened.
  if (wpm >= ABSURD_WPM) return 'too_fast';

  if (wpm > MAX_PLAUSIBLE_WPM && comprehensionScore < 50) {
    const { wordCount, telemetry } = signals;

    // Too short to judge on speed: fall through and let comprehension decide.
    const tooShortToJudge =
      wordCount !== undefined && wordCount < MIN_WORDS_FOR_SPEED_JUDGEMENT;

    // Went back over the text repeatedly and scored above chance: they read it,
    // they just did not absorb it. That is low comprehension, not a skim — a
    // meaningfully different thing to tell someone.
    const engagedButStruggled =
      (telemetry?.regressions ?? 0) >= MIN_REGRESSIONS_FOR_ENGAGEMENT &&
      comprehensionScore > CHANCE_COMPREHENSION;

    if (engagedButStruggled) return 'low_comprehension';
    if (!tooShortToJudge) return 'too_fast';
  }

  if (wpm < MIN_PLAUSIBLE_WPM) return 'too_slow';                             // walked away / left open
  if (comprehensionScore <= CHANCE_COMPREHENSION) return 'low_comprehension'; // real pace, didn't land
  return 'valid';
}

/**
 * True when reading speed alone is implausibly fast — an obvious scroll-to-the-end.
 * Computable the instant reading finishes (no comprehension needed), so a skim can
 * be flagged BEFORE the reader is asked any comprehension questions.
 */
export function isSkimSpeed(wordCount: number, timeTaken: number): boolean {
  return calculateWpm(wordCount, timeTaken) >= SKIM_SPEED_WPM;
}

/**
 * How far through the passage the reader has scrolled, 0–1.
 *
 * Content that fits the viewport counts as fully read: there is nothing to
 * scroll, so a real ScrollView emits no scroll event at all. Treating that as
 * 0% would leave the reader unable to finish the session.
 */
export function readingProgress(
  contentHeight: number,
  viewportHeight: number,
  scrollOffsetY: number,
): number {
  // Before the first layout pass we know nothing — don't claim progress.
  if (contentHeight <= 0 || viewportHeight <= 0) return 0;

  const maxScroll = contentHeight - viewportHeight;
  if (maxScroll <= 0) return 1; // all of it is already on screen

  return Math.min(Math.max(scrollOffsetY / maxScroll, 0), 1);
}

/** Progress past which the passage counts as read to the end. */
export const READING_END_THRESHOLD = 0.95;

/** A session may only be completed once the reader has reached the end. */
export function canCompleteReading(scrollProgress: number): boolean {
  return scrollProgress >= READING_END_THRESHOLD;
}

/** Whether the current scroll position counts as having reached the end. */
export function hasReachedEnd(
  contentHeight: number,
  viewportHeight: number,
  scrollOffsetY: number,
): boolean {
  if (contentHeight <= 0 || viewportHeight <= 0) return false;
  return canCompleteReading(readingProgress(contentHeight, viewportHeight, scrollOffsetY));
}

/** Whether a session's wpm is trustworthy enough to include in speed averages. */
export function countsForSpeed(validity: SessionValidity | undefined): boolean {
  const v = validity ?? 'valid';
  return v === 'valid' || v === 'low_comprehension';
}

/** Gentle, non-punitive copy shown when a session is classified as a skim. */
export function getSkimMessage(wordCount: number, timeTaken: number): string {
  return `You reached the end of ${wordCount} words in ${formatTime(timeTaken)} — too fast to take it in, so we didn't score this one. Read it through and you'll see your real numbers.`;
}

/**
 * Composite score 0–100 weighted: 40% WPM (relative to benchmark), 60% comprehension.
 * Multiplied by difficulty factor to reward harder passages.
 */
/**
 * The highest score the formula can produce: the composite maxes at 100 before
 * the difficulty multiplier, and the largest multiplier is 1.5.
 *
 * This is the arithmetic ceiling, not a cap that truncates anything — the
 * clamp below has never once fired. It is kept as a guard so a change to the
 * weights or multipliers fails loudly in the tests rather than silently
 * inflating grades, and it is the same bound the Firestore rules enforce.
 */
export const MAX_ADJUSTED_SCORE = 150;

export function calculateAdjustedScore(
  wpm: number,
  comprehensionScore: number,
  difficulty: DifficultyLevel
): number {
  const wpmNormalised = Math.min(wpm / WPM_BENCHMARKS.fast, 1); // caps at 1.0 at 350 wpm
  const composite = wpmNormalised * 0.4 + (comprehensionScore / 100) * 0.6;
  const raw = Math.round(composite * 100);
  const adjusted = Math.round(raw * DIFFICULTY_MULTIPLIERS[difficulty]);
  return Math.min(adjusted, MAX_ADJUSTED_SCORE);
}

/**
 * Grade bands, highest first. The single definition — demoSeed previously
 * carried its own copy with S at 95, so demo data was graded on a different
 * scale from every real session.
 *
 * S sits above what a beginner passage can reach: a flawless beginner session
 * scores exactly 100 and earns an A. That is deliberate — S is meant to require
 * a harder passage — and gradeThresholds.test.ts pins it so the choice is not
 * lost to a later tweak of the weights.
 */
export const GRADE_THRESHOLDS: ReadonlyArray<{ min: number; grade: string }> = [
  { min: 110, grade: 'S' },
  { min: 85, grade: 'A' },
  { min: 70, grade: 'B' },
  { min: 55, grade: 'C' },
  { min: 40, grade: 'D' },
  { min: 0, grade: 'F' },
];

export function calculateGrade(adjustedScore: number): string {
  for (const { min, grade } of GRADE_THRESHOLDS) {
    if (adjustedScore >= min) return grade;
  }
  return 'F';
}

/** Grades best to worst. S is the top grade, so they do NOT sort as strings. */
export const GRADE_ORDER = ['S', 'A', 'B', 'C', 'D', 'F'] as const;

/** Rank of a grade; unknown or placeholder values rank worse than every grade. */
function gradeRank(grade: string): number {
  const i = (GRADE_ORDER as readonly string[]).indexOf(grade);
  return i === -1 ? GRADE_ORDER.length : i;
}

/**
 * Whether `grade` beats `against`.
 *
 * Comparing grades as strings puts 'A' before 'S' (65 < 83), which made an A
 * look better than an S and quietly demoted a user's personal best.
 */
export function isBetterGrade(grade: string, against: string): boolean {
  return gradeRank(grade) < gradeRank(against);
}

/** The better of a stored best grade and a new one. */
export function bestGradeOf(current: string, candidate: string): string {
  return isBetterGrade(candidate, current) ? candidate : current;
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
    return `${wpm} wpm on a ${label} passage. Don't chase speed yet — understanding the text is what builds lasting reading skill.`;
  if (wpm < WPM_BENCHMARKS.average)
    return `${wpm} wpm — a deliberate pace for a ${label} passage. As a topic becomes familiar, your speed rises on its own.`;
  if (wpm < WPM_BENCHMARKS.fast)
    return `${wpm} wpm is a healthy, typical reading pace for a ${label} passage. Keep comprehension high and speed looks after itself.`;
  if (wpm < WPM_BENCHMARKS.speed_reader)
    return `${wpm} wpm is brisk for a ${label} passage. The number only counts when comprehension stays up with it.`;
  return `${wpm} wpm is very fast for genuine reading — above ~500 wpm comprehension usually drops. Treat speed as a byproduct, not the goal.`;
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
  difficulty: DifficultyLevel,
  telemetry?: ReadingTelemetry
): SessionResult {
  const wpm = calculateWpm(wordCount, timeTaken);
  const comprehensionScore = calculateComprehension(correctAnswers, totalQuestions);
  const effectiveWpm = calculateEffectiveWpm(wpm, comprehensionScore);
  const validity = classifyValidity(wpm, comprehensionScore, { wordCount, telemetry });
  const adjustedScore = calculateAdjustedScore(wpm, comprehensionScore, difficulty);
  const grade = calculateGrade(adjustedScore);
  return {
    wpm,
    effectiveWpm,
    comprehensionScore,
    timeTaken,
    correctAnswers,
    totalQuestions,
    passageWordCount: wordCount,
    difficultyLevel: difficulty,
    adjustedScore,
    grade,
    validity,
    regressions: telemetry?.regressions ?? 0,
    timeToFirstScrollMs: telemetry?.timeToFirstScrollMs ?? 0,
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
