import { client } from '../../api/client';
import { secureStorage } from './secureStorage';
import { ApiError, ApiErrorCode } from '../../types/api.types';
import type { AuthSession, RefreshResponse } from '../../types/auth.types';

// ─────────────────────────────────────────────────────────────
// In-memory access-token state (never persisted)
// ─────────────────────────────────────────────────────────────
let accessToken: string | null = null;
let accessTokenExpiresAt = 0; // ms since epoch

// ─────────────────────────────────────────────────────────────
// Session generation — invalidates in-flight refreshes on
// setSession / clearTokens so a stale refresh can't resurrect
// a session the user just logged out of.
// ─────────────────────────────────────────────────────────────
let generation = 0;

// ─────────────────────────────────────────────────────────────
// Refresh at ~13 min of access-token age → 2 min before 15-min exp.
// ─────────────────────────────────────────────────────────────
const PROACTIVE_REFRESH_WINDOW_MS = 2 * 60 * 1000;
const DEFAULT_ACCESS_TTL_MS = 15 * 60 * 1000;

// ─────────────────────────────────────────────────────────────
// Session-death callback — registered at app boot by AuthContext.
// ─────────────────────────────────────────────────────────────
let onSessionDeath: (code: ApiErrorCode) => void = () => {};

export const configureTokenManager = (opts: {
  onSessionDeath?: (code: ApiErrorCode) => void;
}): void => {
  if (opts.onSessionDeath) onSessionDeath = opts.onSessionDeath;
};

// ─────────────────────────────────────────────────────────────
// Pure-JS base64url decoder — no atob/Buffer, works in RN + Jest.
// We only read `exp`; the server does the actual verification.
// ─────────────────────────────────────────────────────────────
const B64_CHARS =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
/* eslint-disable no-bitwise */
const base64UrlDecode = (input: string): string => {
  let s = input.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';

  let output = '';
  let buffer = 0;
  let bits = 0;

  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '=') break;
    const idx = B64_CHARS.indexOf(c);
    if (idx < 0) throw new Error('Invalid base64url input');
    buffer = (buffer << 6) | idx;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      output += String.fromCharCode((buffer >> bits) & 0xff);
    }
  }
  return output;
};

const decodeJwtExp = (token: string): number | null => {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payload = JSON.parse(base64UrlDecode(parts[1])) as { exp?: unknown };
    return typeof payload.exp === 'number' ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
};

// ─────────────────────────────────────────────────────────────
// Internals
// ─────────────────────────────────────────────────────────────
const setAccessTokenInMemory = (token: string): void => {
  accessToken = token;
  accessTokenExpiresAt = decodeJwtExp(token) ?? Date.now() + DEFAULT_ACCESS_TTL_MS;
};

const clearInMemory = (): void => {
  accessToken = null;
  accessTokenExpiresAt = 0;
};

let inflightRefresh: Promise<AuthSession> | null = null;

const doRefresh = async (): Promise<AuthSession> => {
  const gen = generation;

  const refreshToken = await secureStorage.getRefreshToken();
  if (!refreshToken) {
    onSessionDeath('INVALID_SESSION');
    throw new ApiError({
      code: 'INVALID_SESSION',
      message: 'No stored session.',
      status: 401,
    });
  }

  try {
    const res = await client.post<RefreshResponse>(
      '/api/auth/refresh',
      { refreshToken },
      { _skipAuth: true },
    );

    // User logged out / logged in while we were refreshing — discard.
    if (gen !== generation) {
      throw new ApiError({
        code: 'INVALID_SESSION',
        message: 'Session changed during refresh.',
        status: 401,
      });
    }

    const session = res.data; // { user, accessToken, refreshToken }

    // Persist rotated refresh token, replace access in memory.
    await secureStorage.saveRefreshToken(session.refreshToken);
    setAccessTokenInMemory(session.accessToken);

    return session;
  } catch (err) {
    if (err instanceof ApiError && err.isSessionFatal()) {
      // Wipe BEFORE notifying — the handler must see a clean slate.
      await tokenManager.clearTokens();
      onSessionDeath(err.code);
    }
    // Network errors / 5xx / unknown: do NOT wipe. Let the user retry.
    throw err;
  }
};

// ─────────────────────────────────────────────────────────────
// Public API
// ─────────────────────────────────────────────────────────────
export const tokenManager = {
  /** Read the in-memory access token. */
  getAccessToken(): string | null {
    return accessToken;
  },

  /** True when the access token is expired or inside the proactive window. */
  isAccessExpiring(): boolean {
    if (!accessToken) return true;
    return Date.now() >= accessTokenExpiresAt - PROACTIVE_REFRESH_WINDOW_MS;
  },

  /**
   * Establish a session: access in memory, refresh in Keychain.
   * Use after register / login / verify-email.
   */
  async setSession(session: {
    accessToken: string;
    refreshToken: string;
  }): Promise<void> {
    generation++;
    setAccessTokenInMemory(session.accessToken);
    await secureStorage.saveRefreshToken(session.refreshToken);
  },

  /**
   * Replace the in-memory access token without rotating the refresh token.
   * Used by verify-email, which mints a fresh access token (with updated
   * JWT claims) but keeps the same session.
   */
  setAccessToken(token: string): void {
    setAccessTokenInMemory(token);
  },

  /** Wipe memory + Keychain. Idempotent. */
  async clearTokens(): Promise<void> {
    generation++;
    clearInMemory();
    await secureStorage.clearRefreshToken();
  },

  /**
   * Single-flight refresh. Concurrent callers share one HTTP request.
   * On fatal errors: wipes Keychain, notifies via onSessionDeath, rethrows.
   */
  async refresh(): Promise<AuthSession> {
    if (inflightRefresh) return inflightRefresh;

    const p = doRefresh();
    inflightRefresh = p;
    try {
      return await p;
    } finally {
      if (inflightRefresh === p) inflightRefresh = null;
    }
  },

  /**
   * Boot-time entry point.
   * Returns a fresh session if Keychain holds a valid refresh token,
   * or null if there's no session / the session is dead.
   */
  async bootstrap(): Promise<AuthSession | null> {
    const stored = await secureStorage.getRefreshToken();
    if (!stored) return null;
    try {
      return await tokenManager.refresh();
    } catch {
      return null;
    }
  },
} as const;
