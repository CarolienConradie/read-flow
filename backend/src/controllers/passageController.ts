import { Request, Response } from 'express';
import { pool } from '../db/client';
import { Passage, Question } from '../types';

export async function getPassages(req: Request, res: Response): Promise<void> {
  const { difficulty, category } = req.query;
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (difficulty && difficulty !== 'any') {
    params.push(difficulty);
    conditions.push(`difficulty_level = $${params.length}`);
  }
  if (category && category !== 'any') {
    params.push(category);
    conditions.push(`category = $${params.length}`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const { rows } = await pool.query<Passage>(
    `SELECT id, title, word_count, difficulty_level, topic, category, estimated_minutes
     FROM passages ${where}
     ORDER BY difficulty_level ASC, created_at ASC`,
    params
  );

  res.json(rows);
}

export async function getPassageWithQuestions(req: Request, res: Response): Promise<void> {
  const { id } = req.params;

  const passageResult = await pool.query<Passage>('SELECT * FROM passages WHERE id = $1', [id]);
  if (passageResult.rowCount === 0) {
    res.status(404).json({ message: 'Passage not found' });
    return;
  }

  const questionsResult = await pool.query<Question>(
    'SELECT * FROM questions WHERE passage_id = $1',
    [id]
  );

  res.json({ passage: passageResult.rows[0], questions: questionsResult.rows });
}
