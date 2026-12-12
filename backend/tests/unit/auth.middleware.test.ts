import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { ForbiddenError, UnauthorizedError } from '../../src/shared/errors/AppError';
import { authenticate } from '../../src/shared/middleware/authenticate';
import { requireRole } from '../../src/shared/middleware/requireRole';
import { JwtTokenService } from '../../src/shared/services/TokenService';

describe('authenticate and requireRole middleware', () => {
  const testSecret = 'middleware-test-secret';
  const tokenService = new JwtTokenService(testSecret, '1h');
  const res = {} as Response;

  describe('authenticate', () => {
    const middleware = authenticate(tokenService);

    it('rejects missing Authorization header with 401 UNAUTHORIZED', () => {
      const req = { headers: {} } as Request;
      const next = jest.fn() as NextFunction;

      middleware(req, res, next);

      const err = (next as jest.Mock).mock.calls[0][0];
      expect(err).toBeInstanceOf(UnauthorizedError);
      expect(err).toMatchObject({ statusCode: 401, code: 'UNAUTHORIZED' });
    });

    it('rejects malformed Authorization header with 401 UNAUTHORIZED', () => {
      const req = { headers: { authorization: 'Token abc' } } as Request;
      const next = jest.fn() as NextFunction;

      middleware(req, res, next);

      const err = (next as jest.Mock).mock.calls[0][0];
      expect(err).toBeInstanceOf(UnauthorizedError);
    });

    it('rejects bad signature with 401 UNAUTHORIZED', () => {
      const badToken = new JwtTokenService('wrong-secret', '1h').sign({
        sub: 'u-1',
        role: 'USER',
      });
      const req = { headers: { authorization: `Bearer ${badToken}` } } as Request;
      const next = jest.fn() as NextFunction;

      middleware(req, res, next);

      const err = (next as jest.Mock).mock.calls[0][0];
      expect(err).toBeInstanceOf(UnauthorizedError);
    });

    it('rejects genuinely expired token with 401 UNAUTHORIZED', () => {
      const expiredToken = jwt.sign({ sub: 'u-1', role: 'USER' }, testSecret, {
        expiresIn: -10,
      });
      const req = { headers: { authorization: `Bearer ${expiredToken}` } } as Request;
      const next = jest.fn() as NextFunction;

      middleware(req, res, next);

      const err = (next as jest.Mock).mock.calls[0][0];
      expect(err).toBeInstanceOf(UnauthorizedError);
    });

    it('attaches req.user and calls next() for a valid Bearer token', () => {
      const token = tokenService.sign({ sub: 'u-1', role: 'ADMIN' });
      const req = { headers: { authorization: `Bearer ${token}` } } as Request;
      const next = jest.fn() as NextFunction;

      middleware(req, res, next);

      expect(next).toHaveBeenCalledWith();
      expect(req.user).toEqual({ sub: 'u-1', role: 'ADMIN' });
    });
  });

  describe('requireRole', () => {
    const adminOnly = requireRole('ADMIN');

    it('rejects USER role with 403 FORBIDDEN', () => {
      const req = { user: { sub: 'u-1', role: 'USER' } } as Request;
      const next = jest.fn() as NextFunction;

      adminOnly(req, res, next);

      const err = (next as jest.Mock).mock.calls[0][0];
      expect(err).toBeInstanceOf(ForbiddenError);
      expect(err).toMatchObject({ statusCode: 403, code: 'FORBIDDEN' });
    });

    it('allows ADMIN role to proceed', () => {
      const req = { user: { sub: 'a-1', role: 'ADMIN' } } as Request;
      const next = jest.fn() as NextFunction;

      adminOnly(req, res, next);

      expect(next).toHaveBeenCalledWith();
    });
  });
});
