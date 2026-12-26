import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../config/db.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';
import type { ProfileRow } from '../utils/mappers.js';

// Precomputed dummy bcrypt hash used when a username is not found so response timing stays comparable
const DUMMY_PASSWORD_HASH = '$2b$10$CwTycUXWue0Thq9StjUM0uJ8u1E2j1W6e4yT1hO0rG7z5sQ5jP6eO';

export async function login(req: Request, res: Response): Promise<void> {
  const { username, password } = req.body as { username: string; password: string };

  const { rows } = await query<Pick<ProfileRow, 'id' | 'username' | 'password_hash' | 'full_name'>>(
    'SELECT id, username, password_hash, full_name FROM profiles WHERE LOWER(username) = LOWER($1) LIMIT 1',
    [username],
  );

  const admin = rows[0];
  const matches = await bcrypt.compare(password, admin ? admin.password_hash : DUMMY_PASSWORD_HASH);
  if (!admin || !matches) {
    throw new AppError(401, 'Invalid username or password.');
  }

  const token = jwt.sign(
    { sub: admin.id, username: admin.username, role: 'admin' },
    env.JWT_SECRET,
    { algorithm: 'HS256', expiresIn: '2h' },
  );

  res.status(200).json({
    token,
    user: {
      id: admin.id,
      username: admin.username,
      fullName: admin.full_name,
    },
  });
}
