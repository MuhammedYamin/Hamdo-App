// __tests__/api/auth.test.ts

jest.mock('react-native-config', () => ({
  BASE_URL: 'http://test.local',
  TURNSTILE_SITE_KEY: 'test-site-key',
}));

import MockAdapter from 'axios-mock-adapter';
import { client, setAuthHooks } from '../../src/api/client';
import { ApiError } from '../../src/types/api.types';
import {
  register,
  login,
  refresh,
  logout,
  forgotPassword,
  resetPassword,
  verifyEmail,
  resendVerification,
  logoutAll,
  getMe,
  updateMe,
} from '../../src/api/auth';
import type { User } from '../../src/types/auth.types';

// ─────────────────────────────────────────────────────────────
// Fixtures
// ─────────────────────────────────────────────────────────────
const mockUser: User = {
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

const session = {
  user: mockUser,
  accessToken: 'at-1',
  refreshToken: 'rt-1',
};

// ─────────────────────────────────────────────────────────────
// Setup
// ─────────────────────────────────────────────────────────────
let mock: MockAdapter;
const onSessionDeath = jest.fn();
const refreshSpy = jest.fn();

beforeEach(() => {
  mock = new MockAdapter(client);

  // No backoff delay in tests.
  const retryDefaults = (client.defaults as any)['axios-retry'] ?? {};
  (client.defaults as any)['axios-retry'] = {
    ...retryDefaults,
    retryDelay: () => 0,
  };

  onSessionDeath.mockReset();
  refreshSpy.mockReset();

  // Fresh hooks per test. Individual tests override getAccessToken.
  setAuthHooks({
    getAccessToken: () => null,
    refresh: refreshSpy,
    onSessionDeath,
  });
});

afterEach(() => {
  mock.restore();
  jest.clearAllMocks();
});

// ─────────────────────────────────────────────────────────────
// register — public
// ─────────────────────────────────────────────────────────────
describe('register', () => {
  it('POSTs the exact body and returns the unwrapped AuthSession', async () => {
    let seenBody: unknown;
    let seenUrl = '';
    let seenMethod = '';

    mock.onPost('/api/auth/register').reply((cfg) => {
      seenUrl = cfg.url ?? '';
      seenMethod = cfg.method ?? '';
      seenBody = JSON.parse(cfg.data);
      return [201, { data: session }];
    });

    const out = await register({
      email: 'user@example.com',
      password: 'correct-horse-battery',
      name: 'Yamin',
      phone: '+919876543210',
      gender: 'male',
      dob: '15-06-1995',
      turnstileToken: 'turnstile-tok',
    });

    expect(seenUrl).toBe('/api/auth/register');
    expect(seenMethod).toBe('post');
    expect(seenBody).toEqual({
      email: 'user@example.com',
      password: 'correct-horse-battery',
      name: 'Yamin',
      phone: '+919876543210',
      gender: 'male',
      dob: '15-06-1995',
      turnstileToken: 'turnstile-tok',
    });
    expect(out).toEqual(session);
  });

  it('does NOT attach a bearer token even if one is in memory', async () => {
    setAuthHooks({ getAccessToken: () => 'stale-access-token' });

    let seenAuth: unknown = 'unset';
    mock.onPost('/api/auth/register').reply((cfg) => {
      seenAuth = cfg.headers?.Authorization;
      return [201, { data: session }];
    });

    await register({
      email: 'a@b.com',
      password: 'x'.repeat(12),
      name: 'N',
      phone: '+919000000000',
      turnstileToken: 't',
    });

    expect(seenAuth).toBeUndefined();
  });

  it('propagates EMAIL_TAKEN (409) as ApiError', async () => {
    mock.onPost('/api/auth/register').reply(409, {
      error: 'Email already registered',
      code: 'EMAIL_TAKEN',
    });

    await expect(
      register({
        email: 'a@b.com',
        password: 'x'.repeat(12),
        name: 'N',
        phone: '+919000000000',
        turnstileToken: 't',
      }),
    ).rejects.toMatchObject({ code: 'EMAIL_TAKEN', status: 409 });
  });

  it('preserves VALIDATION_ERROR issues array', async () => {
    const issues = [
      { path: 'password', message: 'Too short' },
      { path: 'phone', message: 'Invalid format' },
    ];

    mock.onPost('/api/auth/register').reply(400, {
      error: 'Validation failed',
      code: 'VALIDATION_ERROR',
      issues,
    });

    try {
      await register({
        email: 'a@b.com',
        password: 'x',
        name: 'N',
        phone: '0',
        turnstileToken: 't',
      });
      throw new Error('should have thrown');
    } catch (e) {
      expect(e).toBeInstanceOf(ApiError);
      const err = e as ApiError;
      expect(err.code).toBe('VALIDATION_ERROR');
      expect(err.issues).toEqual(issues);
    }
  });
});

// ─────────────────────────────────────────────────────────────
// login — public
// ─────────────────────────────────────────────────────────────
describe('login', () => {
  it('POSTs body and returns AuthSession', async () => {
    let seenBody: unknown;
    mock.onPost('/api/auth/login').reply((cfg) => {
      seenBody = JSON.parse(cfg.data);
      return [200, { data: session }];
    });

    const out = await login({
      email: 'user@example.com',
      password: 'pw',
      turnstileToken: 't',
    });

    expect(seenBody).toEqual({
      email: 'user@example.com',
      password: 'pw',
      turnstileToken: 't',
    });
    expect(out).toEqual(session);
  });

  it('sends NO bearer even if a token is in memory', async () => {
    setAuthHooks({ getAccessToken: () => 'stale' });

    let seenAuth: unknown = 'unset';
    mock.onPost('/api/auth/login').reply((cfg) => {
      seenAuth = cfg.headers?.Authorization;
      return [200, { data: session }];
    });

    await login({ email: 'a@b.com', password: 'x', turnstileToken: 't' });
    expect(seenAuth).toBeUndefined();
  });

  it('propagates INVALID_CREDENTIALS (401)', async () => {
    mock.onPost('/api/auth/login').reply(401, {
      error: 'Invalid credentials',
      code: 'INVALID_CREDENTIALS',
    });

    await expect(
      login({ email: 'a@b.com', password: 'bad', turnstileToken: 't' }),
    ).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS', status: 401 });

    // Critically: this must NOT trigger the session-death callback.
    expect(onSessionDeath).not.toHaveBeenCalled();
    expect(refreshSpy).not.toHaveBeenCalled();
  });

  it('propagates ACCOUNT_LOCKED (423)', async () => {
    mock.onPost('/api/auth/login').reply(423, {
      error: 'Account locked',
      code: 'ACCOUNT_LOCKED',
    });

    await expect(
      login({ email: 'a@b.com', password: 'x', turnstileToken: 't' }),
    ).rejects.toMatchObject({ code: 'ACCOUNT_LOCKED', status: 423 });
  });

  it('propagates RATE_LIMITED (429)', async () => {
    mock.onPost('/api/auth/login').reply(429, {
      error: 'Too many attempts',
      code: 'RATE_LIMITED',
    });

    await expect(
      login({ email: 'a@b.com', password: 'x', turnstileToken: 't' }),
    ).rejects.toMatchObject({ code: 'RATE_LIMITED', status: 429 });
  });
});

// ─────────────────────────────────────────────────────────────
// refresh — public, must never recurse
// ─────────────────────────────────────────────────────────────
describe('refresh', () => {
  it('POSTs refreshToken and returns rotated session', async () => {
    let seenBody: unknown;
    mock.onPost('/api/auth/refresh').reply((cfg) => {
      seenBody = JSON.parse(cfg.data);
      return [200, { data: session }];
    });

    const out = await refresh({ refreshToken: 'rt-old' });

    expect(seenBody).toEqual({ refreshToken: 'rt-old' });
    expect(out).toEqual(session);
  });

  it('does NOT attach bearer even when access token is present', async () => {
    setAuthHooks({ getAccessToken: () => 'stale-access' });

    let seenAuth: unknown = 'unset';
    mock.onPost('/api/auth/refresh').reply((cfg) => {
      seenAuth = cfg.headers?.Authorization;
      return [200, { data: session }];
    });

    await refresh({ refreshToken: 'rt' });
    expect(seenAuth).toBeUndefined();
  });

  it('does NOT invoke onSessionDeath on 401 (bubbles up to tokenManager)', async () => {
    mock.onPost('/api/auth/refresh').reply(401, {
      error: 'session dead',
      code: 'SESSION_EXPIRED',
    });

    await expect(refresh({ refreshToken: 'rt' })).rejects.toMatchObject({
      code: 'SESSION_EXPIRED',
      status: 401,
    });

    // tokenManager decides whether to notify onSessionDeath — not the api layer.
    expect(onSessionDeath).not.toHaveBeenCalled();
  });

  it('does NOT attempt silent refresh on 401 TOKEN_EXPIRED', async () => {
    // refresh itself hitting TOKEN_EXPIRED would be absurd — but if it ever
    // happened, we must not recurse into tokenManager.refresh().
    mock.onPost('/api/auth/refresh').reply(401, {
      error: 'expired',
      code: 'TOKEN_EXPIRED',
    });

    await expect(refresh({ refreshToken: 'rt' })).rejects.toMatchObject({
      code: 'TOKEN_EXPIRED',
    });

    expect(refreshSpy).not.toHaveBeenCalled();
  });
});

// ─────────────────────────────────────────────────────────────
// logout — public (by refresh token)
// ─────────────────────────────────────────────────────────────
describe('logout', () => {
  it('POSTs refreshToken and returns success', async () => {
    let seenBody: unknown;
    mock.onPost('/api/auth/logout').reply((cfg) => {
      seenBody = JSON.parse(cfg.data);
      return [200, { data: { success: true } }];
    });

    const out = await logout({ refreshToken: 'rt-1' });
    expect(seenBody).toEqual({ refreshToken: 'rt-1' });
    expect(out).toEqual({ success: true });
  });

  it('does NOT attach bearer', async () => {
    setAuthHooks({ getAccessToken: () => 'stale' });

    let seenAuth: unknown = 'unset';
    mock.onPost('/api/auth/logout').reply((cfg) => {
      seenAuth = cfg.headers?.Authorization;
      return [200, { data: { success: true } }];
    });

    await logout({ refreshToken: 'rt' });
    expect(seenAuth).toBeUndefined();
  });

  it('is idempotent — 200 with success even if already revoked', async () => {
    mock.onPost('/api/auth/logout').reply(200, { data: { success: true } });
    await expect(logout({ refreshToken: 'already-gone' })).resolves.toEqual({
      success: true,
    });
  });
});

// ─────────────────────────────────────────────────────────────
// verify-email — authenticated
// ─────────────────────────────────────────────────────────────
describe('verifyEmail', () => {
  it('POSTs otp and returns fresh user + accessToken', async () => {
    const freshUser: User = { ...mockUser, emailVerified: true };

    let seenBody: unknown;
    mock.onPost('/api/auth/verify-email').reply((cfg) => {
      seenBody = JSON.parse(cfg.data);
      return [200, { data: { user: freshUser, accessToken: 'at-fresh' } }];
    });

    const out = await verifyEmail({ otp: '483291' });

    expect(seenBody).toEqual({ otp: '483291' });
    expect(out.user.emailVerified).toBe(true);
    expect(out.accessToken).toBe('at-fresh');
  });

  it('attaches bearer', async () => {
    setAuthHooks({ getAccessToken: () => 'at-current' });

    let seenAuth: unknown;
    mock.onPost('/api/auth/verify-email').reply((cfg) => {
      seenAuth = cfg.headers?.Authorization;
      return [200, { data: { user: mockUser, accessToken: 'at' } }];
    });

    await verifyEmail({ otp: '000000' });
    expect(seenAuth).toBe('Bearer at-current');
  });

  it('propagates INVALID_OTP', async () => {
    mock.onPost('/api/auth/verify-email').reply(400, {
      error: 'Bad code',
      code: 'INVALID_OTP',
    });

    await expect(verifyEmail({ otp: '000000' })).rejects.toMatchObject({
      code: 'INVALID_OTP',
    });
  });

  it('propagates OTP_EXPIRED', async () => {
    mock.onPost('/api/auth/verify-email').reply(400, {
      error: 'Code expired',
      code: 'OTP_EXPIRED',
    });

    await expect(verifyEmail({ otp: '000000' })).rejects.toMatchObject({
      code: 'OTP_EXPIRED',
    });
  });
});

// ─────────────────────────────────────────────────────────────
// resend-verification — authenticated, no body
// ─────────────────────────────────────────────────────────────
describe('resendVerification', () => {
  it('POSTs with no body and returns success', async () => {
    let seenBody: unknown = 'unset';
    mock.onPost('/api/auth/resend-verification').reply((cfg) => {
      seenBody = cfg.data;
      return [200, { data: { success: true } }];
    });

    const out = await resendVerification();
    expect(seenBody).toBeUndefined();
    expect(out).toEqual({ success: true });
  });

  it('attaches bearer', async () => {
    setAuthHooks({ getAccessToken: () => 'at-1' });

    let seenAuth: unknown;
    mock.onPost('/api/auth/resend-verification').reply((cfg) => {
      seenAuth = cfg.headers?.Authorization;
      return [200, { data: { success: true } }];
    });

    await resendVerification();
    expect(seenAuth).toBe('Bearer at-1');
  });

  it('propagates ALREADY_VERIFIED (409)', async () => {
    mock.onPost('/api/auth/resend-verification').reply(409, {
      error: 'Already verified',
      code: 'ALREADY_VERIFIED',
    });

    await expect(resendVerification()).rejects.toMatchObject({
      code: 'ALREADY_VERIFIED',
      status: 409,
    });
  });

  it('propagates RATE_LIMITED (429)', async () => {
    mock.onPost('/api/auth/resend-verification').reply(429, {
      error: 'Too many',
      code: 'RATE_LIMITED',
    });

    await expect(resendVerification()).rejects.toMatchObject({
      code: 'RATE_LIMITED',
      status: 429,
    });
  });
});

// ─────────────────────────────────────────────────────────────
// logout-all — authenticated
// ─────────────────────────────────────────────────────────────
describe('logoutAll', () => {
  it('POSTs with no body, returns revoked count', async () => {
    let seenBody: unknown = 'unset';
    mock.onPost('/api/auth/logout-all').reply((cfg) => {
      seenBody = cfg.data;
      return [200, { data: { revoked: 3 } }];
    });

    const out = await logoutAll();
    expect(seenBody).toBeUndefined();
    expect(out).toEqual({ revoked: 3 });
  });

  it('attaches bearer', async () => {
    setAuthHooks({ getAccessToken: () => 'at-1' });

    let seenAuth: unknown;
    mock.onPost('/api/auth/logout-all').reply((cfg) => {
      seenAuth = cfg.headers?.Authorization;
      return [200, { data: { revoked: 0 } }];
    });

    await logoutAll();
    expect(seenAuth).toBe('Bearer at-1');
  });
});

// ─────────────────────────────────────────────────────────────
// getMe — authenticated
// ─────────────────────────────────────────────────────────────
describe('getMe', () => {
  it('GETs /api/auth/me and returns User', async () => {
    mock.onGet('/api/auth/me').reply(200, { data: mockUser });

    const out = await getMe();
    expect(out).toEqual(mockUser);
    expect(out.id).toBe('u1');
    expect(out.role).toBe('USER');
  });

  it('attaches bearer', async () => {
    setAuthHooks({ getAccessToken: () => 'at-1' });

    let seenAuth: unknown;
    mock.onGet('/api/auth/me').reply((cfg) => {
      seenAuth = cfg.headers?.Authorization;
      return [200, { data: mockUser }];
    });

    await getMe();
    expect(seenAuth).toBe('Bearer at-1');
  });
});

// ─────────────────────────────────────────────────────────────
// updateMe — authenticated
// ─────────────────────────────────────────────────────────────
describe('updateMe', () => {
  it('PATCHes and returns the updated user', async () => {
    const updated = { ...mockUser, name: 'Updated' };

    let seenBody: unknown;
    mock.onPatch('/api/auth/me').reply((cfg) => {
      seenBody = JSON.parse(cfg.data);
      return [200, { data: updated }];
    });

    const out = await updateMe({ name: 'Updated' });
    expect(seenBody).toEqual({ name: 'Updated' });
    expect(out.name).toBe('Updated');
  });

  it('accepts explicit nulls (clear phone)', async () => {
    let seenBody: unknown;
    mock.onPatch('/api/auth/me').reply((cfg) => {
      seenBody = JSON.parse(cfg.data);
      return [200, { data: { ...mockUser, phone: null } }];
    });

    const out = await updateMe({ phone: null });
    expect(seenBody).toEqual({ phone: null });
    expect(out.phone).toBeNull();
  });

  it('attaches bearer', async () => {
    setAuthHooks({ getAccessToken: () => 'at-1' });

    let seenAuth: unknown;
    mock.onPatch('/api/auth/me').reply((cfg) => {
      seenAuth = cfg.headers?.Authorization;
      return [200, { data: mockUser }];
    });

    await updateMe({ name: 'X' });
    expect(seenAuth).toBe('Bearer at-1');
  });
});

// ─────────────────────────────────────────────────────────────
// forgot-password — public
// ─────────────────────────────────────────────────────────────
describe('forgotPassword', () => {
  it('POSTs email + turnstileToken, always resolves success', async () => {
    let seenBody: unknown;
    mock.onPost('/api/auth/forgot-password').reply((cfg) => {
      seenBody = JSON.parse(cfg.data);
      return [200, { data: { success: true } }];
    });

    const out = await forgotPassword({
      email: 'a@b.com',
      turnstileToken: 't',
    });

    expect(seenBody).toEqual({ email: 'a@b.com', turnstileToken: 't' });
    expect(out).toEqual({ success: true });
  });

  it('sends no bearer', async () => {
    setAuthHooks({ getAccessToken: () => 'stale' });

    let seenAuth: unknown = 'unset';
    mock.onPost('/api/auth/forgot-password').reply((cfg) => {
      seenAuth = cfg.headers?.Authorization;
      return [200, { data: { success: true } }];
    });

    await forgotPassword({ email: 'a@b.com', turnstileToken: 't' });
    expect(seenAuth).toBeUndefined();
  });
});

// ─────────────────────────────────────────────────────────────
// reset-password — public
// ─────────────────────────────────────────────────────────────
describe('resetPassword', () => {
  it('POSTs token + newPassword, returns success', async () => {
    let seenBody: unknown;
    mock.onPost('/api/auth/reset-password').reply((cfg) => {
      seenBody = JSON.parse(cfg.data);
      return [200, { data: { success: true } }];
    });

    const out = await resetPassword({
      token: 'a'.repeat(64),
      newPassword: 'new-pw',
    });

    expect(seenBody).toEqual({ token: 'a'.repeat(64), newPassword: 'new-pw' });
    expect(out).toEqual({ success: true });
  });

  it('propagates INVALID_RESET_TOKEN', async () => {
    mock.onPost('/api/auth/reset-password').reply(400, {
      error: 'Bad token',
      code: 'INVALID_RESET_TOKEN',
    });

    await expect(
      resetPassword({ token: 'x', newPassword: 'y' }),
    ).rejects.toMatchObject({ code: 'INVALID_RESET_TOKEN' });
  });

  it('propagates RESET_TOKEN_EXPIRED', async () => {
    mock.onPost('/api/auth/reset-password').reply(400, {
      error: 'Expired',
      code: 'RESET_TOKEN_EXPIRED',
    });

    await expect(
      resetPassword({ token: 'x', newPassword: 'y' }),
    ).rejects.toMatchObject({ code: 'RESET_TOKEN_EXPIRED' });
  });
});
