import path from 'node:path';
import { PrismaPg } from '@prisma/adapter-pg';
import dotenv from 'dotenv';
import { parseEnv } from '../src/config/env';
import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaUserRepository } from '../src/modules/users/user.repository';
import { BcryptPasswordHasher } from '../src/shared/services/PasswordHasher';
import { parseAdminSeedEnv, seedAdmin } from './seed-admin';

dotenv.config({ path: path.resolve(__dirname, '../.env'), quiet: true });

async function main(): Promise<void> {
  const env = parseEnv(process.env);
  const adminConfig = parseAdminSeedEnv(process.env);

  const adapter = new PrismaPg({ connectionString: env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter });

  try {
    const userRepo = new PrismaUserRepository(prisma);
    const passwordHasher = new BcryptPasswordHasher(env.BCRYPT_ROUNDS);
    const result = await seedAdmin(userRepo, passwordHasher, adminConfig);

    console.log(
      result.created
        ? `Seeded admin user: ${result.email}`
        : `Admin user already exists (unchanged): ${result.email}`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err: unknown) => {
  console.error('Admin seed failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
