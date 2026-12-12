import jwt from 'jsonwebtoken';
import { UserRole } from '../../modules/users/user.types';
import { UnauthorizedError } from '../errors/AppError';

export interface TokenPayload {
  sub: string;
  role: UserRole;
}

/**
 * Abstraction for signing and verifying authentication tokens.
 */
export interface TokenService {
  sign(payload: TokenPayload): string;
  verify(token: string): TokenPayload;
}

/**
 * Production token service backed by HMAC-SHA256 JSON Web Tokens.
 */
export class JwtTokenService implements TokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: string,
  ) {}

  sign(payload: TokenPayload): string {
    return jwt.sign({ sub: payload.sub, role: payload.role }, this.secret, {
      expiresIn: this.expiresIn as jwt.SignOptions['expiresIn'],
    });
  }

  verify(token: string): TokenPayload {
    try {
      const decoded = jwt.verify(token, this.secret);
      if (typeof decoded !== 'object' || decoded === null) {
        throw new UnauthorizedError('Invalid or expired token.');
      }

      const sub = decoded.sub;
      const role = (decoded as jwt.JwtPayload).role;
      if (typeof sub !== 'string' || (role !== 'USER' && role !== 'ADMIN')) {
        throw new UnauthorizedError('Invalid or expired token.');
      }

      return { sub, role };
    } catch {
      throw new UnauthorizedError('Invalid or expired token.');
    }
  }
}
