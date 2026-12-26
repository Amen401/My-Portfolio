import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { query } from '../config/db.js';
import { AppError } from '../utils/errors.js';
import {
  mapAdminProfile,
  mapPublicProfile,
  type ProfileRow,
} from '../utils/mappers.js';

const PUBLIC_COLS = `
  id, full_name, profession, description, bio, profile_pic, cv_url,
  contact_email, linkedin, telegram, github, website, address, phone,
  years_of_experience, created_at, updated_at
`;

const ADMIN_COLS = `${PUBLIC_COLS}, username`;

/**
 * Public profile fetch — NEVER selects or returns username or password_hash.
 */
export async function getPublicProfile(_req: Request, res: Response): Promise<void> {
  const { rows } = await query<Omit<ProfileRow, 'username' | 'password_hash'>>(
    `SELECT ${PUBLIC_COLS} FROM profiles ORDER BY created_at ASC LIMIT 1`,
  );
  if (!rows[0]) {
    throw new AppError(404, 'Portfolio profile has not been initialized yet.');
  }
  res.json(mapPublicProfile(rows[0]));
}

/**
 * Authenticated admin profile fetch — includes login username, NEVER password_hash.
 */
export async function getAdminProfile(req: Request, res: Response): Promise<void> {
  const adminId = req.user?.sub;
  const { rows } = await query<Omit<ProfileRow, 'password_hash'>>(
    `SELECT ${ADMIN_COLS} FROM profiles WHERE id = $1 LIMIT 1`,
    [adminId],
  );
  if (!rows[0]) {
    throw new AppError(404, 'Admin profile not found.');
  }
  res.json(mapAdminProfile(rows[0]));
}

export async function updateIdentity(req: Request, res: Response): Promise<void> {
  const adminId = req.user?.sub;
  const { fullName, profession, yearsOfExperience, address, profilePic, cvUrl } = req.body;

  const { rows } = await query<Omit<ProfileRow, 'password_hash'>>(
    `UPDATE profiles
     SET full_name = $1,
         profession = $2,
         years_of_experience = $3,
         address = $4,
         profile_pic = $5,
         cv_url = $6
     WHERE id = $7
     RETURNING ${ADMIN_COLS}`,
    [fullName, profession, yearsOfExperience, address, profilePic, cvUrl, adminId],
  );

  if (!rows[0]) {
    throw new AppError(404, 'Admin profile not found.');
  }
  res.json(mapAdminProfile(rows[0]));
}

export async function updateNarratives(req: Request, res: Response): Promise<void> {
  const adminId = req.user?.sub;
  const { description, bio } = req.body;

  const { rows } = await query<Omit<ProfileRow, 'password_hash'>>(
    `UPDATE profiles
     SET description = $1,
         bio = $2
     WHERE id = $3
     RETURNING ${ADMIN_COLS}`,
    [description, bio, adminId],
  );

  if (!rows[0]) {
    throw new AppError(404, 'Admin profile not found.');
  }
  res.json(mapAdminProfile(rows[0]));
}

export async function updateConnections(req: Request, res: Response): Promise<void> {
  const adminId = req.user?.sub;
  const { contactEmail, phone, github, linkedin, telegram, website } = req.body;

  const { rows } = await query<Omit<ProfileRow, 'password_hash'>>(
    `UPDATE profiles
     SET contact_email = $1,
         phone = $2,
         github = $3,
         linkedin = $4,
         telegram = $5,
         website = $6
     WHERE id = $7
     RETURNING ${ADMIN_COLS}`,
    [contactEmail, phone, github, linkedin, telegram, website, adminId],
  );

  if (!rows[0]) {
    throw new AppError(404, 'Admin profile not found.');
  }
  res.json(mapAdminProfile(rows[0]));
}

export async function updateCredentials(req: Request, res: Response): Promise<void> {
  const adminId = req.user?.sub;
  const { username, currentPassword, newPassword } = req.body as {
    username: string;
    currentPassword: string;
    newPassword?: string;
  };

  const { rows: existingRows } = await query<Pick<ProfileRow, 'id' | 'password_hash'>>(
    'SELECT id, password_hash FROM profiles WHERE id = $1 LIMIT 1',
    [adminId],
  );
  const existing = existingRows[0];
  if (!existing) {
    throw new AppError(404, 'Admin profile not found.');
  }

  const validPassword = await bcrypt.compare(currentPassword, existing.password_hash);
  if (!validPassword) {
    throw new AppError(401, 'Current password is incorrect.');
  }

  const nextHash = newPassword
    ? await bcrypt.hash(newPassword, 12)
    : existing.password_hash;

  const { rows } = await query<Omit<ProfileRow, 'password_hash'>>(
    `UPDATE profiles
     SET username = $1,
         password_hash = $2
     WHERE id = $3
     RETURNING ${ADMIN_COLS}`,
    [username, nextHash, adminId],
  );

  if (!rows[0]) {
    throw new AppError(404, 'Admin profile not found.');
  }
  res.json(mapAdminProfile(rows[0]));
}
