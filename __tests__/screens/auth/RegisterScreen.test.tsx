// __tests__/screens/auth/RegisterScreen.test.tsx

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
import RegisterScreen from '../../../src/screens/auth/RegisterScreen';

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;
const mockPrewarm = turnstileService.prewarm as jest.Mock;
const mockConsume = turnstileService.consume as jest.Mock;
const mockInvalidate = turnstileService.invalidate as jest.Mock;

const signUpMock = jest.fn();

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
    signUp: signUpMock,
    signIn: jest.fn(),
    signOut: jest.fn(),
    verifyEmailOtp: jest.fn(),
    resendVerificationOtp: jest.fn(),
    updateProfile: jest.fn(),
    logoutAllDevices: jest.fn(),
    refreshUser: jest.fn(),
  });
});

type FormValues = {
  name?: string;
  email?: string;
  phone?: string;
  password?: string;
  confirm?: string;
};

const fillForm = async (v: FormValues) => {
  if (v.name !== undefined)
    await fireEvent.changeText(screen.getByPlaceholderText('Name'), v.name);
  if (v.email !== undefined)
    await fireEvent.changeText(screen.getByPlaceholderText('Email'), v.email);
  if (v.phone !== undefined)
    await fireEvent.changeText(screen.getByPlaceholderText('Phone'), v.phone);
  if (v.password !== undefined)
    await fireEvent.changeText(screen.getByPlaceholderText('Password'), v.password);
  if (v.confirm !== undefined)
    await fireEvent.changeText(
      screen.getByPlaceholderText('Confirm Password'),
      v.confirm,
    );
};

const submit = async () => {
  await fireEvent.press(screen.getByTestId('register-submit'));
};

const validForm: Required<FormValues> = {
  name: 'Yamin',
  email: 'user@example.com',
  phone: '+919876543210',
  password: 'pw12345678',
  confirm: 'pw12345678',
};

// ─────────────────────────────────────────────────────────────
describe('mount', () => {
  it('prewarms Turnstile on mount', async () => {
    await render(<RegisterScreen />);
    await waitFor(() => expect(mockPrewarm).toHaveBeenCalledTimes(1));
  });
});

// ─────────────────────────────────────────────────────────────
describe('local validation', () => {
  it('empty form → per-field errors, no API call, no token consumed', async () => {
    await render(<RegisterScreen />);
    await submit();

    await waitFor(() => screen.getByText('Name is required.'));
    expect(screen.getByText('Email is required.')).toBeTruthy();
    expect(screen.getByText('Phone is required.')).toBeTruthy();
    expect(screen.getByText('Password is required.')).toBeTruthy();
    expect(screen.getByText('Please confirm your password.')).toBeTruthy();

    expect(signUpMock).not.toHaveBeenCalled();
    expect(mockConsume).not.toHaveBeenCalled();
  });

  it('malformed email → error', async () => {
    await render(<RegisterScreen />);
    await fillForm({ ...validForm, email: 'not-an-email' });
    await submit();

    await waitFor(() => screen.getByText('Enter a valid email.'));
    expect(signUpMock).not.toHaveBeenCalled();
  });

  it('too-short phone → error', async () => {
    await render(<RegisterScreen />);
    await fillForm({ ...validForm, phone: '123' });
    await submit();

    await waitFor(() => screen.getByText('Enter a valid phone number.'));
    expect(signUpMock).not.toHaveBeenCalled();
  });

  it('short password → error mentions the minimum', async () => {
    await render(<RegisterScreen />);
    await fillForm({ ...validForm, password: 'short', confirm: 'short' });
    await submit();

    await waitFor(() => screen.getByText(/at least 8 characters/));
    expect(signUpMock).not.toHaveBeenCalled();
  });

  it('password mismatch → error, no API call', async () => {
    await render(<RegisterScreen />);
    await fillForm({ ...validForm, confirm: 'different12' });
    await submit();

    await waitFor(() => screen.getByText('Passwords do not match.'));
    expect(signUpMock).not.toHaveBeenCalled();
  });
});

// ─────────────────────────────────────────────────────────────
describe('submit — happy path', () => {
  it('normalizes fields and calls signUp with exact payload', async () => {
    signUpMock.mockResolvedValueOnce(undefined);
    await render(<RegisterScreen />);
    await fillForm({
      name: '  Yamin  ',
      email: '  USER@Example.com  ',
      phone: '  +91 98765 43210  ',
      password: 'pw12345678',
      confirm: 'pw12345678',
    });
    await submit();

    await waitFor(() => expect(signUpMock).toHaveBeenCalledTimes(1));
    expect(mockConsume).toHaveBeenCalledTimes(1);
    expect(signUpMock).toHaveBeenCalledWith({
      name: 'Yamin',
      email: 'user@example.com',
      phone: '+91 98765 43210', // trimmed, but internal spaces preserved
      password: 'pw12345678',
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

  it('EMAIL_TAKEN → friendly message', async () => {
    signUpMock.mockRejectedValueOnce(apiErr('EMAIL_TAKEN'));
    await render(<RegisterScreen />);
    await fillForm(validForm);
    await submit();

    await waitFor(() => screen.getByText(/already registered/));
  });

  it('RATE_LIMITED → wait message', async () => {
    signUpMock.mockRejectedValueOnce(apiErr('RATE_LIMITED'));
    await render(<RegisterScreen />);
    await fillForm(validForm);
    await submit();

    await waitFor(() => screen.getByText(/Please wait/));
  });

  it('BOT_CHECK_FAILED → verification message', async () => {
    signUpMock.mockRejectedValueOnce(apiErr('BOT_CHECK_FAILED'));
    await render(<RegisterScreen />);
    await fillForm(validForm);
    await submit();

    await waitFor(() => screen.getByText(/Verification failed/));
  });

  it('VALIDATION_ERROR → per-field messages AND summary', async () => {
    signUpMock.mockRejectedValueOnce(
      apiErr('VALIDATION_ERROR', 'Validation failed', [
        { path: 'email', message: 'Email domain not allowed.' },
        { path: 'phone', message: 'Unsupported country code.' },
      ]),
    );
    await render(<RegisterScreen />);
    await fillForm(validForm);
    await submit();

    await waitFor(() => screen.getByText('Email domain not allowed.'));
    expect(screen.getByText('Unsupported country code.')).toBeTruthy();
    expect(screen.getByText('Validation failed')).toBeTruthy();
  });

  it('failed attempt invalidates the token', async () => {
    signUpMock.mockRejectedValueOnce(apiErr('EMAIL_TAKEN'));
    await render(<RegisterScreen />);
    await fillForm(validForm);
    await submit();

    await waitFor(() => expect(mockInvalidate).toHaveBeenCalledTimes(1));
  });
});

// ─────────────────────────────────────────────────────────────
describe('field error clearing', () => {
  it('typing into a field clears only that field error', async () => {
    await render(<RegisterScreen />);
    await submit();

    await waitFor(() => screen.getByText('Name is required.'));
    expect(screen.getByText('Email is required.')).toBeTruthy();

    await fireEvent.changeText(screen.getByPlaceholderText('Name'), 'Y');

    await waitFor(() => {
      expect(screen.queryByText('Name is required.')).toBeNull();
    });
    expect(screen.getByText('Email is required.')).toBeTruthy();
  });
});

// ─────────────────────────────────────────────────────────────
describe('navigation', () => {
  it('back-to-login press calls goBack', async () => {
    await render(<RegisterScreen />);
    await fireEvent.press(screen.getByTestId('register-back'));
    expect(mockGoBack).toHaveBeenCalledTimes(1);
  });
});
