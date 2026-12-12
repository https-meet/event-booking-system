import request from 'supertest';
import { createApp } from '../../src/app';

describe('CORS preflight configuration', () => {
  const allowedOrigin = 'http://localhost:5173';
  const app = createApp({ corsOrigin: allowedOrigin });

  it('allows FRONTEND_ORIGIN and Authorization header on OPTIONS preflight', async () => {
    const res = await request(app)
      .options('/api/events/some-id/book')
      .set('Origin', allowedOrigin)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'authorization, content-type');

    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe(allowedOrigin);
    expect(res.headers['access-control-allow-headers']?.toLowerCase()).toContain('authorization');
    expect(res.headers['access-control-allow-methods']?.toUpperCase()).toContain('POST');
  });

  it('does not allow unlisted origins', async () => {
    const res = await request(app)
      .options('/api/events')
      .set('Origin', 'https://evil.example.com')
      .set('Access-Control-Request-Method', 'GET');

    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
});
