import axios, {
  AxiosError,
  AxiosInstance,
  InternalAxiosRequestConfig,
} from 'axios';
import axiosRetry from 'axios-retry';
import { env } from '../config/env';
import {
  ApiEnvelope,
  ApiError,
  ApiErrorBody,
  ApiErrorCode,
} from '../types/api.types';

// Auth hooks
export type AuthHooks = {
  /** Return the current in-memory access token, or null. */
  getAccessToken: () => string | null;
  refresh: () => Promise<void>;
  /** Called when the session is dead. Wipe Keychain + route to login. */
  onSessionDeath: (code: ApiErrorCode) => void;
};

let hooks: AuthHooks = {
  getAccessToken: () => null,
  refresh: async () => {},
  onSessionDeath: () => {},
};

export const setAuthHooks = (next: Partial<AuthHooks>): void => {
  hooks = { ...hooks, ...next };
};

// ─────────────────────────────────────────────────────────────
// Per-request flags (declaration-merged onto axios config)
// ─────────────────────────────────────────────────────────────
declare module 'axios' {
  export interface AxiosRequestConfig {
    /** Skip the auth interceptor entirely (used for /refresh itself). */
    _skipAuth?: boolean;
    /** Marks a request that has already been retried once after refresh. */
    _retried?: boolean;
  }
  export interface InternalAxiosRequestConfig {
    _skipAuth?: boolean;
    _retried?: boolean;
  }
}

// ─────────────────────────────────────────────────────────────
// Axios instance
// ─────────────────────────────────────────────────────────────
export const client: AxiosInstance = axios.create({
  baseURL: env.baseUrl,
  timeout: 15000,
  headers: { Accept: 'application/json' },
});

axiosRetry(client, {
  retries: 2,
  retryDelay: axiosRetry.exponentialDelay,
  shouldResetTimeout: true,
  retryCondition: (error) => {
    // Never retry non-idempotent verbs — a lost response followed by a
    // retry can duplicate side effects (duplicate accounts, duplicate
    // tokens, burned rate-limit budget).
    const method = (error.config?.method ?? '').toLowerCase();
    const isIdempotent =
      method === 'get' ||
      method === 'head' ||
      method === 'options' ||
      method === 'put' ||
      method === 'delete';

    if (!isIdempotent) return false;

    // Retry transient network errors and 5xx. Never 4xx.
    if (axiosRetry.isNetworkError(error)) return true;
    const status = error.response?.status ?? 0;
    if (status >= 500 && status < 600) return true;
    return false;
  },
});

// ─────────────────────────────────────────────────────────────
// Request interceptor — attach bearer token
// ─────────────────────────────────────────────────────────────
client.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    if (config._skipAuth) return config;

    const token = hooks.getAccessToken();
    if (token) {
      config.headers = config.headers ?? {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// ─────────────────────────────────────────────────────────────
// Response interceptor — unwrap envelope, handle 401 refresh
// ─────────────────────────────────────────────────────────────
client.interceptors.response.use(
  (response) => {
    const body = response.data;
    if (body && typeof body === 'object' && 'data' in body) {
      response.data = (body as ApiEnvelope<unknown>).data;
    }
    return response;
  },

  // Non-2xx
  async (error: AxiosError): Promise<never> => {
    // ── Network / no response ──
    if (!error.response) {
      throw new ApiError({
        code: 'NETWORK_ERROR',
        message: 'Network unavailable. Check your connection.',
        status: 0,
      });
    }

    const { status, data } = error.response;
    const body = (data ?? {}) as Partial<ApiErrorBody>;
    const code: ApiErrorCode = body.code ?? 'UNKNOWN';
    const message = body.error ?? error.message ?? 'Request failed';
    const original = error.config as InternalAxiosRequestConfig | undefined;

    // ── Refresh endpoint itself: never recurse. Bubble up as-is. ──
    if (original?._skipAuth) {
      throw new ApiError({ code, message, status, issues: body.issues });
    }

    // ── Session death: no retry, notify app ──
    if (
      status === 401 &&
      (code === 'INVALID_TOKEN' ||
        code === 'REUSE_DETECTED' ||
        code === 'INVALID_SESSION' ||
        code === 'SESSION_EXPIRED')
    ) {
      hooks.onSessionDeath(code);
      throw new ApiError({ code, message, status, issues: body.issues });
    }

    // ── Silent refresh + single retry on TOKEN_EXPIRED ──
    if (status === 401 && code === 'TOKEN_EXPIRED' && original && !original._retried) {
      original._retried = true;
      try {
        await hooks.refresh(); // single-flight handled inside refresh impl
        return client.request(original); // retry once with new token
      } catch (refreshErr) {
        // refresh() is expected to have called onSessionDeath already.
        if (refreshErr instanceof ApiError) throw refreshErr;
        throw new ApiError({
          code: 'INVALID_SESSION',
          message: 'Session refresh failed.',
          status: 401,
        });
      }
    }

    // ── Everything else ──
    throw new ApiError({
      code,
      message,
      status,
      issues: body.issues,
    });
  },
);

// ─────────────────────────────────────────────────────────────
// Convenience re-exports for feature API files
// ─────────────────────────────────────────────────────────────
export type { AxiosInstance };

export const AUTH_SKIP = { _skipAuth: true } as const;
