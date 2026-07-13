export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';
export type PassageCategory = 'science' | 'psychology' | 'lifestyle' | 'general';

/** Trust classification for a session's measured reading speed. */
export type SessionValidity = 'valid' | 'too_fast' | 'too_slow' | 'low_comprehension';

/** Reading-quality signals captured during a session (not just total elapsed time). */
export interface ReadingTelemetry {
  regressions: number;          // scroll-backs — a signal of careful (re)reading
  timeToFirstScrollMs: number;  // how long before the reader started moving through the text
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
  // Phase 1 metric-integrity fields — optional for backward-compat with legacy records
  effectiveWpm?: number;
  validity?: SessionValidity;
  regressions?: number;
  timeToFirstScrollMs?: number;
  passage?: Passage;
}

export interface SessionResult {
  wpm: number;
  effectiveWpm: number;          // wpm × comprehension — the honest headline metric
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

export interface SessionFilters {
  difficulty: DifficultyLevel | 'any';
  category: PassageCategory | 'any';
}

/**
 * A spaced-repetition review card — one per comprehension question the user has read.
 * The question is denormalised so reviews are self-contained (SM-2 scheduling fields).
 */
export interface ReviewItem {
  questionId: string;
  passageId: string;
  passageTitle: string;
  question: Question;
  ease: number;            // SM-2 easiness factor
  interval: number;        // days until the next review
  repetitions: number;     // consecutive correct reviews
  lapses: number;          // times answered wrong
  due: string;             // local 'YYYY-MM-DD'
  lastReviewed: string | null;
  createdAt: string;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

export interface SessionState {
  passages: Passage[];                              // the loaded library (Firestore or bundled)
  questionsByPassage: Record<string, Question[]>;   // questions keyed by passage id
  recentPassageIds: string[];                       // recently-read ids (most-recent-first) to avoid repeats
  currentPassage: Passage | null;
  currentQuestions: Question[];
  sessionResult: SessionResult | null;
  isSessionActive: boolean;
  isPaused: boolean;
  startTime: number | null;
  pausedAt: number | null;
  pausedDuration: number;
  filters: SessionFilters;
  autoSaveKey: string | null;
}

export interface ProgressState {
  stats: UserStats;
  sessions: ReadingSession[];
  isLoading: boolean;
}

export type RootStackParamList = {
  Splash: undefined;
  Onboarding: undefined;
  Auth: undefined;
  Main: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Session: undefined;
  Analytics: undefined;
  Profile: undefined;
};

export type AuthStackParamList = {
  Login: undefined;
  Signup: undefined;
  ForgotPassword: undefined;
};

export type SessionStackParamList = {
  SessionSetup: undefined;
  Reading: { passage: Passage; questions?: Question[] };
  Comprehension: { passage: Passage; questions: Question[]; timeTaken: number; telemetry: ReadingTelemetry };
  Results: { result: SessionResult; passageTitle: string; questions?: Question[]; answers?: Record<string, number> };
};
