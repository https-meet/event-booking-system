import { AuthService } from '../../src/modules/auth/auth.service';
import { ConflictError, UnauthorizedError } from '../../src/shared/errors/AppError';
import { FakePasswordHasher } from '../fakes/FakePasswordHasher';
import { FakeTokenService } from '../fakes/FakeTokenService';
import { FakeUserRepository } from '../fakes/FakeUserRepository';

describe('AuthService', () => {
  let userRepo: FakeUserRepository;
  let passwordHasher: FakePasswordHasher;
  let tokenService: FakeTokenService;
  let authService: AuthService;

  beforeEach(() => {
    userRepo = new FakeUserRepository();
    passwordHasher = new FakePasswordHasher();
    tokenService = new FakeTokenService();
    authService = new AuthService(userRepo, passwordHasher, tokenService);
  });

  describe('register', () => {
    it('creates a USER with a hashed password, lowercases/trims email, and omits passwordHash', async () => {
      const user = await authService.register({
        name: 'Meet Chauhan',
        email: '  Meet@Example.COM ',
        password: 'Password123',
      });

      expect(user.id).toBeTruthy();
      expect(user).toEqual({
        id: user.id,
        name: 'Meet Chauhan',
        email: 'meet@example.com',
        role: 'USER',
      });
      expect((user as unknown as Record<string, unknown>).passwordHash).toBeUndefined();

      const stored = await userRepo.findByEmail('meet@example.com');
      expect(stored?.passwordHash).toBe('hashed:Password123');
      expect(stored?.passwordHash).not.toBe('Password123');
    });

    it('rejects duplicate email with 409 EMAIL_ALREADY_REGISTERED', async () => {
      await authService.register({
        name: 'First',
        email: 'dup@example.com',
        password: 'Password123',
      });

      const promise = authService.register({
        name: 'Second',
        email: 'DUP@example.com',
        password: 'Password456',
      });

      await expect(promise).rejects.toThrow(ConflictError);
      await expect(promise).rejects.toMatchObject({
        statusCode: 409,
        code: 'EMAIL_ALREADY_REGISTERED',
      });
    });
  });

  describe('login', () => {
    it('returns a signed token and PublicUser for valid credentials', async () => {
      const registered = await authService.register({
        name: 'Meet',
        email: 'meet@example.com',
        password: 'Password123',
      });

      const result = await authService.login({
        email: ' MEET@example.com ',
        password: 'Password123',
      });

      expect(result.user).toEqual(registered);
      expect((result.user as unknown as Record<string, unknown>).passwordHash).toBeUndefined();
      expect(tokenService.verify(result.token)).toEqual({
        sub: registered.id,
        role: 'USER',
      });
    });

    it('rejects unknown email and wrong password with the same 401 INVALID_CREDENTIALS message', async () => {
      await authService.register({
        name: 'Meet',
        email: 'meet@example.com',
        password: 'Password123',
      });

      let unknownError: unknown;
      let wrongPwError: unknown;

      try {
        await authService.login({ email: 'nobody@example.com', password: 'Password123' });
      } catch (err) {
        unknownError = err;
      }

      try {
        await authService.login({ email: 'meet@example.com', password: 'WrongPassword' });
      } catch (err) {
        wrongPwError = err;
      }

      expect(unknownError).toBeInstanceOf(UnauthorizedError);
      expect(wrongPwError).toBeInstanceOf(UnauthorizedError);
      expect(unknownError).toMatchObject({
        statusCode: 401,
        code: 'INVALID_CREDENTIALS',
      });
      expect(wrongPwError).toMatchObject({
        statusCode: 401,
        code: 'INVALID_CREDENTIALS',
        message: (unknownError as UnauthorizedError).message,
      });
    });
  });
});
