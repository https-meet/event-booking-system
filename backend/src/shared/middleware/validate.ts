import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { ErrorDetail, ValidationError } from '../errors/AppError';

function toErrorDetails(error: z.ZodError): ErrorDetail[] {
  return error.issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.join('.') : 'body',
    message: issue.message,
  }));
}

function parseWithSchema<T extends z.ZodTypeAny>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new ValidationError('Validation failed.', toErrorDetails(result.error));
  }
  return result.data;
}

/**
 * Express middleware that validates req.body with a Zod schema and replaces req.body with parsed data.
 */
export function validateBody<T extends z.ZodTypeAny>(schema: T) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      req.body = parseWithSchema(schema, req.body);
      next();
    } catch (err) {
      next(err);
    }
  };
}

/**
 * Express middleware that validates req.query without mutating read-only req.query (Express 5).
 * Stores the parsed result on res.locals.validatedQuery.
 */
export function validateQuery<T extends z.ZodTypeAny>(schema: T) {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      res.locals.validatedQuery = parseWithSchema(schema, req.query);
      next();
    } catch (err) {
      next(err);
    }
  };
}

/**
 * Reads the typed query object previously validated by validateQuery.
 */
export function getValidatedQuery<T>(res: Response): T {
  return res.locals.validatedQuery as T;
}
