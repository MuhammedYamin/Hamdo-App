// __tests__/services/tokenManager.test.ts

jest.mock('react-native-config', () => ({
  BASE_URL: 'http://test.local',
  TURNSTILE_SITE_KEY: 'test-site-key',
}));

jest.mock('react-native-keychain', () => {
  const store: Record<string, string> = {};
  return {
    __store: store,
    setGenericPassword: jest.fn(
      async (_u: string, pw: string, opts: { service: string }) => {
        store[opts.service] = pw;
      },
    ),
    getGenericPassword: jest.fn(async (opts: { service: string }) => {
      const pw = store[opts.service];
      return pw
        ? { username: 'hamdoo', password: pw, service: opts.service, storage: 'test' }
        : false;
    }),
    resetGenericPassword: jest.fn(async (opts: { service: string }) => {
      delete store[opts.service];
      return true;
    }),
    ACCESSIBLE: {
      WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'AccessibleWhenUnlockedThisDeviceOnly',
    },
    SECURITY_LEVEL: {
         SECURE_HARDWARE: 'SECURE_HARDWARE',
         SECURE_SOFTWARE: 'SECURE_SOFTWARE',
         ANY: 'ANY',
       },
  };
});

import MockAdapter from 'axios-mock-adapter';
import * as Keychain from 'react-native-keychain';
import { client } from '../../../src/api/client';
import {
  tokenManager,
  configureTokenManager,
} from '../../../src/services/auth/tokenManager';

const SERVICE = 'com.hamdoo.auth.refresh';

const keychainMock = Keychain as unknown as {
  __store: Record<string, string>;
  setGenericPassword: jest.Mock;
  getGenericPassword: jest.Mock;
  resetGenericPassword: jest.Mock;
};

