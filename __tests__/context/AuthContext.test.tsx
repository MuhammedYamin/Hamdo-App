// __tests__/context/AuthContext.test.tsx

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
        return { service: opts.service, storage: 'test' };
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

import React from 'react';
import { renderHook, act, waitFor } from '@testing-library/react-native';
import MockAdapter from 'axios-mock-adapter';
import * as Keychain from 'react-native-keychain';
import { client } from '../../src/api/client';
import { tokenManager } from '../../src/services/auth/tokenManager';
import { AuthProvider } from '../../src/context/AuthContext';
import { useAuth } from '../../src/hooks/useAuth';
import type { User } from '../../src/types/auth.types';

const SERVICE = 'com.hamdoo.auth.refresh';


const keychainMock = Keychain as unknown as {
  __store: Record<string, string>;
};

// ─── JWT helper (matches tokenManager tests) ─────────────────
const B64_CHARS =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
/* eslint-disable no-bitwise */
const base64UrlEncode = (input: string): string => {
  let out = '';
  let buf = 0;
  let bits = 0;
  for (let i = 0; i < input.length; i++) {
    buf = (buf << 8) | input.charCodeAt(i);
    bits += 8;
    while (bits >= 6) {
      bits -= 6;
      out += B64_CHARS[(buf >> bits) & 0x3f];
    }
  }
  if (bits > 0) out += B64_CHARS[(buf << (6 - bits)) & 0x3f];
  return out.replace(/\+/g, '-').replace(/\//g, '_').replace(/[=]+$/, '');
};
/* eslint-enable no-bitwise */
const makeJwt = (expSeconds: number, nonce = 'n0'): string => {
  const h = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const p = base64UrlEncode(
    JSON.stringify({ sub: 'u', exp: expSeconds, jti: nonce }),
  );
  return `${h}.${p}.sig`;
};

// ─── Fixtures ─────────────────────────────────────────────────
const unverifiedUser: User = {
  id: 'u1',
  email: 'user@example.com',
  name: 'Yamin',
  avatarUrl: null,
  provider: 'email',
  emailVerified: false,
  bio: null,             // ← add
  isPremium: false,      // ← add
  role: 'USER',
  scholarStatus: 'NONE',
  gender: 'male',
  dob: '15-06-1995',
  phone: '+919876543210',
  createdAt: '2026-09-23T10:00:00.000Z',
  updatedAt: '2026-09-23T10:05:00.000Z',
};

const session = (user: User, accessOffset = 900, refreshToken = 'rt-1') => ({
  user,
  accessToken: makeJwt(Math.floor(Date.now() / 1000) + accessOffset),
  refreshToken,
});

// ─── Setup ────────────────────────────────────────────────────
let mock: MockAdapter;

beforeEach(async () => {
  mock = new MockAdapter(client);
  for (const k of Object.keys(keychainMock.__store)) delete keychainMock.__store[k];

  await tokenManager.clearTokens();

  const retryDefaults = (client.defaults as any)['axios-retry'] ?? {};
  (client.defaults as any)['axios-retry'] = {
    ...retryDefaults,
    retryDelay: () => 0,
  };
    jest.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
    (console.warn as jest.Mock).mockRestore();
  mock.restore();
  jest.clearAllMocks();
});

// NOTE: renderHook is async in @testing-library/react-native v13+ (React 19).
// Every call site must `await` it.
const renderAuth = () =>
  renderHook(() => useAuth(), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <AuthProvider>{children}</AuthProvider>
    ),
  });

