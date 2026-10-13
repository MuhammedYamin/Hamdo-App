jest.mock('react-native-config', () => ({
  BASE_URL: 'http://test.local',
  TURNSTILE_SITE_KEY: 'test-site-key',
}));

jest.mock('../../../../src/hooks/useAuth', () => ({
  useAuth: jest.fn(),
}));

jest.mock('../../../../src/hooks/useKhatam', () => ({
  useKhatam: () => ({
    activeKhatam: null,
    isLoading: false,
    isError: false,
    refetch: jest.fn(),
    start: { mutate: jest.fn(), isPending: false },
    updateProgress: { mutate: jest.fn(), isPending: false },
    complete: { mutate: jest.fn(), isPending: false },
  }),
}));

const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => {
  const React = require('react');
  return {
    useNavigation: () => ({ navigate: mockNavigate }),
    // In a real app, useFocusEffect runs the callback on every focus.
    // Under Jest we just run it once on mount — same effect for tests.
    useFocusEffect: (cb: () => void | (() => void)) => {
      React.useEffect(() => cb(), [cb]);
    },
  };
});

jest.mock('react-native-vector-icons/Feather', () => 'Feather');
jest.mock('react-native-linear-gradient', () => 'LinearGradient');

import React from 'react';
import {
  fireEvent,
  render,
  waitFor,
  screen,
} from '@testing-library/react-native';
import { useAuth } from '../../../../src/hooks/useAuth';
import ProfileScreen from '../../../../src/screens/main/profile/ProfileScreen';
import type { User } from '../../../../src/types/auth.types';

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;

const baseUser: User = {
  id: 'u1',
  email: 'user@example.com',
  name: 'Yamin',
  avatarUrl: null,
  provider: 'email',
  emailVerified: false,
  bio: null,
  isPremium: false,
  role: 'USER',
  scholarStatus: 'NONE',
  gender: null,
  dob: null,
  phone: null,
  createdAt: '2026-09-23T10:00:00.000Z',
  updatedAt: '2026-09-23T10:05:00.000Z',
};

const resendVerificationOtpMock = jest.fn();
const refreshUserMock = jest.fn();

const setAuth = (overrides: Partial<User> = {}, isEmailVerified = false) => {
  mockUseAuth.mockReturnValue({
    status: 'authenticated',
    user: { ...baseUser, ...overrides },
    isAuthenticated: true,
    isEmailVerified,
    isScholar: false,
    signIn: jest.fn(),
    signUp: jest.fn(),
    signOut: jest.fn(),
    verifyEmailOtp: jest.fn(),
    resendVerificationOtp: resendVerificationOtpMock,
    updateProfile: jest.fn(),
    logoutAllDevices: jest.fn(),
    refreshUser: refreshUserMock,
  });
};

beforeEach(() => {
  jest.clearAllMocks();
});

// ─────────────────────────────────────────────────────────────
describe('ProfileScreen — header', () => {
  it('renders the user name and email', async () => {
    setAuth();
    await render(<ProfileScreen />);
    // Name and email render in both big and small variants — assert at least one.
    expect(screen.getAllByText('Yamin').length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByText('user@example.com').length,
    ).toBeGreaterThanOrEqual(1);
  });

  it('settings gear navigates to Settings', async () => {
    setAuth();
    await render(<ProfileScreen />);
    await fireEvent.press(screen.getByTestId('profile-settings-button'));
    expect(mockNavigate).toHaveBeenCalledWith('Settings');
  });
});

// ─────────────────────────────────────────────────────────────
describe('ProfileScreen — banner selection', () => {
  it('shows verify banner for an unverified user', async () => {
    setAuth({ emailVerified: false }, false);
    await render(<ProfileScreen />);
    expect(screen.getByTestId('profile-banner-verify')).toBeTruthy();
    expect(screen.queryByTestId('profile-banner-premium')).toBeNull();
  });

  it('shows premium banner for verified non-premium user', async () => {
    setAuth({ emailVerified: true, isPremium: false }, true);
    await render(<ProfileScreen />);
    expect(screen.queryByTestId('profile-banner-verify')).toBeNull();
    expect(screen.getByTestId('profile-banner-premium')).toBeTruthy();
  });

  it('shows no banner for a verified premium user', async () => {
    setAuth({ emailVerified: true, isPremium: true }, true);
    await render(<ProfileScreen />);
    expect(screen.queryByTestId('profile-banner-verify')).toBeNull();
    expect(screen.queryByTestId('profile-banner-premium')).toBeNull();
  });
});

// ─────────────────────────────────────────────────────────────
describe('ProfileScreen — verify banner flow', () => {
  it('sends OTP and navigates to OtpVerification on tap', async () => {
    resendVerificationOtpMock.mockResolvedValueOnce(undefined);
    setAuth({ emailVerified: false }, false);
    await render(<ProfileScreen />);

    await fireEvent.press(screen.getByTestId('profile-banner-verify'));

    await waitFor(() =>
      expect(resendVerificationOtpMock).toHaveBeenCalledTimes(1),
    );
    await waitFor(() =>
      expect(mockNavigate).toHaveBeenCalledWith('OtpVerification'),
    );
  });

  it('refreshes user on ALREADY_VERIFIED race', async () => {
    const { ApiError } = require('../../../../src/types/api.types');
    resendVerificationOtpMock.mockRejectedValueOnce(
      new ApiError({
        code: 'ALREADY_VERIFIED',
        message: 'Already verified',
        status: 409,
      }),
    );
    refreshUserMock.mockResolvedValueOnce(undefined);
    setAuth({ emailVerified: false }, false);
    await render(<ProfileScreen />);

    await fireEvent.press(screen.getByTestId('profile-banner-verify'));

    await waitFor(() => expect(refreshUserMock).toHaveBeenCalledTimes(1));
    // Never navigates — user is already verified elsewhere.
    expect(mockNavigate).not.toHaveBeenCalledWith('OtpVerification');
  });
});

// ─────────────────────────────────────────────────────────────
describe('ProfileScreen — premium banner', () => {
  it('premium banner tap shows a "coming soon" alert, does not navigate', async () => {
    const Alert = require('react-native').Alert;
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

    setAuth({ emailVerified: true, isPremium: false }, true);
    await render(<ProfileScreen />);
    await fireEvent.press(screen.getByTestId('profile-banner-premium'));

    expect(alertSpy).toHaveBeenCalled();
    expect(mockNavigate).not.toHaveBeenCalled();
    alertSpy.mockRestore();
  });
});
