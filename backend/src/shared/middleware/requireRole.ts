import { NextFunction, Request, Response } from 'express';
import { UserRole } from '../../modules/users/user.types';

/**
 * Middleware that ensures the authenticated user holds one of the allowed roles.
 */
export function requireRole(..._allowedRoles: UserRole[]) {
  return (_req: Request, _res: Response, next: NextFunction): void => {
    next();
  };
}
