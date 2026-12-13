import { z } from 'zod';
import { buildStrongPasswordSchema } from '../../shared/password';

const normalizedEmailSchema = z
  .string()
  .trim()
  .pipe(z.email('Must be a valid email address'))
  .transform((value) => value.toLowerCase());

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Name is required')
      .max(80, 'Name must be at most 80 characters'),
    email: normalizedEmailSchema,
    password: buildStrongPasswordSchema('Password'),
  })
  .strict();

export const loginSchema = z
  .object({
    email: normalizedEmailSchema,
    password: z.string().min(1, 'Password is required'),
  })
  .strict();

export type RegisterBody = z.infer<typeof registerSchema>;
export type LoginBody = z.infer<typeof loginSchema>;
