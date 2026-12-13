import { parseAdminSeedEnv, seedAdmin } from '../../prisma/seed-admin';
import { PrismaUserRepository } from '../../src/modules/users/user.repository';
import { BcryptPasswordHasher } from '../../src/shared/services/PasswordHasher';
import { createTestPrismaClient, resetDatabase } from '../helpers/db';

describe('Admin seed (seedAdmin)', () => {
  const prisma = createTestPrismaClient();
  const userRepo = new PrismaUserRepository(prisma);
  const passwordHasher = new BcryptPasswordHasher(4);

  beforeEach(async () => {
    await resetDatabase(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('creates an ADMIN user with lowercased email and hashed password', async () => {
    const result = await seedAdmin(userRepo, passwordHasher, {
      name: 'Admin User',
      email: '  Admin@Example.COM ',
      password: 'AdminPassword123!',
    });

    expect(result).toEqual({ created: true, email: 'admin@example.com' });

    const stored = await prisma.user.findUnique({ where: { email: 'admin@example.com' } });
    expect(stored).not.toBeNull();
    expect(stored?.role).toBe('ADMIN');
    expect(stored?.name).toBe('Admin User');
    await expect(
      passwordHasher.compare('AdminPassword123!', stored?.passwordHash ?? ''),
    ).resolves.toBe(true);
  });

  it('is idempotent and never overwrites an existing user on re-run', async () => {
    await seedAdmin(userRepo, passwordHasher, {
      name: 'Original Admin',
      email: 'admin@example.com',
      password: 'FirstPassword123!',
    });
    const firstSnapshot = await prisma.user.findUnique({ where: { email: 'admin@example.com' } });

    const secondResult = await seedAdmin(userRepo, passwordHasher, {
      name: 'Changed Name',
      email: 'admin@example.com',
      password: 'SecondPassword123!',
    });

    expect(secondResult).toEqual({ created: false, email: 'admin@example.com' });
    const afterSecond = await prisma.user.findUnique({ where: { email: 'admin@example.com' } });
    expect(afterSecond?.name).toBe('Original Admin');
    expect(afterSecond?.passwordHash).toBe(firstSnapshot?.passwordHash);
    expect(await prisma.user.count()).toBe(1);
  });

  it('parseAdminSeedEnv fails fast when ADMIN_* variables are missing', () => {
    expect(() => parseAdminSeedEnv({ ADMIN_EMAIL: 'admin@example.com' })).toThrow(
      /Invalid admin seed configuration/i,
    );
  });

  it('parseAdminSeedEnv rejects weak ADMIN_PASSWORD missing complexity rules', () => {
    expect(() =>
      parseAdminSeedEnv({
        ADMIN_NAME: 'Admin',
        ADMIN_EMAIL: 'admin@example.com',
        ADMIN_PASSWORD: 'Password123',
      }),
    ).toThrow(/Invalid admin seed configuration/i);
  });
});