// ─────────────────────────────────────────────────────────────
describe('bootstrap', () => {
  it('no Keychain token → unauthenticated, no refresh call', async () => {
    let calls = 0;
    mock.onPost('/api/auth/refresh').reply(() => {
      calls++;
      return [200, { data: {} }];
    });

    const { result } = await renderAuth();

    await waitFor(() => {
      expect(result.current.status).toBe('unauthenticated');
    });

    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(calls).toBe(0);
  });

  it('valid Keychain token → refresh → authenticated', async () => {
    keychainMock.__store[SERVICE] = 'rt-boot';

    mock.onPost('/api/auth/refresh').reply(200, {
      data: session(unverifiedUser, 900, 'rt-rotated'),
    });

    const { result } = await renderAuth();

    await waitFor(() => {
      expect(result.current.status).toBe('authenticated');
    });

    expect(result.current.user?.id).toBe('u1');
    expect(result.current.isAuthenticated).toBe(true);
    expect(keychainMock.__store[SERVICE]).toBe('rt-rotated');
  });

  it('fatal refresh failure → unauthenticated + Keychain wiped', async () => {
    keychainMock.__store[SERVICE] = 'rt-bad';

    mock.onPost('/api/auth/refresh').reply(401, {
      error: 'expired',
      code: 'SESSION_EXPIRED',
    });

    const { result } = await renderAuth();

    await waitFor(() => {
      expect(result.current.status).toBe('unauthenticated');
    });

    expect(keychainMock.__store[SERVICE]).toBeUndefined();
    expect(result.current.user).toBeNull();
  });
});

// ─────────────────────────────────────────────────────────────
describe('signUp', () => {
  it('sets session + user on success', async () => {
    mock.onPost('/api/auth/register').reply(201, {
      data: session(unverifiedUser),
    });

    const { result } = await renderAuth();
    await waitFor(() => expect(result.current.status).toBe('unauthenticated'));

    await act(async () => {
      await result.current.signUp({
        email: 'user@example.com',
        password: 'pw12345678',
        name: 'Yamin',
        phone: '+919876543210',
        turnstileToken: 'ts',
      });
    });

    expect(result.current.status).toBe('authenticated');
    expect(result.current.user?.email).toBe('user@example.com');
    expect(result.current.isEmailVerified).toBe(false);
    expect(result.current.isScholar).toBe(false);
    expect(keychainMock.__store[SERVICE]).toBe('rt-1');
  });

  it('propagates EMAIL_TAKEN, leaves state unauthenticated', async () => {
    mock.onPost('/api/auth/register').reply(409, {
      error: 'Taken',
      code: 'EMAIL_TAKEN',
    });

    const { result } = await renderAuth();
    await waitFor(() => expect(result.current.status).toBe('unauthenticated'));

    await act(async () => {
      await expect(
        result.current.signUp({
          email: 'user@example.com',
          password: 'pw',
          name: 'N',
          phone: '+9',
          turnstileToken: 'ts',
        }),
      ).rejects.toMatchObject({ code: 'EMAIL_TAKEN' });
    });

    expect(result.current.status).toBe('unauthenticated');
    expect(keychainMock.__store[SERVICE]).toBeUndefined();
  });
});

// ─────────────────────────────────────────────────────────────
describe('signIn', () => {
  it('sets session + user on success', async () => {
    mock.onPost('/api/auth/login').reply(200, { data: session(unverifiedUser) });

    const { result } = await renderAuth();
    await waitFor(() => expect(result.current.status).toBe('unauthenticated'));

    await act(async () => {
      await result.current.signIn({
        email: 'user@example.com',
        password: 'pw',
        turnstileToken: 'ts',
      });
    });

    expect(result.current.status).toBe('authenticated');
    expect(result.current.user?.id).toBe('u1');
  });

  it('propagates INVALID_CREDENTIALS, leaves state unauthenticated', async () => {
    mock.onPost('/api/auth/login').reply(401, {
      error: 'bad',
      code: 'INVALID_CREDENTIALS',
    });

    const { result } = await renderAuth();
    await waitFor(() => expect(result.current.status).toBe('unauthenticated'));

    await act(async () => {
      await expect(
        result.current.signIn({
          email: 'user@example.com',
          password: 'bad',
          turnstileToken: 'ts',
        }),
      ).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
    });

    expect(result.current.status).toBe('unauthenticated');
  });
});

