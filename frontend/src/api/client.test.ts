import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiRequest, configureApiClient } from './client';

describe('apiRequest client', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    configureApiClient({ getToken: () => null, onUnauthorized: () => undefined });
  });

  it('attaches Authorization Bearer header when token exists and returns parsed JSON', async () => {
    configureApiClient({ getToken: () => 'jwt-token-123', onUnauthorized: vi.fn() });
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ events: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const data = await apiRequest<{ events: unknown[] }>('/api/events');

    expect(data).toEqual({ events: [] });
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toMatch(/\/api\/events$/);
    const headers = new Headers(init?.headers);
    expect(headers.get('Authorization')).toBe('Bearer jwt-token-123');
  });

  it('parses standard API error envelope into ApiError and triggers onUnauthorized on 401', async () => {
    const onUnauthorized = vi.fn();
    configureApiClient({ getToken: () => 'expired-token', onUnauthorized });

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            code: 'UNAUTHORIZED',
            message: 'Token expired.',
          },
        }),
        { status: 401, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    await expect(apiRequest('/api/events')).rejects.toMatchObject({
      name: 'ApiError',
      status: 401,
      code: 'UNAUTHORIZED',
      message: 'Token expired.',
    });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('does not trigger onUnauthorized on 401 when skipUnauthorizedHandler is true', async () => {
    const onUnauthorized = vi.fn();
    configureApiClient({ getToken: () => null, onUnauthorized });

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Invalid email or password.',
          },
        }),
        { status: 401, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    await expect(
      apiRequest('/api/auth/login', { method: 'POST', skipUnauthorizedHandler: true }),
    ).rejects.toBeInstanceOf(ApiError);
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('returns undefined for 204 No Content responses', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 204 }));

    const result = await apiRequest<void>('/api/events/1', { method: 'DELETE' });
    expect(result).toBeUndefined();
  });
});
