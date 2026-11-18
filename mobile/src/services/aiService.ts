import { getFunctions, httpsCallable, type Functions } from 'firebase/functions';
import firebaseApp from '../config/firebase';
import { AI_OFF_IN_DEMO_MESSAGE, IS_DEMO_BUILD } from '../config/appMode';
import type { DifficultyLevel, Passage } from '../types';

/** False in the public demo build, where nothing may reach Cloud Functions. */
export const AI_FEATURES_ENABLED = !IS_DEMO_BUILD;

// Created on first use rather than at import, so importing this module (every
// screen with an AI button does) never touches Firebase — in the demo build
// there is no Firebase app to attach to.
let functions: Functions | null = null;

function callable(name: string) {
  if (!AI_FEATURES_ENABLED) throw new Error(AI_OFF_IN_DEMO_MESSAGE);
  functions ??= getFunctions(firebaseApp, 'us-central1');
  return httpsCallable(functions, name);
}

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
  const result = await callable('generatePassage')({ difficulty, topic });
  return result.data as GeneratePassageResult;
}

export async function explainQuestion(
  passage: { title: string; text: string },
  question: { question: string; options: string[]; correctAnswer: number },
  userAnswer: number
): Promise<ExplainResult> {
  const result = await callable('explainQuestion')({ passage, question, userAnswer });
  return result.data as ExplainResult;
}

export async function generateWeeklyReview(): Promise<WeeklyReviewResult> {
  const result = await callable('generateWeeklyReview')();
  return result.data as WeeklyReviewResult;
}
