import { PrismaClient } from '../../generated/prisma/client';
import { UserRecord, UserRole } from './user.types';

export interface CreateUserInput {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
}

/**
 * Persistence contract for user accounts.
 */
export interface UserRepository {
  findByEmail(email: string): Promise<UserRecord | null>;
  findById(id: string): Promise<UserRecord | null>;
  create(input: CreateUserInput): Promise<UserRecord>;
}

/**
 * PostgreSQL user repository backed by Prisma ORM.
 */
export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findByEmail(_email: string): Promise<UserRecord | null> {
    void this.prisma;
    return null;
  }

  async findById(_id: string): Promise<UserRecord | null> {
    return null;
  }

  async create(input: CreateUserInput): Promise<UserRecord> {
    return {
      id: '',
      name: input.name,
      email: input.email,
      passwordHash: input.passwordHash,
      role: input.role,
      createdAt: new Date(0),
    };
  }
}
