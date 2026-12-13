export interface PasswordRuleResult {
  id: 'length' | 'uppercase' | 'lowercase' | 'number' | 'special';
  label: string;
  met: boolean;
}

/**
 * Evaluates registration password requirements.
 * Must stay in sync with backend/src/shared/password.ts.
 */
export function evaluatePasswordRules(password: string): PasswordRuleResult[] {
  return [{ id: 'length', label: '8+ characters', met: password.length >= 8 }];
}

export function isStrongPassword(password: string): boolean {
  return password.length >= 8;
}

export function getRegisterPasswordError(password: string): string | undefined {
  if (password.length < 8) {
    return 'Password must be at least 8 characters.';
  }
  return undefined;
}
