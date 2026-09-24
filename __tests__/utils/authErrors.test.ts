// __tests__/utils/authErrors.test.ts
import { ApiError } from '../../src/types/api.types';
import {
  authErrorMessage,
  fieldErrorsFromApi,
} from '../../src/utils/authErrors';

const makeErr = (
  code: string,
  message = 'server message',
  issues?: { path: string; message: string }[],
) => new ApiError({ code, message, status: 400, issues });

describe('authErrorMessage', () => {
  it('INVALID_CREDENTIALS → generic message that never leaks which field was wrong', () => {
    expect(authErrorMessage(makeErr('INVALID_CREDENTIALS'))).toBe(
      'Email or password is incorrect.',
    );
  });

  it('ACCOUNT_LOCKED → 15-minute wait message', () => {
    expect(authErrorMessage(makeErr('ACCOUNT_LOCKED'))).toContain('15 minutes');
  });

  it('RATE_LIMITED → wait message', () => {
    expect(authErrorMessage(makeErr('RATE_LIMITED'))).toContain('wait');
  });

  it('BOT_CHECK_FAILED → verification-failed message', () => {
    expect(authErrorMessage(makeErr('BOT_CHECK_FAILED'))).toContain('Verification failed');
  });

  it('NETWORK_ERROR → connectivity message', () => {
    expect(authErrorMessage(makeErr('NETWORK_ERROR'))).toContain('Network');
  });

  it('EMAIL_TAKEN → guides to sign-in', () => {
    expect(authErrorMessage(makeErr('EMAIL_TAKEN'))).toContain('already registered');
  });

  it('OTP codes have distinct messages', () => {
    expect(authErrorMessage(makeErr('INVALID_OTP'))).toContain('incorrect');
    expect(authErrorMessage(makeErr('OTP_EXPIRED'))).toContain('expired');
    expect(authErrorMessage(makeErr('ALREADY_VERIFIED'))).toContain('already verified');
    expect(authErrorMessage(makeErr('NO_PENDING_VERIFICATION'))).toContain('Nothing to verify');
  });

  it('reset-token codes have distinct messages', () => {
    expect(authErrorMessage(makeErr('INVALID_RESET_TOKEN'))).toContain('invalid');
    expect(authErrorMessage(makeErr('RESET_TOKEN_EXPIRED'))).toContain('expired');
  });

  it('session-death codes collapse to a single message', () => {
    const expected = 'Your session ended. Please sign in again.';
    expect(authErrorMessage(makeErr('INVALID_SESSION'))).toBe(expected);
    expect(authErrorMessage(makeErr('SESSION_EXPIRED'))).toBe(expected);
    expect(authErrorMessage(makeErr('INVALID_TOKEN'))).toBe(expected);
    expect(authErrorMessage(makeErr('REUSE_DETECTED'))).toBe(expected);
  });

  it('unknown code → falls back to server message', () => {
    expect(authErrorMessage(makeErr('SOME_FUTURE_CODE', 'server said so'))).toBe(
      'server said so',
    );
  });

  it('non-ApiError → generic message', () => {
    expect(authErrorMessage(new Error('plain'))).toBe(
      'Something went wrong. Please try again.',
    );
    expect(authErrorMessage('string')).toBe(
      'Something went wrong. Please try again.',
    );
    expect(authErrorMessage(null)).toBe(
      'Something went wrong. Please try again.',
    );
  });
});

describe('fieldErrorsFromApi', () => {
  it('returns {} for non-ApiError', () => {
    expect(fieldErrorsFromApi(new Error('x'))).toEqual({});
  });

  it('returns {} when ApiError has no issues', () => {
    expect(
      fieldErrorsFromApi(makeErr('VALIDATION_ERROR')),
    ).toEqual({});
  });

  it('maps issues by path, first message wins per field', () => {
    const err = makeErr('VALIDATION_ERROR', 'x', [
      { path: 'email', message: 'first' },
      { path: 'email', message: 'second' },
      { path: 'password', message: 'too short' },
    ]);
    expect(fieldErrorsFromApi(err)).toEqual({
      email: 'first',
      password: 'too short',
    });
  });
});
