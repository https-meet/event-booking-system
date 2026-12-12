import { randomUUID } from 'node:crypto';
import { CreateUserInput, UserRepository } from '../../src/modules/users/user.repository';
import { UserRecord } from '../../src/modules/users/user.types';
import { ConflictError } from '../../src/shared/errors/AppError';

/**
 * In-memory UserRepository double for fast AuthService unit tests.
 */
export class FakeUserRepository implements UserRepository {
  private readonly users: UserRecord[] = [];

  async findByEmail(email: string): Promise<UserRecord | null> {
    return this.users.find((u) => u.email === email) ?? null;
  }

  async findById(id: string): Promise<UserRecord | null> {
    return this.users.find((u) => u.id === id) ?? null;
  }

  async create(input: CreateUserInput): Promise<UserRecord> {
    if (this.users.some((u) => u.email === input.email)) {
      throw new ConflictError('Email is already registered.', 'EMAIL_ALREADY_REGISTERED');
    }

    const user: UserRecord = {
      id: randomUUID(),
      name: input.name,
      email: input.email,
      passwordHash: input.passwordHash,
      role: input.role,
      createdAt: new Date(),
    };
    this.users.push(user);
    return { ...user };
  }
}
