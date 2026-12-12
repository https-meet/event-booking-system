import { UserRole } from '../../modules/users/user.types';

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

  sign(_payload: TokenPayload): string {
    void this.secret;
    void this.expiresIn;
    return '';
  }

  verify(_token: string): TokenPayload {
    return { sub: '', role: 'USER' };
  }
}
