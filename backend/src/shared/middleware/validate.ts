import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { ErrorDetail, ValidationError } from '../errors/AppError';

function toErrorDetails(error: z.ZodError): ErrorDetail[] {
  return error.issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.join('.') : 'body',
    message: issue.message,
  }));
}

/**
 * Express middleware that validates req.body with a Zod schema and replaces req.body with parsed data.
 */
export function validateBody<T extends z.ZodTypeAny>(schema: T) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      next(new ValidationError('Validation failed.', toErrorDetails(result.error)));
      return;
    }

    req.body = result.data;
    next();
  };
}
