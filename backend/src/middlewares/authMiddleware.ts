import type { Request, Response, NextFunction } from 'express';
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';
import { verifyToken } from '../utils/jwt.js';

export interface AuthPayload {
  sub: string;
  username: string;
  role: 'admin';
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}

/**
 * Requires a valid Bearer JWT signed with JWT_SECRET.
 */
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    next(new AppError(401, 'Authentication required.'));
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    next(new AppError(401, 'Authentication token missing.'));
    return;
  }

  try {
    const decoded = verifyToken(token, env.JWT_SECRET, {
      algorithms: ['HS256'],
    }) as AuthPayload;
    if (typeof decoded.sub !== 'string' || !decoded.sub || decoded.role !== 'admin') {
      next(new AppError(401, 'Invalid authentication token.'));
      return;
    }
    req.user = decoded;
    next();
  } catch {
    next(new AppError(401, 'Invalid or expired authentication token.'));
  }
}
