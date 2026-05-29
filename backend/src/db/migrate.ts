import { pool } from './client';

const schema = `
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          VARCHAR(255) NOT NULL,
  email         VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS passages (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title            VARCHAR(255) NOT NULL,
  text             TEXT NOT NULL,
  word_count       INTEGER NOT NULL,
  difficulty_level VARCHAR(20) NOT NULL CHECK (difficulty_level IN ('beginner', 'intermediate', 'advanced')),
  topic            VARCHAR(100) NOT NULL,
  category         VARCHAR(50)  NOT NULL DEFAULT 'general'
                   CHECK (category IN ('science', 'psychology', 'lifestyle', 'general')),
  estimated_minutes INTEGER NOT NULL DEFAULT 2,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS questions (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  passage_id     UUID NOT NULL REFERENCES passages(id) ON DELETE CASCADE,
  question       TEXT NOT NULL,
  options        JSONB NOT NULL,
  correct_answer INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS reading_sessions (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  passage_id          UUID NOT NULL REFERENCES passages(id),
  wpm                 INTEGER NOT NULL,
  comprehension_score INTEGER NOT NULL,
  time_taken          INTEGER NOT NULL,
  difficulty_level    VARCHAR(20) NOT NULL DEFAULT 'beginner',
  adjusted_score      INTEGER NOT NULL DEFAULT 0,
  grade               VARCHAR(2)  NOT NULL DEFAULT 'F',
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_id    ON reading_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_created_at ON reading_sessions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_questions_passage   ON questions(passage_id);
CREATE INDEX IF NOT EXISTS idx_passages_difficulty ON passages(difficulty_level);
CREATE INDEX IF NOT EXISTS idx_passages_category   ON passages(category);
`;

async function migrate() {
  const client = await pool.connect();
  try {
    console.log('Running migrations…');
    await client.query(schema);
    console.log('Migrations complete.');
  } finally {
    client.release();
    await pool.end();
  }
}

migrate().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
