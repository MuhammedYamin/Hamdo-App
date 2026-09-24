/**
 * Every 2xx backend response is wrapped: `{ data: <payload> }`.
 * The client unwraps it, so callers get the payload directly.
 */
export type ApiEnvelope<T> = { data: T };

/**
 * Error codes from the backend. UI switches on these — NEVER on `error` (display text).
 */
export type KnownApiErrorCode =
  // generic
  | 'VALIDATION_ERROR'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR'
  // auth — session / tokens
  | 'TOKEN_EXPIRED'
  | 'INVALID_TOKEN'
  | 'INVALID_SESSION'
  | 'SESSION_EXPIRED'
  | 'REUSE_DETECTED'
  // register
  | 'EMAIL_TAKEN'
  | 'BOT_CHECK_FAILED'
  // login
  | 'INVALID_CREDENTIALS'
  | 'ACCOUNT_LOCKED'
  // email verification
  | 'INVALID_OTP'
  | 'OTP_EXPIRED'
  | 'NO_PENDING_VERIFICATION'
  | 'ALREADY_VERIFIED'
  // password reset
  | 'INVALID_RESET_TOKEN'
  | 'RESET_TOKEN_EXPIRED'
  // client-side only (never sent by backend)
  | 'NETWORK_ERROR'
  | 'UNKNOWN';

/** Union with `string & {}` so we get autocomplete but still accept future codes. */
export type ApiErrorCode = KnownApiErrorCode | (string & {});

export type ValidationIssue = {
  path: string;
  message: string;
};

/** Server error body shape (raw). */
export type ApiErrorBody = {
  error: string;
  code: string;
  issues?: ValidationIssue[];
};

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;
  readonly issues?: ValidationIssue[];

  constructor(params: {
    code: ApiErrorCode;
    message: string;
    status: number;
    issues?: ValidationIssue[];
  }) {
    super(params.message);
    this.name = 'ApiError';
    this.code = params.code;
    this.status = params.status;
    this.issues = params.issues;
    // Restore prototype chain (Hermes-safe)
    Object.setPrototypeOf(this, ApiError.prototype);
  }

  /** Session is dead — wipe storage, route to login, do NOT retry. */
  isSessionFatal(): boolean {
    return (
      this.code === 'INVALID_TOKEN' ||
      this.code === 'INVALID_SESSION' ||
      this.code === 'SESSION_EXPIRED' ||
      this.code === 'REUSE_DETECTED'
    );
  }

  /** Retryable once we have a fresh access token. */
  isTokenExpired(): boolean {
    return this.code === 'TOKEN_EXPIRED';
  }
}
