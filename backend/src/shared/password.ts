import { z } from 'zod';

const PASSWORD_RULES: ReadonlyArray<{ pattern: RegExp; requirement: string }> = [
  { pattern: /[A-Z]/, requirement: 'an uppercase letter' },
  { pattern: /[a-z]/, requirement: 'a lowercase letter' },
  { pattern: /[0-9]/, requirement: 'a number' },
  { pattern: /[^\p{L}\p{N}\s]/u, requirement: 'a special character' },
];

/**
 * Password complexity schema applied to registration and admin seeding.
 */
export function buildStrongPasswordSchema(label = 'Password') {
  let schema = z.string().min(8, `${label} must be at least 8 characters`);
  for (const rule of PASSWORD_RULES) {
    schema = schema.regex(rule.pattern, `${label} must include ${rule.requirement}`);
  }
  return schema;
}
