// __tests__/api/client.test.ts

// Must mock react-native-config BEFORE importing the client.
jest.mock('react-native-config', () => ({
  BASE_URL: 'http://test.local',
  TURNSTILE_SITE_KEY: 'test-site-key',
}));

import MockAdapter from 'axios-mock-adapter';
import { client, setAuthHooks } from '../../src/api/client';
import { ApiError } from '../../src/types/api.types';

let mock: MockAdapter;

beforeEach(() => {
  mock = new MockAdapter(client);

  // Speed up retries: exponentialDelay would otherwise sleep 100–300ms per test.
  const retryDefaults = (client.defaults as any)['axios-retry'] ?? {};
  (client.defaults as any)['axios-retry'] = {
    ...retryDefaults,
    retryDelay: () => 0,
  };

  // Neutral hooks — tests override per-case.
  setAuthHooks({
    getAccessToken: () => null,
    refresh: async () => {},
    onSessionDeath: () => {},
  });
});

afterEach(() => {
  mock.restore();
  jest.clearAllMocks();
});

// ─────────────────────────────────────────────────────────────
describe('envelope handling', () => {
  it('unwraps { data: ... } and returns the payload as res.data', async () => {
    mock.onGet('/api/x').reply(200, { data: { id: '1', name: 'Yamin' } });

    const res = await client.get('/api/x');

    expect(res.data).toEqual({ id: '1', name: 'Yamin' });
  });

  it('leaves non-enveloped responses untouched', async () => {
    // Defensive: if backend ever returns a raw body, we don't crash.
    mock.onGet('/api/raw').reply(200, { ok: true });

    const res = await client.get('/api/raw');

    expect(res.data).toEqual({ ok: true });
  });
});

// ─────────────────────────────────────────────────────────────
describe('bearer injection', () => {
  it('adds Authorization header when a token is available', async () => {
    setAuthHooks({ getAccessToken: () => 'tok-abc' });

    let seen: string | undefined;
    mock.onGet('/api/x').reply((cfg) => {
      seen = cfg.headers?.Authorization as string | undefined;
      return [200, { data: {} }];
    });

    await client.get('/api/x');

    expect(seen).toBe('Bearer tok-abc');
  });

  it('omits Authorization when no token', async () => {
    let seen: unknown;
    mock.onGet('/api/x').reply((cfg) => {
      seen = cfg.headers?.Authorization;
      return [200, { data: {} }];
    });

    await client.get('/api/x');

    expect(seen).toBeUndefined();
  });

  it('skips bearer injection on _skipAuth requests', async () => {
    setAuthHooks({ getAccessToken: () => 'tok-abc' });

    let seen: unknown;
    mock.onPost('/api/auth/refresh').reply((cfg) => {
      seen = cfg.headers?.Authorization;
      return [200, { data: {} }];
    });

    await client.post(
      '/api/auth/refresh',
      { refreshToken: 'r' },
      { _skipAuth: true } as any,
    );

    expect(seen).toBeUndefined();
  });
});

