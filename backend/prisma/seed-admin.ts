import { z } from 'zod';
import { UserRepository } from '../src/modules/users/user.repository';
import { buildStrongPasswordSchema } from '../src/shared/password';
import { PasswordHasher } from '../src/shared/services/PasswordHasher';

const adminSeedSchema = z.object({
  ADMIN_NAME: z.string().trim().min(1, 'ADMIN_NAME is required'),
  ADMIN_EMAIL: z
    .string()
    .trim()
    .pipe(z.email('ADMIN_EMAIL must be a valid email'))
    .transform((value) => value.toLowerCase()),
  ADMIN_PASSWORD: buildStrongPasswordSchema('ADMIN_PASSWORD'),
});

export interface AdminSeedConfig {
  name: string;
  email: string;
  password: string;
}

/**
 * Parses and validates ADMIN_* environment variables required by the admin seed script.
 * @throws Error if any ADMIN_* variable is missing or invalid.
 */
export function parseAdminSeedEnv(rawEnv: NodeJS.ProcessEnv): AdminSeedConfig {
  const result = adminSeedSchema.safeParse(rawEnv);
  if (!result.success) {
    const summary = result.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid admin seed configuration: ${summary}`);
  }

  return {
    name: result.data.ADMIN_NAME,
    email: result.data.ADMIN_EMAIL,
    password: result.data.ADMIN_PASSWORD,
  };
}

/**
 * Ensures the configured ADMIN user exists without overwriting any existing user.
 */
export async function seedAdmin(
  userRepo: UserRepository,
  passwordHasher: PasswordHasher,
  config: AdminSeedConfig,
): Promise<{ created: boolean; email: string }> {
  const email = config.email.trim().toLowerCase();
  const existing = await userRepo.findByEmail(email);
  if (existing) {
    return { created: false, email };
  }

  const passwordHash = await passwordHasher.hash(config.password);
  await userRepo.create({
    name: config.name.trim(),
    email,
    passwordHash,
    role: 'ADMIN',
  });

  return { created: true, email };
}
