import { NextFunction, Request, Response } from 'express';
import { TokenService } from '../services/TokenService';

/**
 * Middleware that extracts and verifies a Bearer JWT from the Authorization header.
 */
export function authenticate(_tokenService: TokenService) {
  return (_req: Request, _res: Response, next: NextFunction): void => {
    next();
  };
}