const B64_CHARS =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
/* eslint-disable no-bitwise */
const base64UrlEncode = (input: string): string => {
  let output = '';
  let buffer = 0;
  let bits = 0;
  for (let i = 0; i < input.length; i++) {
    buffer = (buffer << 8) | input.charCodeAt(i);
    bits += 8;
    while (bits >= 6) {
      bits -= 6;
      output += B64_CHARS[(buffer >> bits) & 0x3f];
    }
  }
  if (bits > 0) {
    output += B64_CHARS[(buffer << (6 - bits)) & 0x3f];
  }
  return output.replace(/\+/g, '-').replace(/\//g, '_').replace(/[=]+$/, '');
};

const makeJwt = (expSeconds: number): string => {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64UrlEncode(JSON.stringify({ sub: 'u', exp: expSeconds }));
  return `${header}.${payload}.sig`;
};

const session = (expSeconds: number, refreshToken: string) => ({
  user: { id: 'u' },
  accessToken: makeJwt(expSeconds),
  refreshToken,
});

let mock: MockAdapter;
const onSessionDeath = jest.fn();

beforeEach(async () => {
  mock = new MockAdapter(client);
  for (const k of Object.keys(keychainMock.__store)) delete keychainMock.__store[k];
  await tokenManager.clearTokens();
  onSessionDeath.mockReset();
  configureTokenManager({ onSessionDeath });
});

afterEach(() => {
  mock.restore();
  jest.clearAllMocks();
});

// ─────────────────────────────────────────────────────────────
describe('tokenManager — access token in memory', () => {
  it('starts empty', () => {
    expect(tokenManager.getAccessToken()).toBeNull();
    expect(tokenManager.isAccessExpiring()).toBe(true);
  });

  it('setSession stores access in memory and refresh in Keychain', async () => {
    const at = makeJwt(Math.floor(Date.now() / 1000) + 15 * 60);
    await tokenManager.setSession({ accessToken: at, refreshToken: 'r-1' });

    expect(tokenManager.getAccessToken()).toBe(at);
    expect(keychainMock.__store[SERVICE]).toBe('r-1');
  });

  it('isAccessExpiring false when plenty of time left', async () => {
    await tokenManager.setSession({
      accessToken: makeJwt(Math.floor(Date.now() / 1000) + 15 * 60),
      refreshToken: 'r',
    });
    expect(tokenManager.isAccessExpiring()).toBe(false);
  });

  it('isAccessExpiring true inside the 2-min proactive window', async () => {
    await tokenManager.setSession({
      accessToken: makeJwt(Math.floor(Date.now() / 1000) + 60),
      refreshToken: 'r',
    });
    expect(tokenManager.isAccessExpiring()).toBe(true);
  });

  it('isAccessExpiring true when already expired', async () => {
    await tokenManager.setSession({
      accessToken: makeJwt(Math.floor(Date.now() / 1000) - 60),
      refreshToken: 'r',
    });
    expect(tokenManager.isAccessExpiring()).toBe(true);
  });

  it('clearTokens wipes memory and Keychain', async () => {
    await tokenManager.setSession({
      accessToken: makeJwt(Math.floor(Date.now() / 1000) + 600),
      refreshToken: 'r-x',
    });
    await tokenManager.clearTokens();

    expect(tokenManager.getAccessToken()).toBeNull();
    expect(keychainMock.__store[SERVICE]).toBeUndefined();
  });

  it('setAccessToken replaces memory only, leaves Keychain untouched', async () => {
    await tokenManager.setSession({
      accessToken: makeJwt(Math.floor(Date.now() / 1000) + 60),
      refreshToken: 'r-keep',
    });

    const fresh = makeJwt(Math.floor(Date.now() / 1000) + 900);
    tokenManager.setAccessToken(fresh);

    expect(tokenManager.getAccessToken()).toBe(fresh);
    expect(keychainMock.__store[SERVICE]).toBe('r-keep');
  });
});

// ─────────────────────────────────────────────────────────────
describe('tokenManager.refresh — happy path', () => {
  it('reads Keychain, sends the refresh token, persists rotated pair', async () => {
    keychainMock.__store[SERVICE] = 'r-old';

    const newAccess = makeJwt(Math.floor(Date.now() / 1000) + 900);

    mock.onPost('/api/auth/refresh').reply((cfg) => {
      expect(JSON.parse(cfg.data)).toEqual({ refreshToken: 'r-old' });
      expect(cfg.headers?.Authorization).toBeUndefined();
      return [200, { data: session(Math.floor(Date.now() / 1000) + 900, 'r-new') }];
    });

    const out = await tokenManager.refresh();

    expect(out.accessToken).toBe(newAccess);
    expect(out.refreshToken).toBe('r-new');
    expect(tokenManager.getAccessToken()).toBe(newAccess);
    expect(keychainMock.__store[SERVICE]).toBe('r-new');
  });
});

// ─────────────────────────────────────────────────────────────
describe('tokenManager.refresh — single flight', () => {
  it('5 concurrent calls trigger exactly 1 HTTP request', async () => {
    keychainMock.__store[SERVICE] = 'r-old';

    let calls = 0;
    mock.onPost('/api/auth/refresh').reply(() => {
      calls++;
      return [200, { data: session(Math.floor(Date.now() / 1000) + 900, 'r-new') }];
    });

    const results = await Promise.all([
      tokenManager.refresh(),
      tokenManager.refresh(),
      tokenManager.refresh(),
      tokenManager.refresh(),
      tokenManager.refresh(),
    ]);

    expect(calls).toBe(1);
    expect(results.every((r) => r.refreshToken === 'r-new')).toBe(true);
  });

  it('a subsequent refresh after settle triggers a new HTTP request', async () => {
    keychainMock.__store[SERVICE] = 'r-1';

    let calls = 0;
    mock.onPost('/api/auth/refresh').reply(() => {
      calls++;
      return [200, { data: session(Math.floor(Date.now() / 1000) + 900, `r-${calls + 1}`) }];
    });

    await tokenManager.refresh();
    await tokenManager.refresh();

    expect(calls).toBe(2);
  });
});

// ─────────────────────────────────────────────────────────────
describe('tokenManager.refresh — failure paths', () => {
  it('no keychain token → INVALID_SESSION, onSessionDeath, no HTTP call', async () => {
    let calls = 0;
    mock.onPost('/api/auth/refresh').reply(() => {
      calls++;
      return [200, { data: {} }];
    });

    await expect(tokenManager.refresh()).rejects.toMatchObject({
      name: 'ApiError',
      code: 'INVALID_SESSION',
    });

    expect(calls).toBe(0);
    expect(onSessionDeath).toHaveBeenCalledWith('INVALID_SESSION');
  });

  it.each([
    ['SESSION_EXPIRED'],
    ['REUSE_DETECTED'],
    ['INVALID_SESSION'],
    ['INVALID_TOKEN'],
  ])('fatal %s → wipes Keychain, notifies, rethrows', async (code) => {
    keychainMock.__store[SERVICE] = 'r-bad';
    mock.onPost('/api/auth/refresh').reply(401, { error: 'dead', code });

    await expect(tokenManager.refresh()).rejects.toMatchObject({ code });

    expect(onSessionDeath).toHaveBeenCalledWith(code);
    expect(keychainMock.__store[SERVICE]).toBeUndefined();
    expect(tokenManager.getAccessToken()).toBeNull();
  });

  it('network error → NETWORK_ERROR, Keychain untouched, no onSessionDeath', async () => {
    keychainMock.__store[SERVICE] = 'r-ok';
    mock.onPost('/api/auth/refresh').networkError();

    await expect(tokenManager.refresh()).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });

    expect(onSessionDeath).not.toHaveBeenCalled();
    expect(keychainMock.__store[SERVICE]).toBe('r-ok');
  });

  it('5xx on refresh → INTERNAL_ERROR, Keychain untouched, no onSessionDeath', async () => {
    keychainMock.__store[SERVICE] = 'r-ok';
    mock.onPost('/api/auth/refresh').reply(500, {
      error: 'boom',
      code: 'INTERNAL_ERROR',
    });

    // POST is non-idempotent → no retry. The 500 response arrives with its
    // body intact, so the client correctly surfaces INTERNAL_ERROR (not the
    // old NETWORK_ERROR that retry-exhaustion produced). Either way the
    // session must survive — 5xx is transient, not fatal.
    await expect(tokenManager.refresh()).rejects.toMatchObject({
      name: 'ApiError',
      code: 'INTERNAL_ERROR',
      status: 500,
    });

    expect(onSessionDeath).not.toHaveBeenCalled();
    expect(keychainMock.__store[SERVICE]).toBe('r-ok');
  });

  it('discards an inflight refresh if clearTokens is called mid-flight', async () => {
    keychainMock.__store[SERVICE] = 'r-old';

    let resolveHttp!: (v: [number, unknown]) => void;
    const httpPromise = new Promise<[number, unknown]>((r) => {
      resolveHttp = r;
    });
    let httpStarted!: () => void;
    const started = new Promise<void>((r) => {
      httpStarted = r;
    });

    mock.onPost('/api/auth/refresh').reply(() => {
      httpStarted();
      return httpPromise;
    });

    const p = tokenManager.refresh();
    await started;

    await tokenManager.clearTokens();
    resolveHttp([
      200,
      { data: session(Math.floor(Date.now() / 1000) + 900, 'r-new') },
    ]);

    await expect(p).rejects.toMatchObject({ code: 'INVALID_SESSION' });
    expect(keychainMock.__store[SERVICE]).toBeUndefined();
    expect(tokenManager.getAccessToken()).toBeNull();
  });
});

// ─────────────────────────────────────────────────────────────
describe('tokenManager.bootstrap', () => {
  it('returns null when no keychain token exists, no onSessionDeath', async () => {
    const out = await tokenManager.bootstrap();
    expect(out).toBeNull();
    expect(onSessionDeath).not.toHaveBeenCalled();
  });

  it('returns fresh session when keychain holds a valid token', async () => {
    keychainMock.__store[SERVICE] = 'r-old';
    mock.onPost('/api/auth/refresh').reply(200, {
      data: session(Math.floor(Date.now() / 1000) + 900, 'r-new'),
    });

    const out = await tokenManager.bootstrap();
    expect(out?.refreshToken).toBe('r-new');
  });

  it('returns null and notifies on fatal refresh error', async () => {
    keychainMock.__store[SERVICE] = 'r-bad';
    mock.onPost('/api/auth/refresh').reply(401, {
      error: 'dead',
      code: 'SESSION_EXPIRED',
    });

    const out = await tokenManager.bootstrap();
    expect(out).toBeNull();
    expect(onSessionDeath).toHaveBeenCalledWith('SESSION_EXPIRED');
  });
});
