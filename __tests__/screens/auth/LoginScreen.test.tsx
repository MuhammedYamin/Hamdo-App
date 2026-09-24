// __tests__/screens/auth/LoginScreen.test.tsx

jest.mock('../../../src/hooks/useAuth', () => ({
  useAuth: jest.fn(),
}));

jest.mock('../../../src/services/auth/turnstile', () => ({
  turnstileService: {
    prewarm: jest.fn(async () => {}),
    consume: jest.fn(async () => 'test-token'),
    invalidate: jest.fn(),
  },
}));

const mockNavigate = jest.fn();
const mockGoBack = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate, goBack: mockGoBack }),
}));

jest.mock('react-native-vector-icons/Feather', () => 'Feather');

jest.mock('react-native-keyboard-aware-scroll-view', () => {
  const { ScrollView } = require('react-native');
  return { KeyboardAwareScrollView: ScrollView };
});

import React from 'react';
import {
  fireEvent,
  render,
  waitFor,
  screen,
} from '@testing-library/react-native';
import { useAuth } from '../../../src/hooks/useAuth';
import { turnstileService } from '../../../src/services/auth/turnstile';
import { ApiError } from '../../../src/types/api.types';
import LoginScreen from '../../../src/screens/auth/LoginScreen';

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;
const mockPrewarm = turnstileService.prewarm as jest.Mock;
const mockConsume = turnstileService.consume as jest.Mock;
const mockInvalidate = turnstileService.invalidate as jest.Mock;

const signInMock = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  mockConsume.mockResolvedValue('test-token');
  mockPrewarm.mockResolvedValue(undefined);
  mockUseAuth.mockReturnValue({
    status: 'unauthenticated',
    user: null,
    isAuthenticated: false,
    isEmailVerified: false,
    isScholar: false,
    signIn: signInMock,
    signUp: jest.fn(),
    signOut: jest.fn(),
    verifyEmailOtp: jest.fn(),
    resendVerificationOtp: jest.fn(),
    updateProfile: jest.fn(),
    logoutAllDevices: jest.fn(),
    refreshUser: jest.fn(),
  });
});

// render + all fireEvent calls are async in RNTL v13+ (React 19).
const fillAndSubmit = async (email: string, password: string) => {
  await fireEvent.changeText(screen.getByPlaceholderText('Email'), email);
  await fireEvent.changeText(screen.getByPlaceholderText('Password'), password);
  await fireEvent.press(screen.getByTestId('login-submit'));
};

// ─────────────────────────────────────────────────────────────
describe('mount', () => {
  it('prewarms Turnstile on mount', async () => {
    await render(<LoginScreen />);
    await waitFor(() => expect(mockPrewarm).toHaveBeenCalledTimes(1));
  });
});

// ─────────────────────────────────────────────────────────────
describe('local validation', () => {
  it('empty email → field error, signIn NOT called, no token consumed', async () => {
    await render(<LoginScreen />);
    await fillAndSubmit('', 'pw');

    await waitFor(() => screen.getByText('Email is required.'));
    expect(signInMock).not.toHaveBeenCalled();
    expect(mockConsume).not.toHaveBeenCalled();
  });

  it('malformed email → field error', async () => {
    await render(<LoginScreen />);
    await fillAndSubmit('not-an-email', 'pw');

    await waitFor(() => screen.getByText('Enter a valid email.'));
    expect(signInMock).not.toHaveBeenCalled();
  });

  it('empty password → field error', async () => {
    await render(<LoginScreen />);
    await fillAndSubmit('user@example.com', '');

    await waitFor(() => screen.getByText('Password is required.'));
    expect(signInMock).not.toHaveBeenCalled();
  });
});

// ─────────────────────────────────────────────────────────────
describe('submit — happy path', () => {
  it('mints a token, calls signIn with trimmed+lowercased email', async () => {
    signInMock.mockResolvedValueOnce(undefined);
    await render(<LoginScreen />);
    await fillAndSubmit('  USER@Example.com  ', 'pw123');

    await waitFor(() => expect(signInMock).toHaveBeenCalledTimes(1));
    expect(mockConsume).toHaveBeenCalledTimes(1);
    expect(signInMock).toHaveBeenCalledWith({
      email: 'user@example.com',
      password: 'pw123',
      turnstileToken: 'test-token',
    });
    expect(mockInvalidate).not.toHaveBeenCalled();
  });
});

// ─────────────────────────────────────────────────────────────
describe('submit — server errors', () => {
  const apiErr = (
    code: string,
    message = 'x',
    issues?: { path: string; message: string }[],
  ) => new ApiError({ code, message, status: 400, issues });

  it('INVALID_CREDENTIALS → exact generic message', async () => {
    signInMock.mockRejectedValueOnce(apiErr('INVALID_CREDENTIALS'));
    await render(<LoginScreen />);
    await fillAndSubmit('user@example.com', 'wrong');

    await waitFor(() => screen.getByText('Email or password is incorrect.'));
  });

  it('ACCOUNT_LOCKED → 15-minute message', async () => {
    signInMock.mockRejectedValueOnce(apiErr('ACCOUNT_LOCKED'));
    await render(<LoginScreen />);
    await fillAndSubmit('user@example.com', 'pw');

    await waitFor(() => screen.getByText(/15 minutes/));
  });

  it('RATE_LIMITED → wait message', async () => {
    signInMock.mockRejectedValueOnce(apiErr('RATE_LIMITED'));
    await render(<LoginScreen />);
    await fillAndSubmit('user@example.com', 'pw');

    await waitFor(() => screen.getByText(/Please wait/));
  });

  it('BOT_CHECK_FAILED → verification message', async () => {
    signInMock.mockRejectedValueOnce(apiErr('BOT_CHECK_FAILED'));
    await render(<LoginScreen />);
    await fillAndSubmit('user@example.com', 'pw');

    await waitFor(() => screen.getByText(/Verification failed/));
  });

  it('VALIDATION_ERROR → per-field messages AND summary', async () => {
    signInMock.mockRejectedValueOnce(
      apiErr('VALIDATION_ERROR', 'Validation failed', [
        { path: 'email', message: 'Unknown email format.' },
        { path: 'password', message: 'Too short.' },
      ]),
    );
    await render(<LoginScreen />);
    await fillAndSubmit('user@example.com', 'pw');

    await waitFor(() => screen.getByText('Unknown email format.'));
    expect(screen.getByText('Too short.')).toBeTruthy();
    expect(screen.getByText('Validation failed')).toBeTruthy();
  });

  it('any failed attempt invalidates the cached token', async () => {
    signInMock.mockRejectedValueOnce(apiErr('INVALID_CREDENTIALS'));
    await render(<LoginScreen />);
    await fillAndSubmit('user@example.com', 'pw');

    await waitFor(() => expect(mockInvalidate).toHaveBeenCalledTimes(1));
  });
});

describe('navigation', () => {
  it('tapping Sign Up navigates to Register', async () => {
    await render(<LoginScreen />);
    await fireEvent.press(screen.getByTestId('login-signup-link'));
    expect(mockNavigate).toHaveBeenCalledWith('Register');
  });
});
