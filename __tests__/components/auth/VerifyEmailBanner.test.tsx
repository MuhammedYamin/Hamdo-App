jest.mock('../../../src/hooks/useAuth', () => ({
  useAuth: jest.fn(),
}));

jest.mock('lucide-react-native', () => ({
  AlertCircle: 'AlertCircle',
  ChevronRight: 'ChevronRight',
}));

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useAuth } from '../../../src/hooks/useAuth';
import { VerifyEmailBanner } from '../../../src/components/auth/VerifyEmailBanner';
import type { User } from '../../../src/types/auth.types';

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;

const baseUser: User = {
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

const setAuth = (overrides: Partial<{
  user: User | null;
  isEmailVerified: boolean;
}>) => {
  mockUseAuth.mockReturnValue({
    status: overrides.user ? 'authenticated' : 'unauthenticated',
    user: overrides.user ?? null,
    isAuthenticated: !!overrides.user,
    isEmailVerified: overrides.isEmailVerified ?? false,
    isScholar: false,
    signIn: jest.fn(),
    signUp: jest.fn(),
    signOut: jest.fn(),
    verifyEmailOtp: jest.fn(),
    resendVerificationOtp: jest.fn(),
    updateProfile: jest.fn(),
    logoutAllDevices: jest.fn(),
    refreshUser: jest.fn(),
  });
};

describe('VerifyEmailBanner', () => {
  it('returns null when there is no user', async () => {
    setAuth({ user: null });
    await render(<VerifyEmailBanner />);
    expect(screen.queryByTestId('verify-email-banner')).toBeNull();
  });

  it('returns null when email is verified', async () => {
    setAuth({ user: { ...baseUser, emailVerified: true }, isEmailVerified: true });
    await render(<VerifyEmailBanner />);
    expect(screen.queryByTestId('verify-email-banner')).toBeNull();
  });

  it('renders the banner when the user is unverified', async () => {
    setAuth({ user: baseUser, isEmailVerified: false });
    await render(<VerifyEmailBanner />);
    expect(screen.getByTestId('verify-email-banner')).toBeTruthy();
    expect(screen.getByText('Verify your email')).toBeTruthy();
    expect(screen.getByText('Unlock likes, bookmarks and more')).toBeTruthy();
  });

  it('calls onPressVerify when tapped', async () => {
    const onPressVerify = jest.fn();
    setAuth({ user: baseUser, isEmailVerified: false });

    await render(<VerifyEmailBanner onPressVerify={onPressVerify} />);
    await fireEvent.press(screen.getByTestId('verify-email-banner'));

    expect(onPressVerify).toHaveBeenCalledTimes(1);
  });

  it('shows a spinner instead of the chevron when loading', async () => {
    setAuth({ user: baseUser, isEmailVerified: false });

    await render(<VerifyEmailBanner isLoading />);

    // Chevron is gone
    expect(screen.queryByTestId('banner-chevron')).toBeNull();
    // Spinner is present
    expect(screen.getByTestId('banner-spinner')).toBeTruthy();
  });

  it('is not pressable while loading', async () => {
    const onPressVerify = jest.fn();
    setAuth({ user: baseUser, isEmailVerified: false });

    await render(
      <VerifyEmailBanner onPressVerify={onPressVerify} isLoading />,
    );
    await fireEvent.press(screen.getByTestId('verify-email-banner'));

    expect(onPressVerify).not.toHaveBeenCalled();
  });
});
