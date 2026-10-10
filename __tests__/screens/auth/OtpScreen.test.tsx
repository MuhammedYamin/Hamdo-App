// __tests__/screens/auth/OtpScreen.test.tsx

jest.mock('../../../src/hooks/useAuth', () => ({
  useAuth: jest.fn(),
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
  act,
  fireEvent,
  render,
  waitFor,
  screen,
} from '@testing-library/react-native';
import { useAuth } from '../../../src/hooks/useAuth';
import { ApiError } from '../../../src/types/api.types';
import OtpScreen from '../../../src/screens/auth/OtpScreen';
import type { User } from '../../../src/types/auth.types';

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;

const user: User = {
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
  gender: null,
  dob: null,
  phone: null,
  createdAt: '2026-09-23T10:00:00.000Z',
  updatedAt: '2026-09-23T10:05:00.000Z',
};

const verifyEmailOtpMock = jest.fn();
const resendVerificationOtpMock = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  mockUseAuth.mockReturnValue({
    status: 'authenticated',
    user,
    isAuthenticated: true,
    isEmailVerified: false,
    isScholar: false,
    signIn: jest.fn(),
    signUp: jest.fn(),
    signOut: jest.fn(),
    verifyEmailOtp: verifyEmailOtpMock,
    resendVerificationOtp: resendVerificationOtpMock,
    updateProfile: jest.fn(),
    logoutAllDevices: jest.fn(),
    refreshUser: jest.fn(),
  });
});

const fillOtp = async (code: string) => {
  for (let i = 0; i < code.length; i++) {
    await fireEvent.changeText(
      screen.getByTestId(`otp-input-${i}`),
      code[i],
    );
  }
};

const submit = async () => {
  await fireEvent.press(screen.getByTestId('otp-submit'));
};

const apiErr = (
  code: string,
  message = 'x',
  issues?: { path: string; message: string }[],
) => new ApiError({ code, message, status: 400, issues });

// ─────────────────────────────────────────────────────────────
describe('mount', () => {
  it('shows the user name and email', async () => {
    await render(<OtpScreen />);
    expect(screen.getByText('Hello, Yamin')).toBeTruthy();
    expect(screen.getByText('user@example.com')).toBeTruthy();
  });

  it('renders 6 OTP inputs', async () => {
    await render(<OtpScreen />);
    for (let i = 0; i < 6; i++) {
      expect(screen.getByTestId(`otp-input-${i}`)).toBeTruthy();
    }
  });
});

// ─────────────────────────────────────────────────────────────
describe('local validation', () => {
  it('submit with incomplete code does nothing', async () => {
    await render(<OtpScreen />);
    await fillOtp('123'); // only 3 digits
    await submit();

    expect(verifyEmailOtpMock).not.toHaveBeenCalled();
  });
});

// ─────────────────────────────────────────────────────────────
describe('submit — happy path', () => {
  it('calls verifyEmailOtp with the full 6-digit code, then goBack', async () => {
    verifyEmailOtpMock.mockResolvedValueOnce(undefined);
    await render(<OtpScreen />);
    await fillOtp('483291');
    await submit();

    await waitFor(() => expect(verifyEmailOtpMock).toHaveBeenCalledTimes(1));
    expect(verifyEmailOtpMock).toHaveBeenCalledWith('483291');
    await waitFor(() => expect(mockGoBack).toHaveBeenCalledTimes(1));
  });
});

// ─────────────────────────────────────────────────────────────
describe('submit — server errors', () => {
  it('INVALID_OTP → incorrect-code message', async () => {
    verifyEmailOtpMock.mockRejectedValueOnce(apiErr('INVALID_OTP'));
    await render(<OtpScreen />);
    await fillOtp('000000');
    await submit();

    await waitFor(() => screen.getByText(/incorrect/));
  });

  it('OTP_EXPIRED → request-new-code message', async () => {
    verifyEmailOtpMock.mockRejectedValueOnce(apiErr('OTP_EXPIRED'));
    await render(<OtpScreen />);
    await fillOtp('000000');
    await submit();

    await waitFor(() => screen.getByText(/expired/));
  });

  it('NO_PENDING_VERIFICATION → nothing-to-verify message', async () => {
    verifyEmailOtpMock.mockRejectedValueOnce(apiErr('NO_PENDING_VERIFICATION'));
    await render(<OtpScreen />);
    await fillOtp('000000');
    await submit();

    await waitFor(() => screen.getByText(/Nothing to verify/));
  });

  it('RATE_LIMITED → wait message', async () => {
    verifyEmailOtpMock.mockRejectedValueOnce(apiErr('RATE_LIMITED'));
    await render(<OtpScreen />);
    await fillOtp('000000');
    await submit();

    await waitFor(() => screen.getByText(/Please wait/));
  });

  it('a failed verify does NOT navigate away', async () => {
    verifyEmailOtpMock.mockRejectedValueOnce(apiErr('INVALID_OTP'));
    await render(<OtpScreen />);
    await fillOtp('000000');
    await submit();

    await waitFor(() => screen.getByText(/incorrect/));
    expect(mockGoBack).not.toHaveBeenCalled();
  });
});

// ─────────────────────────────────────────────────────────────
describe('resend', () => {
  it('resend is a no-op while the timer is counting down', async () => {
    await render(<OtpScreen />);
    await fireEvent.press(screen.getByTestId('otp-resend'));
    expect(resendVerificationOtpMock).not.toHaveBeenCalled();
  });

  it('after countdown reaches 0, resend calls the API and restarts the timer', async () => {
    jest.useFakeTimers();
    try {
      resendVerificationOtpMock.mockResolvedValueOnce(undefined);
      await render(<OtpScreen />);

      // Advance past the 59-second countdown.
      await act(async () => {
        jest.advanceTimersByTime(60_000);
      });

      await fireEvent.press(screen.getByTestId('otp-resend'));

      await waitFor(() =>
        expect(resendVerificationOtpMock).toHaveBeenCalledTimes(1),
      );

      // Timer is back up — the label shows a running countdown again.
      expect(screen.queryByText('Code expired?')).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  it('RATE_LIMITED during resend shows the message, timer stays at 0', async () => {
    jest.useFakeTimers();
    try {
      resendVerificationOtpMock.mockRejectedValueOnce(apiErr('RATE_LIMITED'));
      await render(<OtpScreen />);

      await act(async () => {
        jest.advanceTimersByTime(60_000);
      });

      await fireEvent.press(screen.getByTestId('otp-resend'));

      await waitFor(() => screen.getByText(/Please wait/));
      // Timer was not reset — still eligible to retry (server enforces real limit).
      expect(screen.getByText('Code expired?')).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });
});

// ─────────────────────────────────────────────────────────────
describe('navigation', () => {
  it('back button calls goBack', async () => {
    await render(<OtpScreen />);
    await fireEvent.press(screen.getByTestId('otp-back'));
    expect(mockGoBack).toHaveBeenCalledTimes(1);
  });
});