// ─────────────────────────────────────────────────────────────
describe('signOut', () => {
  const signInFirst = async () => {
    mock.onPost('/api/auth/login').reply(200, { data: session(unverifiedUser) });

    const rendered = await renderAuth();
    await waitFor(() => expect(rendered.result.current.status).toBe('unauthenticated'));

    await act(async () => {
      await rendered.result.current.signIn({
        email: 'user@example.com',
        password: 'pw',
        turnstileToken: 'ts',
      });
    });
    return rendered;
  };

  it('calls /logout with stored refresh token, wipes Keychain + state', async () => {
    const { result } = await signInFirst();

    let seenBody: unknown;
    mock.onPost('/api/auth/logout').reply((cfg) => {
      seenBody = JSON.parse(cfg.data);
      return [200, { data: { success: true } }];
    });

    await act(async () => {
      await result.current.signOut();
    });

    expect(seenBody).toEqual({ refreshToken: 'rt-1' });
    expect(result.current.status).toBe('unauthenticated');
    expect(result.current.user).toBeNull();
    expect(keychainMock.__store[SERVICE]).toBeUndefined();
  });

  it('wipes locally even if the server call fails (network)', async () => {
    const { result } = await signInFirst();

    mock.onPost('/api/auth/logout').networkError();

    await act(async () => {
      await result.current.signOut();
    });

    expect(result.current.status).toBe('unauthenticated');
    expect(keychainMock.__store[SERVICE]).toBeUndefined();
    expect(console.warn).toHaveBeenCalledWith(
          '[Auth] server logout failed:',
          expect.any(Error),
        );
  });

  it('wipes locally even if the server responds with an error', async () => {
    const { result } = await signInFirst();

    mock.onPost('/api/auth/logout').reply(500, {
      error: 'boom',
      code: 'INTERNAL_ERROR',
    });

    await act(async () => {
      await result.current.signOut();
    });

    expect(result.current.status).toBe('unauthenticated');
    expect(keychainMock.__store[SERVICE]).toBeUndefined();
  });

  it('is safe to call when already unauthenticated', async () => {
    const { result } = await renderAuth();
    await waitFor(() => expect(result.current.status).toBe('unauthenticated'));

    await act(async () => {
      await result.current.signOut();
    });

    expect(result.current.status).toBe('unauthenticated');
  });


});

// ─────────────────────────────────────────────────────────────
describe('verifyEmailOtp', () => {
  const signInFirst = async () => {
    mock.onPost('/api/auth/login').reply(200, { data: session(unverifiedUser) });
    const rendered = await renderAuth();
    await waitFor(() => expect(rendered.result.current.status).toBe('unauthenticated'));
    await act(async () => {
      await rendered.result.current.signIn({
        email: 'user@example.com',
        password: 'pw',
        turnstileToken: 'ts',
      });
    });
    return rendered;
  };

  it('updates user + replaces access token, keeps refresh token', async () => {
    const { result } = await signInFirst();
    const oldAccess = tokenManager.getAccessToken();

    const verifiedUser = { ...unverifiedUser, emailVerified: true };
    const freshAccess = makeJwt(Math.floor(Date.now() / 1000) + 900, 'verify-fresh');

    mock.onPost('/api/auth/verify-email').reply(200, {
      data: { user: verifiedUser, accessToken: freshAccess },
    });

    await act(async () => {
      await result.current.verifyEmailOtp('483291');
    });

    expect(result.current.user?.emailVerified).toBe(true);
    expect(result.current.isEmailVerified).toBe(true);
    expect(tokenManager.getAccessToken()).toBe(freshAccess);
    expect(tokenManager.getAccessToken()).not.toBe(oldAccess);
    // Refresh token unchanged in Keychain.
    expect(keychainMock.__store[SERVICE]).toBe('rt-1');
  });

  it('propagates INVALID_OTP, leaves state untouched', async () => {
    const { result } = await signInFirst();

    mock.onPost('/api/auth/verify-email').reply(400, {
      error: 'bad code',
      code: 'INVALID_OTP',
    });

    await act(async () => {
      await expect(result.current.verifyEmailOtp('000000')).rejects.toMatchObject({
        code: 'INVALID_OTP',
      });
    });

    expect(result.current.user?.emailVerified).toBe(false);
  });
});

// ─────────────────────────────────────────────────────────────
describe('updateProfile', () => {
  it('updates user from response', async () => {
    mock.onPost('/api/auth/login').reply(200, { data: session(unverifiedUser) });
    const { result } = await renderAuth();
    await waitFor(() => expect(result.current.status).toBe('unauthenticated'));
    await act(async () => {
      await result.current.signIn({
        email: 'user@example.com',
        password: 'pw',
        turnstileToken: 'ts',
      });
    });

    const updated = { ...unverifiedUser, name: 'Updated', phone: null };
    mock.onPatch('/api/auth/me').reply(200, { data: updated });

    await act(async () => {
      await result.current.updateProfile({ name: 'Updated', phone: null });
    });

    expect(result.current.user?.name).toBe('Updated');
    expect(result.current.user?.phone).toBeNull();
  });
});

