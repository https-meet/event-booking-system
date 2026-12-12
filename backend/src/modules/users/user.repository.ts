import { Prisma, PrismaClient } from '../../generated/prisma/client';
import { ConflictError } from '../../shared/errors/AppError';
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

  async findByEmail(email: string): Promise<UserRecord | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async findById(id: string): Promise<UserRecord | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async create(input: CreateUserInput): Promise<UserRecord> {
    try {
      return await this.prisma.user.create({
        data: {
          name: input.name,
          email: input.email,
          passwordHash: input.passwordHash,
          role: input.role,
        },
      });
    } catch (err: unknown) {
      // Handle race conditions where two concurrent registrations pass findByEmail together.
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictError('Email is already registered.', 'EMAIL_ALREADY_REGISTERED');
      }
      throw err;
    }
  }
}
