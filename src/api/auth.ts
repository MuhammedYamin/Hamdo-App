import { client } from './client';
import type {
  LoginRequest,
  LoginResponse,
  LogoutAllResponse,
  LogoutRequest,
  LogoutResponse,
  MeResponse,
  RefreshRequest,
  RefreshResponse,
  RegisterRequest,
  RegisterResponse,
  ResendVerificationResponse,
  ResetPasswordRequest,
  ResetPasswordResponse,
  ForgotPasswordRequest,
  ForgotPasswordResponse,
  UpdateMeRequest,
  UpdateMeResponse,
  VerifyEmailRequest,
  VerifyEmailResponse,
} from '../types/auth.types';

/**
 * Public endpoints take a `turnstileToken` (single-use, 5-min TTL) — the
 * caller is responsible for minting a fresh one via `services/auth/turnstile`
 * before each attempt. We don't auto-fetch here because:
 *   1. Tokens are single-use — auto-fetch on retry would fail bot check.
 *   2. Keeping the token explicit makes the request contract self-documenting.
 *
 * `_skipAuth: true` tells the client:
 *   - Don't attach a bearer token (these endpoints don't require auth).
 *   - Don't trigger silent refresh on 401 — public endpoints don't refresh.
 */

const SKIP_AUTH = { _skipAuth: true } as const;

// ─────────────────────────────────────────────────────────────
// Public (no bearer, no refresh)
// ─────────────────────────────────────────────────────────────

export const register = async (body: RegisterRequest): Promise<RegisterResponse> => {
  const res = await client.post<RegisterResponse>('/api/auth/register', body, SKIP_AUTH);
  return res.data;
};

export const login = async (body: LoginRequest): Promise<LoginResponse> => {
  const res = await client.post<LoginResponse>('/api/auth/login', body, SKIP_AUTH);
  return res.data;
};

export const refresh = async (body: RefreshRequest): Promise<RefreshResponse> => {
  const res = await client.post<RefreshResponse>('/api/auth/refresh', body, SKIP_AUTH);
  return res.data;
};

/**
 * Logout uses `_skipAuth` on purpose — we don't want a stale in-memory
 * access token to trigger a refresh just to end a session. The backend
 * identifies the session by the refresh token in the body.
 */
export const logout = async (body: LogoutRequest): Promise<LogoutResponse> => {
  const res = await client.post<LogoutResponse>('/api/auth/logout', body, SKIP_AUTH);
  return res.data;
};

export const forgotPassword = async (
  body: ForgotPasswordRequest,
): Promise<ForgotPasswordResponse> => {
  const res = await client.post<ForgotPasswordResponse>(
    '/api/auth/forgot-password',
    body,
    SKIP_AUTH,
  );
  return res.data;
};

export const resetPassword = async (
  body: ResetPasswordRequest,
): Promise<ResetPasswordResponse> => {
  const res = await client.post<ResetPasswordResponse>(
    '/api/auth/reset-password',
    body,
    SKIP_AUTH,
  );
  return res.data;
};

// ─────────────────────────────────────────────────────────────
// Authenticated (bearer auto-attached; 401 triggers silent refresh)
// ─────────────────────────────────────────────────────────────

export const verifyEmail = async (
  body: VerifyEmailRequest,
): Promise<VerifyEmailResponse> => {
  const res = await client.post<VerifyEmailResponse>('/api/auth/verify-email', body);
  return res.data;
};

export const resendVerification = async (): Promise<ResendVerificationResponse> => {
  const res = await client.post<ResendVerificationResponse>(
    '/api/auth/resend-verification',
  );
  return res.data;
};

export const logoutAll = async (): Promise<LogoutAllResponse> => {
  const res = await client.post<LogoutAllResponse>('/api/auth/logout-all');
  return res.data;
};

export const getMe = async (): Promise<MeResponse> => {
  const res = await client.get<MeResponse>('/api/auth/me');
  return res.data;
};

export const updateMe = async (body: UpdateMeRequest): Promise<UpdateMeResponse> => {
  const res = await client.patch<UpdateMeResponse>('/api/auth/me', body);
  return res.data;
};

// ─────────────────────────────────────────────────────────────
// Namespace export for convenience
// ─────────────────────────────────────────────────────────────
export const authApi = {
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
} as const;
