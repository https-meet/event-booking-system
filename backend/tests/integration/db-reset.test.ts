import { createTestPrismaClient, resetDatabase } from '../helpers/db';

describe('resetDatabase helper', () => {
  const prisma = createTestPrismaClient();

  beforeEach(async () => {
    await resetDatabase(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('connects to the test DB, resets tables, and leaves zero rows', async () => {
    await prisma.user.create({
      data: {
        name: 'Test User',
        email: 'reset-check@example.com',
        passwordHash: 'hashed-password-placeholder',
      },
    });

    await resetDatabase(prisma);

    const remainingUsers = await prisma.user.count();
    expect(remainingUsers).toBe(0);
  });
});
