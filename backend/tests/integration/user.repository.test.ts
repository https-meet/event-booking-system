import { PrismaUserRepository } from '../../src/modules/users/user.repository';
import { ConflictError } from '../../src/shared/errors/AppError';
import { createTestPrismaClient, resetDatabase } from '../helpers/db';

describe('PrismaUserRepository', () => {
  const prisma = createTestPrismaClient();
  const repo = new PrismaUserRepository(prisma);

  beforeEach(async () => {
    await resetDatabase(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('creates a user and retrieves it by email and id', async () => {
    const created = await repo.create({
      name: 'Meet',
      email: 'meet@example.com',
      passwordHash: 'hashed-pw',
      role: 'USER',
    });

    expect(created.id).toBeTruthy();
    expect(created.email).toBe('meet@example.com');
    expect(await repo.findByEmail('meet@example.com')).toEqual(created);
    expect(await repo.findById(created.id)).toEqual(created);
    expect(await repo.findByEmail('missing@example.com')).toBeNull();
  });

  it('maps Prisma P2002 duplicate email error to ConflictError EMAIL_ALREADY_REGISTERED', async () => {
    await repo.create({
      name: 'First',
      email: 'dup@example.com',
      passwordHash: 'hash-1',
      role: 'USER',
    });

    const promise = repo.create({
      name: 'Second',
      email: 'dup@example.com',
      passwordHash: 'hash-2',
      role: 'USER',
    });

    await expect(promise).rejects.toThrow(ConflictError);
    await expect(promise).rejects.toMatchObject({
      statusCode: 409,
      code: 'EMAIL_ALREADY_REGISTERED',
    });
  });
});