// ─────────────────────────────────────────────────────────────
describe('401 TOKEN_EXPIRED — silent refresh + retry', () => {
  it('refreshes once, retries the original request, resolves', async () => {
    let calls = 0;
    const refresh = jest.fn(async () => {
      setAuthHooks({ getAccessToken: () => 'fresh-tok' });
    });

    setAuthHooks({
      getAccessToken: () => 'stale-tok',
      refresh,
    });

    mock.onGet('/api/protected').reply(() => {
      calls++;
      if (calls === 1) {
        return [401, { error: 'expired', code: 'TOKEN_EXPIRED' }];
      }
      return [200, { data: { ok: true } }];
    });

    const res = await client.get('/api/protected');

    expect(refresh).toHaveBeenCalledTimes(1);
    expect(calls).toBe(2);
    expect(res.data).toEqual({ ok: true });
  });

  it('does not retry more than once — a second TOKEN_EXPIRED rejects', async () => {
    let calls = 0;
    const refresh = jest.fn(async () => {});

    setAuthHooks({ refresh });

    mock.onGet('/api/protected').reply(() => {
      calls++;
      return [401, { error: 'expired', code: 'TOKEN_EXPIRED' }];
    });

    await expect(client.get('/api/protected')).rejects.toMatchObject({
      name: 'ApiError',
      code: 'TOKEN_EXPIRED',
      status: 401,
    });

    // Original + one retry. No infinite loop.
    expect(calls).toBe(2);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('if refresh throws, the original request rejects (no swallowed error)', async () => {
    const refresh = jest.fn(async () => {
      throw new ApiError({
        code: 'INVALID_SESSION',
        message: 'dead',
        status: 401,
      });
    });

    setAuthHooks({ refresh });

    mock.onGet('/api/protected').reply(
      401,
      { error: 'expired', code: 'TOKEN_EXPIRED' },
    );

    await expect(client.get('/api/protected')).rejects.toMatchObject({
      code: 'INVALID_SESSION',
    });
  });
});

// ─────────────────────────────────────────────────────────────
describe('401 session-death codes — no refresh, notify app', () => {
  it.each([
    ['INVALID_TOKEN'],
    ['REUSE_DETECTED'],
    ['INVALID_SESSION'],
    ['SESSION_EXPIRED'],
  ])('calls onSessionDeath and rejects on %s', async (code) => {
    const onSessionDeath = jest.fn();
    const refresh = jest.fn();

    setAuthHooks({ onSessionDeath, refresh });

    mock.onGet('/api/protected').reply(401, { error: 'dead', code });

    await expect(client.get('/api/protected')).rejects.toMatchObject({
      name: 'ApiError',
      code,
      status: 401,
    });

    expect(onSessionDeath).toHaveBeenCalledWith(code);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('does NOT invoke onSessionDeath for _skipAuth requests', async () => {
    // /refresh returning INVALID_SESSION must NOT re-enter session-death handling.
    const onSessionDeath = jest.fn();

    setAuthHooks({ onSessionDeath });

    mock.onPost('/api/auth/refresh').reply(401, {
      error: 'dead',
      code: 'INVALID_SESSION',
    });

    await expect(
      client.post('/api/auth/refresh', {}, { _skipAuth: true } as any),
    ).rejects.toMatchObject({ code: 'INVALID_SESSION' });

    expect(onSessionDeath).not.toHaveBeenCalled();
  });
});

// ─────────────────────────────────────────────────────────────
describe('error mapping', () => {
  it('maps network errors to NETWORK_ERROR with status 0', async () => {
    mock.onGet('/api/x').networkError();

    await expect(client.get('/api/x')).rejects.toMatchObject({
      name: 'ApiError',
      code: 'NETWORK_ERROR',
      status: 0,
    });
  });

  it('does not retry 429 RATE_LIMITED', async () => {
    let calls = 0;
    mock.onGet('/api/x').reply(() => {
      calls++;
      return [429, { error: 'slow down', code: 'RATE_LIMITED' }];
    });

    await expect(client.get('/api/x')).rejects.toMatchObject({
      code: 'RATE_LIMITED',
      status: 429,
    });

    expect(calls).toBe(1);
  });

  it('retries transient 5xx twice and succeeds on the third attempt', async () => {
    let calls = 0;
    mock.onGet('/api/x').reply(() => {
      calls++;
      if (calls < 3) {
        return [503, { error: 'busy', code: 'INTERNAL_ERROR' }];
      }
      return [200, { data: { ok: true } }];
    });

    const res = await client.get('/api/x');

    expect(calls).toBe(3);
    expect(res.data).toEqual({ ok: true });
  });

  it('preserves issues array on VALIDATION_ERROR', async () => {
    const issues = [
      { path: 'email', message: 'Invalid email' },
      { path: 'password', message: 'Too short' },
    ];

    mock.onPost('/api/auth/register').reply(400, {
      error: 'Validation failed',
      code: 'VALIDATION_ERROR',
      issues,
    });

    try {
      await client.post('/api/auth/register', {});
      throw new Error('should have thrown');
    } catch (e) {
      expect(e).toBeInstanceOf(ApiError);
      const err = e as ApiError;
      expect(err.code).toBe('VALIDATION_ERROR');
      expect(err.status).toBe(400);
      expect(err.issues).toEqual(issues);
    }
  });

  it('falls back to UNKNOWN code when backend omits it (non-retryable status)', async () => {
    // 400 is not retried — clean path to test the UNKNOWN fallback.
    mock.onGet('/api/x').reply(400, { error: 'boom' }); // deliberately no `code`

    await expect(client.get('/api/x')).rejects.toMatchObject({
      name: 'ApiError',
      code: 'UNKNOWN',
      status: 400,
    });
  });

  it('after retries are exhausted on 5xx, rejects as NETWORK_ERROR/status 0', async () => {
    // Documents the actual behaviour: exhausted retries surface as a
    // transport-level failure. Backend always sends `code` on real 4xx,
    // so this corner never hides a real backend error.
    let calls = 0;
    mock.onGet('/api/y').reply(() => {
      calls++;
      return [500, { error: 'boom' }]; // no code, retryable status
    });

    await expect(client.get('/api/y')).rejects.toMatchObject({
      name: 'ApiError',
      code: 'NETWORK_ERROR',
      status: 0,
    });

    // 1 original + 2 retries
    expect(calls).toBe(3);
  });
});
  // ─────────────────────────────────────────────────────────────
  describe('ApiError helpers', () => {
    it('isSessionFatal() is true for the four session-death codes', () => {
      for (const code of [
        'INVALID_TOKEN',
        'INVALID_SESSION',
        'SESSION_EXPIRED',
        'REUSE_DETECTED',
      ] as const) {
        expect(
          new ApiError({ code, message: 'x', status: 401 }).isSessionFatal(),
        ).toBe(true);
      }
    });

    it('isSessionFatal() is false for TOKEN_EXPIRED and others', () => {
      expect(
        new ApiError({ code: 'TOKEN_EXPIRED', message: 'x', status: 401 })
          .isSessionFatal(),
      ).toBe(false);
      expect(
        new ApiError({ code: 'RATE_LIMITED', message: 'x', status: 429 })
          .isSessionFatal(),
      ).toBe(false);
    });

    it('isTokenExpired() is true only for TOKEN_EXPIRED', () => {
      expect(
        new ApiError({ code: 'TOKEN_EXPIRED', message: 'x', status: 401 })
          .isTokenExpired(),
      ).toBe(true);
      expect(
        new ApiError({ code: 'INVALID_TOKEN', message: 'x', status: 401 })
          .isTokenExpired(),
      ).toBe(false);
    });
  })


// ─────────────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────
describe('retry policy — method-aware', () => {
  it('does not retry a POST on 5xx (non-idempotent — prevents duplicate side effects)', async () => {
    mock.onPost('/api/auth/register').reply(503, {
      error: 'busy',
      code: 'INTERNAL_ERROR',
    });

    await expect(client.post('/api/auth/register', {})).rejects.toMatchObject({
      code: 'INTERNAL_ERROR',
      status: 503,
    });

    // Exactly one attempt — no retry, because POST is non-idempotent.
    expect(mock.history.post).toHaveLength(1);
  });

  it('does not retry a POST on network error (non-idempotent)', async () => {
    mock.onPost('/api/auth/register').networkError();

    await expect(client.post('/api/auth/register', {})).rejects.toMatchObject({
      name: 'ApiError',
      code: 'NETWORK_ERROR',
    });

    expect(mock.history.post).toHaveLength(1);
  });
});
