jest.mock('react-native-config', () => ({
  BASE_URL: 'http://test.local',
  TURNSTILE_SITE_KEY: 'test-site-key',
}));

jest.mock('react-native-mmkv', () => {
  const store: Record<string, unknown> = {};
  return {
    MMKV: jest.fn().mockImplementation(() => ({
      set: (k: string, v: unknown) => { store[k] = v; },
      getString: (k: string) => (typeof store[k] === 'string' ? store[k] : undefined),
      getNumber: (k: string) => (typeof store[k] === 'number' ? store[k] : undefined),
      getBoolean: (k: string) => (typeof store[k] === 'boolean' ? store[k] : undefined),
      getAllKeys: () => Object.keys(store),
      delete: (k: string) => { delete store[k]; },
      __store: store,
    })),
  };
});

const mockGoBack = jest.fn();
const mockNavigate = jest.fn();

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ goBack: mockGoBack, navigate: mockNavigate }),
}));

const mockSignOut = jest.fn().mockResolvedValue(undefined);
const mockLogoutAllDevices = jest.fn().mockResolvedValue(undefined);
const mockResendVerificationOtp = jest.fn().mockResolvedValue(undefined);
const mockRefreshUser = jest.fn().mockResolvedValue(undefined);

jest.mock('../../../../src/hooks/useAuth', () => ({
  useAuth: () => ({
    user: {
      id: 'u1',
      email: 'user@example.com',
      name: 'Test User',
      emailVerified: true,
    },
    isEmailVerified: true,
    signOut: mockSignOut,
    logoutAllDevices: mockLogoutAllDevices,
    resendVerificationOtp: mockResendVerificationOtp,
    refreshUser: mockRefreshUser,
  }),
}));

import React from 'react';
import { MMKV } from 'react-native-mmkv';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import SettingsScreen from '../../../../src/screens/main/profile/SettingsScreen';

const mmkv = new (MMKV as any)();
const store = mmkv.__store as Record<string, unknown>;

beforeEach(() => {
  for (const k of Object.keys(store)) delete store[k];
  mockGoBack.mockClear();
  mockNavigate.mockClear();
  mockSignOut.mockClear();
  mockLogoutAllDevices.mockClear();
});

describe('SettingsScreen', () => {
  it('renders top-level section headers', async () => {
    const { getByText } = await render(<SettingsScreen />);
    expect(getByText('Account')).toBeTruthy();
    expect(getByText('Experience')).toBeTruthy();
    expect(getByText('About')).toBeTruthy();
    expect(getByText('Session')).toBeTruthy();
    expect(getByText('Danger Zone')).toBeTruthy();
  });

  it('navigates to EditProfile', async () => {
    const { getByText } = await render(<SettingsScreen />);
    await fireEvent.press(getByText('Edit Profile'));
    expect(mockNavigate).toHaveBeenCalledWith('EditProfile');
  });

  it('hides the verify-email row when already verified', async () => {
    const { queryByText } = await render(<SettingsScreen />);
    expect(queryByText('Verify Email')).toBeNull();
  });

  it('expands theme picker and persists selection', async () => {
    const { getByText } = await render(<SettingsScreen />);
    await fireEvent.press(getByText('Theme'));
    await fireEvent.press(getByText('Dark'));
    expect(store.pref_app_theme_v1).toBe('dark');
  });

  it('opens and cancels the sign-out dialog', async () => {
    const { getByText, queryByText } = await render(<SettingsScreen />);
    await fireEvent.press(getByText('Sign Out'));
    expect(queryByText('Sign out?')).toBeTruthy();
    await fireEvent.press(getByText('Cancel'));
    expect(queryByText('Sign out?')).toBeNull();
  });

  it('calls signOut when confirming sign-out', async () => {
    const { getByText } = await render(<SettingsScreen />);
    await fireEvent.press(getByText('Sign Out'));
    await fireEvent.press(getByText('Sign out'));
    await waitFor(() => expect(mockSignOut).toHaveBeenCalled());
  });

  it('calls logoutAllDevices when confirming logout-all', async () => {
    const { getByText } = await render(<SettingsScreen />);
    await fireEvent.press(getByText('Log Out of All Devices'));
    await fireEvent.press(getByText('Log out all'));
    await waitFor(() => expect(mockLogoutAllDevices).toHaveBeenCalled());
  });

  it('requires two steps to delete account', async () => {
    const { getByText, queryByText } = await render(<SettingsScreen />);
    await fireEvent.press(getByText('Delete Account'));
    expect(queryByText('Delete your account?')).toBeTruthy();
    await fireEvent.press(getByText('Continue'));
    expect(queryByText('Are you absolutely sure?')).toBeTruthy();
  });
});
