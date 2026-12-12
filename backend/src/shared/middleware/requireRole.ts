import { NextFunction, Request, Response } from 'express';
import { UserRole } from '../../modules/users/user.types';
import { ForbiddenError, UnauthorizedError } from '../errors/AppError';

/**
 * Middleware that ensures the authenticated user holds one of the allowed roles.
 */
export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedError('Authentication required.'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(new ForbiddenError('Insufficient permissions.'));
      return;
    }

    next();
  };
}
