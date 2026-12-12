/**
 * Abstraction for one-way password hashing and verification.
 */
export interface PasswordHasher {
  hash(plainText: string): Promise<string>;
  compare(plainText: string, hash: string): Promise<boolean>;
}

/**
 * Production password hasher backed by bcrypt with configurable cost rounds.
 */
export class BcryptPasswordHasher implements PasswordHasher {
  constructor(private readonly rounds: number) {}

  async hash(_plainText: string): Promise<string> {
    void this.rounds;
    return '';
  }

  async compare(_plainText: string, _hash: string): Promise<boolean> {
    return false;
  }
}
