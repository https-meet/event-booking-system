import jwt from 'jsonwebtoken';
import { UnauthorizedError } from '../../src/shared/errors/AppError';
import { JwtTokenService } from '../../src/shared/services/TokenService';

describe('JwtTokenService', () => {
  const testSecret = 'unit-test-jwt-secret-value';
  const tokenService = new JwtTokenService(testSecret, '1h');

  it('signs a token containing sub, role, and exp and verifies it back', () => {
    const token = tokenService.sign({ sub: 'user-123', role: 'USER' });

    const decoded = jwt.decode(token) as jwt.JwtPayload | null;
    expect(decoded).not.toBeNull();
    expect(decoded?.sub).toBe('user-123');
    expect(decoded?.role).toBe('USER');
    expect(typeof decoded?.exp).toBe('number');

    expect(tokenService.verify(token)).toEqual({ sub: 'user-123', role: 'USER' });
  });

  it('throws UnauthorizedError when token has an invalid signature', () => {
    const otherService = new JwtTokenService('different-secret', '1h');
    const token = otherService.sign({ sub: 'user-123', role: 'ADMIN' });

    expect(() => tokenService.verify(token)).toThrow(UnauthorizedError);
  });

  it('throws UnauthorizedError for a genuinely expired token', () => {
    const expiredToken = jwt.sign({ sub: 'user-123', role: 'USER' }, testSecret, {
      expiresIn: -10,
    });

    expect(() => tokenService.verify(expiredToken)).toThrow(UnauthorizedError);
  });

  it('throws UnauthorizedError for a malformed token string', () => {
    expect(() => tokenService.verify('not-a-jwt')).toThrow(UnauthorizedError);
  });
});