// ─────────────────────────────────────────────────────────────
describe('logoutAllDevices', () => {
  it('wipes state + Keychain on success', async () => {
    mock.onPost('/api/auth/login').reply(200, { data: session(unverifiedUser) });
    const { result } = await renderAuth();
    await waitFor(() => expect(result.current.status).toBe('unauthenticated'));
    await act(async () => {
      await result.current.signIn({
        email: 'user@example.com',
        password: 'pw',
        turnstileToken: 'ts',
      });
    });

    mock.onPost('/api/auth/logout-all').reply(200, { data: { revoked: 3 } });

    await act(async () => {
      await result.current.logoutAllDevices();
    });

    expect(result.current.status).toBe('unauthenticated');
    expect(keychainMock.__store[SERVICE]).toBeUndefined();
  });

  it('wipes locally even if the server call fails', async () => {
    mock.onPost('/api/auth/login').reply(200, { data: session(unverifiedUser) });
    const { result } = await renderAuth();
    await waitFor(() => expect(result.current.status).toBe('unauthenticated'));
    await act(async () => {
      await result.current.signIn({
        email: 'user@example.com',
        password: 'pw',
        turnstileToken: 'ts',
      });
    });

    mock.onPost('/api/auth/logout-all').networkError();

    await act(async () => {
      await result.current.logoutAllDevices();
    });

    expect(result.current.status).toBe('unauthenticated');
    expect(keychainMock.__store[SERVICE]).toBeUndefined();
    expect(console.warn).toHaveBeenCalledWith(
          '[Auth] logout-all server call failed:',
          expect.any(Error),
        );
  });
});

// ─────────────────────────────────────────────────────────────
describe('refreshUser', () => {
  it('refreshes user object from /me', async () => {
    mock.onPost('/api/auth/login').reply(200, { data: session(unverifiedUser) });
    const { result } = await renderAuth();
    await waitFor(() => expect(result.current.status).toBe('unauthenticated'));
    await act(async () => {
      await result.current.signIn({
        email: 'user@example.com',
        password: 'pw',
        turnstileToken: 'ts',
      });
    });

    const fresh = { ...unverifiedUser, name: 'Fresh', emailVerified: true };
    mock.onGet('/api/auth/me').reply(200, { data: fresh });

    await act(async () => {
      await result.current.refreshUser();
    });

    expect(result.current.user?.name).toBe('Fresh');
    expect(result.current.isEmailVerified).toBe(true);
  });
});

// ─────────────────────────────────────────────────────────────
describe('session death mid-flight', () => {
  it('a REUSE_DETECTED 401 on any request resets to unauthenticated', async () => {
    mock.onPost('/api/auth/login').reply(200, { data: session(unverifiedUser) });
    const { result } = await renderAuth();
    await waitFor(() => expect(result.current.status).toBe('unauthenticated'));
    await act(async () => {
      await result.current.signIn({
        email: 'user@example.com',
        password: 'pw',
        turnstileToken: 'ts',
      });
    });

    expect(result.current.status).toBe('authenticated');

    mock.onGet('/api/auth/me').reply(401, {
      error: 'reuse detected',
      code: 'REUSE_DETECTED',
    });

    await act(async () => {
      await expect(result.current.refreshUser()).rejects.toMatchObject({
        code: 'REUSE_DETECTED',
      });
    });

    // onSessionDeath fires → context resets.
    await waitFor(() => {
      expect(result.current.status).toBe('unauthenticated');
    });
    expect(keychainMock.__store[SERVICE]).toBeUndefined();
  });
});

// ─────────────────────────────────────────────────────────────
describe('useAuth outside provider', () => {
  it('throws a clear error', () => {
    const originalError = console.error;
    console.error = () => {}; // silence React's warning noise
    try {
      // renderHook may be async here too — but the throw happens before it
      // resolves, so a sync `.toThrow` assertion still works on the promise
      // by awaiting it.
      return expect(renderHook(() => useAuth())).rejects.toThrow(
        'useAuth must be used within <AuthProvider>',
      );
    } finally {
      console.error = originalError;
    }
  });

});
