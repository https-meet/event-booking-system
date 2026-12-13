import { describe, expect, it } from 'vitest';
import { evaluatePasswordRules, getRegisterPasswordError, isStrongPassword } from './password';

describe('password validation helpers', () => {
  it('evaluates all 5 password complexity rules cleanly', () => {
    const empty = evaluatePasswordRules('');
    expect(empty.map((r) => [r.id, r.met])).toEqual([
      ['length', false],
      ['uppercase', false],
      ['lowercase', false],
      ['number', false],
      ['special', false],
    ]);

    const strong = evaluatePasswordRules('AdminPass#2026');
    expect(strong.every((r) => r.met)).toBe(true);
  });

  it('rejects missing rules and treats spaces as invalid special characters', () => {
    expect(isStrongPassword('Pass1!')).toBe(false);
    expect(isStrongPassword('password1!')).toBe(false);
    expect(isStrongPassword('PASSWORD1!')).toBe(false);
    expect(isStrongPassword('Password!')).toBe(false);
    expect(isStrongPassword('Password123')).toBe(false);
    expect(isStrongPassword('Password 1')).toBe(false);
    expect(isStrongPassword('Password123!')).toBe(true);
  });

  it('returns clear register error messages for short vs incomplete passwords', () => {
    expect(getRegisterPasswordError('short')).toMatch(/at least 8 characters/i);
    expect(getRegisterPasswordError('Password123')).toMatch(/uppercase|lowercase|number|special/i);
    expect(getRegisterPasswordError('Password123!')).toBeUndefined();
  });
});
