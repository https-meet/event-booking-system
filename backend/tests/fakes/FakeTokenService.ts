import { UnauthorizedError } from '../../src/shared/errors/AppError';
import { TokenPayload, TokenService } from '../../src/shared/services/TokenService';

/**
 * Deterministic in-memory token service for fast unit tests.
 */
export class FakeTokenService implements TokenService {
  sign(payload: TokenPayload): string {
    return `fake-token:${payload.sub}:${payload.role}`;
  }

  verify(token: string): TokenPayload {
    const parts = token.split(':');
    if (parts.length !== 3 || parts[0] !== 'fake-token') {
      throw new UnauthorizedError('Invalid or expired token.');
    }

    const role = parts[2];
    if (role !== 'USER' && role !== 'ADMIN') {
      throw new UnauthorizedError('Invalid or expired token.');
    }

    return { sub: parts[1], role };
  }
}
