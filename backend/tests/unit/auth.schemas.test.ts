import { NextFunction, Request, Response } from 'express';
import { loginSchema, registerSchema } from '../../src/modules/auth/auth.schemas';
import { ValidationError } from '../../src/shared/errors/AppError';
import { validateBody } from '../../src/shared/middleware/validate';

function runValidateBody(schema: typeof registerSchema | typeof loginSchema, body: unknown) {
  const req = { body } as Request;
  const res = {} as Response;
  const next = jest.fn() as NextFunction;

  validateBody(schema)(req, res, next);
  return { req, next };
}

describe('validateBody and auth schemas', () => {
  it('normalizes valid register payload (trims name, trims and lowercases email)', () => {
    const { req, next } = runValidateBody(registerSchema, {
      name: '  Meet Chauhan  ',
      email: '  Meet.User@Example.COM ',
      password: 'Password123!',
    });

    expect(next).toHaveBeenCalledWith();
    expect(req.body).toEqual({
      name: 'Meet Chauhan',
      email: 'meet.user@example.com',
      password: 'Password123!',
    });
  });

  it('rejects a role field in register payload with ValidationError', () => {
    const { next } = runValidateBody(registerSchema, {
      name: 'Meet',
      email: 'meet@example.com',
      password: 'Password123!',
      role: 'ADMIN',
    });

    const err = (next as jest.Mock).mock.calls[0][0];
    expect(err).toBeInstanceOf(ValidationError);
    expect(err.statusCode).toBe(400);
    expect(err.code).toBe('VALIDATION_ERROR');
  });

  it('rejects invalid email, short password, and missing name with field details', () => {
    const { next } = runValidateBody(registerSchema, {
      name: '',
      email: 'not-an-email',
      password: 'short',
    });

    const err = (next as jest.Mock).mock.calls[0][0] as ValidationError;
    expect(err).toBeInstanceOf(ValidationError);
    expect(err.details?.map((d) => d.field)).toEqual(
      expect.arrayContaining(['name', 'email', 'password']),
    );
  });

  it.each([
    ['missing uppercase', 'password1!'],
    ['missing lowercase', 'PASSWORD1!'],
    ['missing number', 'Password!'],
    ['missing special character', 'Password123'],
    ['space instead of special character', 'Password 1'],
    ['fewer than 8 characters', 'Pass1!'],
  ])('rejects register password when %s', (_caseName, weakPassword) => {
    const { next } = runValidateBody(registerSchema, {
      name: 'Meet',
      email: 'meet@example.com',
      password: weakPassword,
    });

    const err = (next as jest.Mock).mock.calls[0][0] as ValidationError;
    expect(err).toBeInstanceOf(ValidationError);
    expect(err.statusCode).toBe(400);
    expect(err.details?.map((d) => d.field)).toContain('password');
  });

  it('keeps loginSchema free of registration complexity rules', () => {
    const { next } = runValidateBody(loginSchema, {
      email: 'user@example.com',
      password: 'weak',
    });

    expect(next).toHaveBeenCalledWith();
  });

  it('rejects missing fields on login payload', () => {
    const { next } = runValidateBody(loginSchema, { email: 'user@example.com' });

    const err = (next as jest.Mock).mock.calls[0][0];
    expect(err).toBeInstanceOf(ValidationError);
  });
});
