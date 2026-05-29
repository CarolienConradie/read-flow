import { Request, Response } from 'express';
import { z } from 'zod';
import { pool } from '../db/client';
import { ReadingSession } from '../types';

const DIFFICULTY_MULTIPLIERS: Record<string, number> = {
  beginner:     1.0,
  intermediate: 1.25,
  advanced:     1.5,
};

const GRADE_ORDER = ['F', 'D', 'C', 'B', 'A', 'S'];

function calculateAdjustedScore(wpm: number, comprehensionScore: number, difficulty: string): number {
  const wpmNorm = Math.min(wpm / 350, 1);
  const composite = wpmNorm * 0.4 + (comprehensionScore / 100) * 0.6;
  const raw = Math.round(composite * 100);
  const mult = DIFFICULTY_MULTIPLIERS[difficulty] ?? 1.0;
  return Math.min(Math.round(raw * mult), 150);
}

function calculateGrade(score: number): string {
  if (score >= 110) return 'S';
  if (score >= 85)  return 'A';
  if (score >= 70)  return 'B';
  if (score >= 55)  return 'C';
  if (score >= 40)  return 'D';
  return 'F';
}

const createSessionSchema = z.object({
  passage_id:          z.string().uuid(),
  wpm:                 z.number().int().positive(),
  comprehension_score: z.number().int().min(0).max(100),
  time_taken:          z.number().int().positive(),
  difficulty_level:    z.enum(['beginner', 'intermediate', 'advanced']),
});

export async function createSession(req: Request, res: Response): Promise<void> {
  const parsed = createSessionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: parsed.error.errors[0].message });
    return;
  }

  const { passage_id, wpm, comprehension_score, time_taken, difficulty_level } = parsed.data;
  const userId = req.user!.userId;

  const adjusted_score = calculateAdjustedScore(wpm, comprehension_score, difficulty_level);
  const grade = calculateGrade(adjusted_score);

  const { rows } = await pool.query<ReadingSession>(
    `INSERT INTO reading_sessions
       (user_id, passage_id, wpm, comprehension_score, time_taken, difficulty_level, adjusted_score, grade)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
     RETURNING *`,
    [userId, passage_id, wpm, comprehension_score, time_taken, difficulty_level, adjusted_score, grade]
  );

  res.status(201).json(rows[0]);
}

export async function getSessions(req: Request, res: Response): Promise<void> {
  const userId = req.user!.userId;
  const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);

  const { rows } = await pool.query<ReadingSession>(
    `SELECT rs.*, p.title AS passage_title, p.topic, p.category, p.difficulty_level AS passage_difficulty
     FROM reading_sessions rs
     LEFT JOIN passages p ON p.id = rs.passage_id
     WHERE rs.user_id = $1
     ORDER BY rs.created_at DESC
     LIMIT $2`,
    [userId, limit]
  );

  res.json(rows);
}

export async function getStats(req: Request, res: Response): Promise<void> {
  const userId = req.user!.userId;

  const { rows } = await pool.query(
    `SELECT
       COUNT(*)::int                              AS total_sessions,
       ROUND(AVG(wpm))::int                      AS avg_wpm,
       MAX(wpm)                                  AS best_wpm,
       ROUND(AVG(comprehension_score))::int      AS avg_comprehension,
       ROUND(AVG(adjusted_score))::int           AS avg_adjusted_score,
       MAX(adjusted_score)                       AS best_adjusted_score
     FROM reading_sessions
     WHERE user_id = $1`,
    [userId]
  );

  res.json(rows[0]);
}

