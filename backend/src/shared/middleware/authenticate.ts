import { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../errors/AppError';
import { TokenService } from '../services/TokenService';

/**
 * Middleware that extracts and verifies a Bearer JWT from the Authorization header.
 */
export function authenticate(tokenService: TokenService) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      next(new UnauthorizedError('Authentication required.'));
      return;
    }

    const token = header.slice('Bearer '.length).trim();
    if (!token) {
      next(new UnauthorizedError('Authentication required.'));
      return;
    }

    try {
      req.user = tokenService.verify(token);
      next();
    } catch (err) {
      next(err);
    }
  };
}
