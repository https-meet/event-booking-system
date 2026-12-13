import request from 'supertest';
import { resetDatabase } from '../helpers/db';
import { createTestApp } from '../helpers/test-app';

describe('Auth routes (/api/auth)', () => {
  const { app, prisma, tokenService } = createTestApp();

  beforeEach(async () => {
    await resetDatabase(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('POST /api/auth/register', () => {
    it('registers a USER, hashes password in DB, lowercases email, and hides passwordHash', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Meet Chauhan',
        email: '  Meet@Example.COM ',
        password: 'Password123!',
      });

      expect(response.status).toBe(201);
      expect(response.body).toEqual({
        user: {
          id: expect.any(String),
          name: 'Meet Chauhan',
          email: 'meet@example.com',
          role: 'USER',
        },
      });
      expect(response.body.user.passwordHash).toBeUndefined();

      const dbUser = await prisma.user.findUnique({ where: { email: 'meet@example.com' } });
      expect(dbUser).not.toBeNull();
      expect(dbUser?.passwordHash).not.toBe('Password123!');
      expect(dbUser?.passwordHash.startsWith('$2')).toBe(true);
    });

    it('rejects a role field in request body with 400 VALIDATION_ERROR', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Meet',
        email: 'role-test@example.com',
        password: 'Password123!',
        role: 'ADMIN',
      });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('handles concurrent registrations for the same email (one 201, one 409)', async () => {
      const payload = {
        name: 'Concurrent User',
        email: 'race@example.com',
        password: 'Password123!',
      };

      const [first, second] = await Promise.all([
        request(app).post('/api/auth/register').send(payload),
        request(app).post('/api/auth/register').send(payload),
      ]);

      const statuses = [first.status, second.status].sort((a, b) => a - b);
      expect(statuses).toEqual([201, 409]);

      const conflictResponse = first.status === 409 ? first : second;
      expect(conflictResponse.body).toEqual({
        error: {
          code: 'EMAIL_ALREADY_REGISTERED',
          message: expect.any(String),
        },
      });
    });
  });

  describe('POST /api/auth/login', () => {
    it('returns 200 with JWT token and user for valid credentials', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Meet',
        email: 'login@example.com',
        password: 'Password123!',
      });

      const response = await request(app).post('/api/auth/login').send({
        email: 'LOGIN@example.com',
        password: 'Password123!',
      });

      expect(response.status).toBe(200);
      expect(response.body.user).toEqual({
        id: expect.any(String),
        name: 'Meet',
        email: 'login@example.com',
        role: 'USER',
      });
      expect(tokenService.verify(response.body.token)).toEqual({
        sub: response.body.user.id,
        role: 'USER',
      });
    });

    it('returns 401 INVALID_CREDENTIALS with the same message for unknown email and wrong password', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Meet',
        email: 'login@example.com',
        password: 'Password123!',
      });

      const unknownRes = await request(app).post('/api/auth/login').send({
        email: 'unknown@example.com',
        password: 'Password123!',
      });
      const wrongPwRes = await request(app).post('/api/auth/login').send({
        email: 'login@example.com',
        password: 'WrongPassword123!',
      });

      expect(unknownRes.status).toBe(401);
      expect(wrongPwRes.status).toBe(401);
      expect(unknownRes.body.error.code).toBe('INVALID_CREDENTIALS');
      expect(wrongPwRes.body.error.code).toBe('INVALID_CREDENTIALS');
      expect(wrongPwRes.body.error.message).toBe(unknownRes.body.error.message);
    });
  });
});
