// src/utils/authErrors.ts
import { ApiError } from '../types/api.types';

/**
 * User-facing message for an auth-flow error.
 * Switches on `code` (stable) — never on `message` (display-only).
 */
export const authErrorMessage = (err: unknown): string => {
  if (!(err instanceof ApiError)) {
    return 'Something went wrong. Please try again.';
  }

  switch (err.code) {
    // ── Credentials ──
    case 'INVALID_CREDENTIALS':
      return 'Email or password is incorrect.';
    case 'ACCOUNT_LOCKED':
      return 'Too many failed attempts. Try again in 15 minutes.';
    case 'EMAIL_TAKEN':
      return 'That email is already registered. Try signing in instead.';
    case 'RATE_LIMITED':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'BOT_CHECK_FAILED':
      return 'Verification failed. Please try again.';
    case 'NETWORK_ERROR':
      return 'Network unavailable. Check your connection.';
    case 'VALIDATION_ERROR':
      // Per-field issues are surfaced separately; this is the summary line.
      return err.message || 'Please check the form and try again.';

    // ── OTP ──
    case 'INVALID_OTP':
      return 'That code is incorrect. Check and try again.';
    case 'OTP_EXPIRED':
      return 'The code has expired. Request a new one.';
    case 'NO_PENDING_VERIFICATION':
      return 'Nothing to verify. Try signing in.';
    case 'ALREADY_VERIFIED':
      return 'Your email is already verified.';

    // ── Password reset ──
    case 'INVALID_RESET_TOKEN':
      return 'This reset link is invalid. Request a new one.';
    case 'RESET_TOKEN_EXPIRED':
      return 'This reset link has expired. Request a new one.';

    // ── Session death ──
    case 'INVALID_SESSION':
    case 'SESSION_EXPIRED':
    case 'INVALID_TOKEN':
    case 'REUSE_DETECTED':
      return 'Your session ended. Please sign in again.';

    // ── Fallback ──
    default:
      return err.message || 'Something went wrong. Please try again.';
  }
};

/**
 * Extract per-field messages from a VALIDATION_ERROR.
 * Returns `{ [field]: message }`, keeping the first message per field.
 */
export const fieldErrorsFromApi = (err: unknown): Record<string, string> => {
  if (!(err instanceof ApiError) || !err.issues) return {};
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    if (!out[issue.path]) out[issue.path] = issue.message;
  }
  return out;
};
