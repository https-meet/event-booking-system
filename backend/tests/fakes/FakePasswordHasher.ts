import { PasswordHasher } from '../../src/shared/services/PasswordHasher';

/**
 * Deterministic in-memory password hasher for fast unit tests.
 */
export class FakePasswordHasher implements PasswordHasher {
  async hash(plainText: string): Promise<string> {
    return `hashed:${plainText}`;
  }

  async compare(plainText: string, hash: string): Promise<boolean> {
    return hash === `hashed:${plainText}`;
  }
}
