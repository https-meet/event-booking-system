import request from 'supertest';
import { createApp } from '../../src/app';

describe('Express error handling integration', () => {
  it('returns 400 VALIDATION_ERROR for a malformed JSON request body', async () => {
    const app = createApp();

    const response = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{"broken":');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Malformed JSON request body.',
      },
    });
  });

  it('returns 404 NOT_FOUND in the standard error format for unknown routes', async () => {
    const app = createApp();

    const response = await request(app).get('/api/unknown-route');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'Route not found.',
      },
    });
  });
});
