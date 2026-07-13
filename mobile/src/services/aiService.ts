import { getFunctions, httpsCallable } from 'firebase/functions';
import firebaseApp from '../config/firebase';
import type { DifficultyLevel, Passage } from '../types';

const functions = getFunctions(firebaseApp, 'us-central1');

const generatePassageFn = httpsCallable(functions, 'generatePassage');
const explainQuestionFn = httpsCallable(functions, 'explainQuestion');
const generateWeeklyReviewFn = httpsCallable(functions, 'generateWeeklyReview');

interface AIQuestion {
  type: 'literal' | 'inference' | 'main_idea' | 'vocabulary';
  question: string;
  options: string[];
  correctAnswer: number;
  rationale: string;
}

interface GeneratePassageResult {
  passage: Omit<Passage, 'id' | 'category'> & { wordCount: number };
  questions: AIQuestion[];
}

interface ExplainResult {
  explanation: string;
  concept: string;
}

interface WeeklyReviewResult {
  title: string;
  summary: string;
  strengths: string[];
  recommendations: string[];
  tip: string;
}

export async function generatePassage(
  difficulty: DifficultyLevel,
  topic: string
): Promise<GeneratePassageResult> {
  const result = await generatePassageFn({ difficulty, topic });
  return result.data as GeneratePassageResult;
}

export async function explainQuestion(
  passage: { title: string; text: string },
  question: { question: string; options: string[]; correctAnswer: number },
  userAnswer: number
): Promise<ExplainResult> {
  const result = await explainQuestionFn({ passage, question, userAnswer });
  return result.data as ExplainResult;
}

export async function generateWeeklyReview(): Promise<WeeklyReviewResult> {
  const result = await generateWeeklyReviewFn();
  return result.data as WeeklyReviewResult;
}
