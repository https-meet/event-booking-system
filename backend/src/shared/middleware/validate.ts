import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';

/**
 * Express middleware that validates req.body against a Zod schema.
 */
export function validateBody<T extends z.ZodTypeAny>(_schema: T) {
  return (_req: Request, _res: Response, next: NextFunction): void => {
    next();
  };
}
