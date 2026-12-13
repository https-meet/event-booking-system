import { z } from 'zod';

/**
 * Password complexity schema applied to registration and admin seeding.
 */
export function buildStrongPasswordSchema(label = 'Password') {
  return z.string().min(8, `${label} must be at least 8 characters`);
}
