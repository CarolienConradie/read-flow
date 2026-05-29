export interface User {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  created_at: Date;
}

export interface Passage {
  id: string;
  title: string;
  text: string;
  word_count: number;
  difficulty_level: 'beginner' | 'intermediate' | 'advanced';
  topic: string;
  created_at: Date;
}

export interface Question {
  id: string;
  passage_id: string;
  question: string;
  options: string[];
  correct_answer: number;
}

export interface ReadingSession {
  id: string;
  user_id: string;
  passage_id: string;
  wpm: number;
  comprehension_score: number;
  time_taken: number;
  created_at: Date;
}

export interface AuthPayload {
  userId: string;
  email: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}
