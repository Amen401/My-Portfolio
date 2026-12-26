import type { Request, Response, NextFunction } from 'express';
import type { ZodSchema } from 'zod';
import { AppError } from '../utils/errors.js';

/**
 * Validates and replaces req.body with the allow-listed Zod-parsed object.
 */
export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const issues = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      next(new AppError(400, issues[0]?.message ?? 'Invalid request payload.', issues));
      return;
    }
    req.body = result.data;
    next();
  };
}
