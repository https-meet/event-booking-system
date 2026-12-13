export interface PasswordRuleResult {
  id: 'length' | 'uppercase' | 'lowercase' | 'number' | 'special';
  label: string;
  met: boolean;
}

const PASSWORD_RULE_DEFINITIONS: ReadonlyArray<{
  id: PasswordRuleResult['id'];
  label: string;
  test: (password: string) => boolean;
}> = [
  { id: 'length', label: '8+ characters', test: (password) => password.length >= 8 },
  { id: 'uppercase', label: 'Uppercase letter', test: (password) => /[A-Z]/.test(password) },
  { id: 'lowercase', label: 'Lowercase letter', test: (password) => /[a-z]/.test(password) },
  { id: 'number', label: 'Number (0-9)', test: (password) => /[0-9]/.test(password) },
  {
    id: 'special',
    label: 'Special character',
    test: (password) => /[^\p{L}\p{N}\s]/u.test(password),
  },
];

/**
 * Evaluates registration password requirements.
 * Must stay in sync with backend/src/shared/password.ts.
 */
export function evaluatePasswordRules(password: string): PasswordRuleResult[] {
  return PASSWORD_RULE_DEFINITIONS.map((rule) => ({
    id: rule.id,
    label: rule.label,
    met: rule.test(password),
  }));
}

export function isStrongPassword(password: string): boolean {
  return PASSWORD_RULE_DEFINITIONS.every((rule) => rule.test(password));
}

export function getRegisterPasswordError(password: string): string | undefined {
  if (password.length < 8) {
    return 'Password must be at least 8 characters.';
  }
  if (!isStrongPassword(password)) {
    return 'Password must include uppercase, lowercase, a number, and a special character.';
  }
  return undefined;
}