export async function getAnalytics(req: Request, res: Response): Promise<void> {
  const userId = req.user!.userId;

  // Weekly stats — last 8 weeks (Sun-based)
  const weeklyRes = await pool.query(
    `SELECT
       DATE_TRUNC('week', created_at AT TIME ZONE 'UTC') AS week_start,
       COUNT(*)::int                                      AS session_count,
       ROUND(AVG(wpm))::int                              AS avg_wpm,
       ROUND(AVG(comprehension_score))::int              AS avg_comprehension,
       ROUND(AVG(adjusted_score))::int                   AS avg_adjusted_score
     FROM reading_sessions
     WHERE user_id = $1
       AND created_at >= NOW() - INTERVAL '56 days'
     GROUP BY week_start
     ORDER BY week_start ASC`,
    [userId]
  );

  // Daily activity — last 30 days
  const dailyRes = await pool.query(
    `SELECT
       DATE(created_at AT TIME ZONE 'UTC') AS date,
       COUNT(*)::int                       AS session_count,
       ROUND(AVG(wpm))::int               AS avg_wpm
     FROM reading_sessions
     WHERE user_id = $1
       AND created_at >= NOW() - INTERVAL '30 days'
     GROUP BY date
     ORDER BY date ASC`,
    [userId]
  );

  // Time of day buckets
  const todRes = await pool.query(
    `SELECT
       CASE
         WHEN EXTRACT(HOUR FROM created_at AT TIME ZONE 'UTC') BETWEEN 6  AND 11 THEN 'Morning'
         WHEN EXTRACT(HOUR FROM created_at AT TIME ZONE 'UTC') BETWEEN 12 AND 16 THEN 'Afternoon'
         WHEN EXTRACT(HOUR FROM created_at AT TIME ZONE 'UTC') BETWEEN 17 AND 20 THEN 'Evening'
         ELSE 'Night'
       END AS bucket,
       COUNT(*)::int                  AS session_count,
       ROUND(AVG(wpm))::int          AS avg_wpm,
       ROUND(AVG(comprehension_score))::int AS avg_comprehension
     FROM reading_sessions
     WHERE user_id = $1
     GROUP BY bucket`,
    [userId]
  );

  // Consistency: active days in last 30
  const consistencyRes = await pool.query(
    `SELECT COUNT(DISTINCT DATE(created_at AT TIME ZONE 'UTC'))::int AS active_days
     FROM reading_sessions
     WHERE user_id = $1
       AND created_at >= NOW() - INTERVAL '30 days'`,
    [userId]
  );
  const activeDays = consistencyRes.rows[0]?.active_days ?? 0;
  const consistencyScore = Math.round((activeDays / 30) * 100);

  // Weekly improvement
  const weekImprovRes = await pool.query(
    `SELECT
       ROUND(AVG(CASE WHEN created_at >= NOW() - INTERVAL '7 days'  THEN wpm END))::int AS this_week_wpm,
       ROUND(AVG(CASE WHEN created_at >= NOW() - INTERVAL '14 days'
                       AND created_at <  NOW() - INTERVAL '7 days'  THEN wpm END))::int AS last_week_wpm
     FROM reading_sessions
     WHERE user_id = $1`,
    [userId]
  );
  const { this_week_wpm, last_week_wpm } = weekImprovRes.rows[0];
  const weeklyImprovement =
    last_week_wpm > 0
      ? Math.round(((this_week_wpm - last_week_wpm) / last_week_wpm) * 100)
      : 0;

  // Peak WPM + best difficulty
  const peakRes = await pool.query(
    `SELECT
       MAX(wpm) AS peak_wpm,
       (SELECT difficulty_level FROM reading_sessions WHERE user_id = $1
        GROUP BY difficulty_level ORDER BY AVG(adjusted_score) DESC LIMIT 1) AS best_difficulty,
       (SELECT p.category
        FROM reading_sessions rs JOIN passages p ON p.id = rs.passage_id
        WHERE rs.user_id = $1
        GROUP BY p.category ORDER BY AVG(rs.comprehension_score) DESC LIMIT 1) AS best_category
     FROM reading_sessions
     WHERE user_id = $1`,
    [userId]
  );

  res.json({
    weeklyStats: weeklyRes.rows,
    dailyActivity: dailyRes.rows,
    timeOfDayBuckets: todRes.rows,
    consistencyScore,
    weeklyImprovement,
    peakWpm: peakRes.rows[0]?.peak_wpm ?? 0,
    bestDifficulty: peakRes.rows[0]?.best_difficulty ?? null,
    bestCategory: peakRes.rows[0]?.best_category ?? null,
  });
}

export async function getUserProgress(req: Request, res: Response): Promise<void> {
  const userId = req.user!.userId;

  // Last 30 sessions for trend chart
  const sessionsRes = await pool.query(
    `SELECT wpm, comprehension_score, adjusted_score, grade, difficulty_level, created_at
     FROM reading_sessions
     WHERE user_id = $1
     ORDER BY created_at DESC
     LIMIT 30`,
    [userId]
  );

  // Aggregate stats
  const statsRes = await pool.query(
    `SELECT
       COUNT(*)::int                         AS total_sessions,
       ROUND(AVG(wpm))::int                  AS avg_wpm,
       MAX(wpm)                              AS best_wpm,
       ROUND(AVG(comprehension_score))::int  AS avg_comprehension,
       ROUND(AVG(adjusted_score))::int       AS avg_adjusted_score
     FROM reading_sessions
     WHERE user_id = $1`,
    [userId]
  );

  // Streak: consecutive days with ≥1 session
  const streakRes = await pool.query(
    `SELECT DATE(created_at AT TIME ZONE 'UTC') AS session_date
     FROM reading_sessions
     WHERE user_id = $1
     GROUP BY session_date
     ORDER BY session_date DESC`,
    [userId]
  );

  let streak = 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dates = streakRes.rows.map((r: any) => new Date(r.session_date).getTime());
  const cursor = new Date(today);

  for (let i = 0; i < 365; i++) {
    const ts = cursor.getTime();
    if (dates.includes(ts)) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else if (i === 0) {
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  // Best grade ever
  const gradeRes = await pool.query(
    `SELECT grade FROM reading_sessions WHERE user_id = $1 ORDER BY created_at DESC`,
    [userId]
  );
  const bestGrade = gradeRes.rows.reduce((best: string, r: any) => {
    return GRADE_ORDER.indexOf(r.grade) > GRADE_ORDER.indexOf(best) ? r.grade : best;
  }, 'F');

  res.json({
    stats: { ...statsRes.rows[0], streak, best_grade: bestGrade },
    sessions: sessionsRes.rows,
  });
}
