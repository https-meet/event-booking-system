import { UserRepository } from '../src/modules/users/user.repository';
import { PasswordHasher } from '../src/shared/services/PasswordHasher';

export interface AdminSeedConfig {
  name: string;
  email: string;
  password: string;
}

/**
 * Parses ADMIN_* environment variables required by the admin seed script.
 */
export function parseAdminSeedEnv(_rawEnv: NodeJS.ProcessEnv): AdminSeedConfig {
  return { name: '', email: '', password: '' };
}

/**
 * Ensures the configured ADMIN user exists without overwriting any existing user.
 */
export async function seedAdmin(
  _userRepo: UserRepository,
  _passwordHasher: PasswordHasher,
  _config: AdminSeedConfig,
): Promise<{ created: boolean; email: string }> {
  return { created: false, email: '' };
}
