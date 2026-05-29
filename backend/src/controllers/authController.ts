import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { pool } from '../db/client';
import { User } from '../types';

const signupSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

function signToken(user: Pick<User, 'id' | 'email'>) {
  return jwt.sign(
    { userId: user.id, email: user.email },
    process.env.JWT_SECRET!,
    { expiresIn: process.env.JWT_EXPIRES_IN ?? '30d' }
  );
}

export async function signup(req: Request, res: Response): Promise<void> {
  const parsed = signupSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: parsed.error.errors[0].message });
    return;
  }

  const { name, email, password } = parsed.data;

  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rowCount! > 0) {
    res.status(409).json({ message: 'Email already in use' });
    return;
  }

  const password_hash = await bcrypt.hash(password, 12);
  const { rows } = await pool.query<User>(
    'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email, created_at',
    [name, email, password_hash]
  );

  const user = rows[0];
  res.status(201).json({ user: { id: user.id, name: user.name, email: user.email }, token: signToken(user) });
}

export async function login(req: Request, res: Response): Promise<void> {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: 'Invalid credentials' });
    return;
  }

  const { email, password } = parsed.data;

  const { rows } = await pool.query<User>('SELECT * FROM users WHERE email = $1', [email]);
  const user = rows[0];
  if (!user) {
    res.status(401).json({ message: 'Invalid email or password' });
    return;
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    res.status(401).json({ message: 'Invalid email or password' });
    return;
  }

  res.json({ user: { id: user.id, name: user.name, email: user.email }, token: signToken(user) });
}
