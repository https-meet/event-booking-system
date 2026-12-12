import { NextFunction, Request, Response } from 'express';

/**
 * Express error-handling middleware that formats errors into the standard JSON envelope.
 */
export function errorHandler(
  _err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  res.status(500).json({ error: { code: 'STUB', message: 'Not implemented' } });
}
