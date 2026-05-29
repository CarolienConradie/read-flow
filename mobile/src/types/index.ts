export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';
export type PassageCategory = 'science' | 'psychology' | 'lifestyle' | 'general';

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
  passage?: Passage;
}

export interface SessionResult {
  wpm: number;
  comprehensionScore: number;
  timeTaken: number;
  correctAnswers: number;
  totalQuestions: number;
  passageWordCount: number;
  difficultyLevel: DifficultyLevel;
  adjustedScore: number;
  grade: string;
}

export interface UserStats {
  averageWpm: number;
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

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

export interface SessionState {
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
  Reading: { passage: Passage };
  Comprehension: { passage: Passage; questions: Question[]; timeTaken: number };
  Results: { result: SessionResult; passageTitle: string };
};
