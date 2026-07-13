export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';
export type PassageCategory = 'science' | 'psychology' | 'lifestyle' | 'general';
export type SessionValidity = 'valid' | 'too_fast' | 'too_slow' | 'low_comprehension';

export interface ReadingTelemetry {
  regressions: number;
  timeToFirstScrollMs: number;
}

export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

export interface Passage {
  id: string;
  title: string;
  text: string;
  wordCount: number;
  difficultyLevel: DifficultyLevel;
  topic: string;
  category: PassageCategory;
  estimatedMinutes: number;
}

export interface Question {
  id: string;
  passageId: string;
  question: string;
  options: string[];
  correctAnswer: number;
}

export interface ReadingSession {
  id: string;
  userId: string;
  passageId: string;
  wpm: number;
  comprehensionScore: number;
  timeTaken: number;
  difficultyLevel: DifficultyLevel;
  adjustedScore: number;
  grade: string;
  createdAt: string;
  effectiveWpm?: number;
  validity?: SessionValidity;
  regressions?: number;
  timeToFirstScrollMs?: number;
  passage?: Passage;
}

export interface SessionResult {
  wpm: number;
  effectiveWpm: number;
  comprehensionScore: number;
  timeTaken: number;
  correctAnswers: number;
  totalQuestions: number;
  passageWordCount: number;
  difficultyLevel: DifficultyLevel;
  adjustedScore: number;
  grade: string;
  validity: SessionValidity;
  regressions: number;
  timeToFirstScrollMs: number;
}

export interface UserStats {
  averageWpm: number;
  averageEffectiveWpm: number;
  averageComprehension: number;
  averageAdjustedScore: number;
  streak: number;
  totalSessions: number;
  lastSessionWpm: number;
  lastSessionDate: string | null;
  bestWpm: number;
  bestGrade: string;
}
