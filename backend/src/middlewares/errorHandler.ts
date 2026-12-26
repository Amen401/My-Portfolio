import type { Request, Response, NextFunction } from 'express';
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';

interface PgError extends Error {
  code?: string;
  type?: string;
  status?: number;
}

export function notFoundHandler(_req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(404, 'Requested endpoint not found.'));
}

export function errorHandler(
  err: Error | AppError | PgError,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
    return;
  }

  const typedErr = err as PgError;
  if (typedErr.type === 'entity.parse.failed' || (err instanceof SyntaxError && 'body' in err)) {
    res.status(400).json({ error: 'Invalid JSON payload.' });
    return;
  }
  if (typedErr.type === 'entity.too.large' || typedErr.status === 413) {
    res.status(413).json({ error: 'Request payload is too large.' });
    return;
  }

  const pgCode = typedErr.code;
  if (pgCode === '22P02') {
    res.status(400).json({ error: 'Invalid input syntax.' });
    return;
  }
  if (pgCode === '23505') {
    res.status(409).json({ error: 'A record with that unique value already exists.' });
    return;
  }
  if (pgCode === '23514') {
    res.status(400).json({ error: 'Input violates a validation constraint.' });
    return;
  }
  if (pgCode === 'ECONNREFUSED' || pgCode === '57P01' || pgCode === '53300') {
    res.status(503).json({ error: 'Database service is temporarily unavailable.' });
    return;
  }

  if (env.NODE_ENV !== 'production') {
    console.error('Unhandled error:', err);
  }

  res.status(500).json({
    error: env.NODE_ENV === 'production' ? 'Internal server error.' : err.message || 'Internal server error.',
  });
}
