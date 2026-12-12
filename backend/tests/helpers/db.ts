import path from 'node:path';
import dotenv from 'dotenv';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../src/generated/prisma/client';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

/**
 * Creates a PrismaClient connected to TEST_DATABASE_URL for integration tests.
 */
export function createTestPrismaClient(): PrismaClient {
  const connectionString = process.env.TEST_DATABASE_URL;
  if (!connectionString) {
    throw new Error('TEST_DATABASE_URL must be set for integration tests.');
  }

  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({ adapter });
}

/**
 * Truncates all application tables in the test database so every test starts clean.
 */
export async function resetDatabase(_prisma: PrismaClient): Promise<void> {
  // Intentionally empty stub until the DB reset test drives the implementation.
}
