import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { authenticate } from '../../src/shared/middleware/authenticate';
import { errorHandler } from '../../src/shared/middleware/errorHandler';
import { requireRole } from '../../src/shared/middleware/requireRole';
import { JwtTokenService } from '../../src/shared/services/TokenService';

describe('Auth middleware HTTP integration (B-04, B-05)', () => {
  const secret = 'http-middleware-test-secret';
  const tokenService = new JwtTokenService(secret, '1h');

  const app = express();
  app.get('/protected-admin', authenticate(tokenService), requireRole('ADMIN'), (_req, res) => {
    res.status(200).json({ ok: true });
  });
  app.use(errorHandler);

  it('returns 401 UNAUTHORIZED for anonymous callers', async () => {
    const res = await request(app).get('/protected-admin');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('returns 401 UNAUTHORIZED for a genuinely expired token', async () => {
    const expired = jwt.sign({ sub: 'u-1', role: 'ADMIN' }, secret, { expiresIn: -10 });

    const res = await request(app)
      .get('/protected-admin')
      .set('Authorization', `Bearer ${expired}`);

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('returns 403 FORBIDDEN for a logged-in USER on an admin-only endpoint', async () => {
    const userToken = tokenService.sign({ sub: 'u-1', role: 'USER' });

    const res = await request(app)
      .get('/protected-admin')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('returns 200 for an authenticated ADMIN', async () => {
    const adminToken = tokenService.sign({ sub: 'a-1', role: 'ADMIN' });

    const res = await request(app)
      .get('/protected-admin')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });
});
