// Domain types live in @readflow/shared, because the Cloud Functions read and
// write the same Firestore documents the client does — sessions, stats,
// passages, questions. Keeping one definition means the two cannot drift.
// They were previously duplicated here verbatim, and the difficulty union a
// third time inside functions/src/index.ts.
//
// Re-exported rather than imported-and-forwarded so every existing
// `from '../types'` import keeps working. These are types only, so the import
// is erased at compile time and adds nothing at runtime.
export type {
  DifficultyLevel,
  PassageCategory,
  SessionValidity,
  ReadingTelemetry,
  User,
  Passage,
  Question,
  ReadingSession,
  SessionResult,
  UserStats,
} from '@readflow/shared';

import type {
  DifficultyLevel,
  PassageCategory,
  Question,
  Passage,
  SessionResult,
  UserStats,
  ReadingSession,
  ReadingTelemetry,
  User,
} from '@readflow/shared';

// ── Mobile-only: UI state and navigation ────────────────────────────────────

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
