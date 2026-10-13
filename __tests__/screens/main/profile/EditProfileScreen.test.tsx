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
    })),
  };
});

const mockGoBack = jest.fn();

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ goBack: mockGoBack, navigate: jest.fn() }),
}));

const mockUpdateProfile = jest.fn().mockResolvedValue(undefined);

jest.mock('../../../../src/hooks/useAuth', () => ({
  useAuth: () => ({
    user: {
      id: 'u1',
      email: 'user@example.com',
      name: 'Original Name',
      phone: '+911234567890',
      dob: '1995-08-24',
      gender: 'male' as const,
      bio: 'Original bio',
      emailVerified: true,
      avatarUrl: null,
      provider: 'email' as const,
      isPremium: false,
      role: 'USER' as const,
      scholarStatus: 'NONE' as const,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    },
    updateProfile: mockUpdateProfile,
  }),
}));

import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import EditProfileScreen from '../../../../src/screens/main/profile/EditProfileScreen';

beforeEach(() => {
  mockGoBack.mockClear();
  mockUpdateProfile.mockClear();
});

describe('EditProfileScreen', () => {
  it('renders user email as a read-only value', async () => {
    const { getByText } = await render(<EditProfileScreen />);
    expect(getByText('user@example.com')).toBeTruthy();
  });

  it('prefills fields from user', async () => {
    const { getByDisplayValue } = await render(<EditProfileScreen />);
    expect(getByDisplayValue('Original Name')).toBeTruthy();
    expect(getByDisplayValue('+911234567890')).toBeTruthy();
    expect(getByDisplayValue('1995-08-24')).toBeTruthy();
    expect(getByDisplayValue('Original bio')).toBeTruthy();
  });

  it('does not call updateProfile when nothing changed', async () => {
    const { getByText } = await render(<EditProfileScreen />);
    await fireEvent.press(getByText('Save'));
    expect(mockUpdateProfile).not.toHaveBeenCalled();
  });

  it('saves only the name when only the name changed', async () => {
    const { getByDisplayValue, getByText } = await render(<EditProfileScreen />);
    await fireEvent.changeText(getByDisplayValue('Original Name'), 'New Name');
    await fireEvent.press(getByText('Save'));

    await waitFor(() => {
      expect(mockUpdateProfile).toHaveBeenCalledWith({ name: 'New Name' });
    });
    expect(mockGoBack).toHaveBeenCalled();
  });

  it('sends null for a cleared phone', async () => {
    const { getByDisplayValue, getByText } = await render(<EditProfileScreen />);
    await fireEvent.changeText(getByDisplayValue('+911234567890'), '');
    await fireEvent.press(getByText('Save'));

    await waitFor(() => {
      expect(mockUpdateProfile).toHaveBeenCalledWith({ phone: null });
    });
  });

  it('does not call updateProfile when name is too short', async () => {
    const { getByDisplayValue, getByText } = await render(<EditProfileScreen />);
    await fireEvent.changeText(getByDisplayValue('Original Name'), 'A');
    await fireEvent.press(getByText('Save'));
    expect(mockUpdateProfile).not.toHaveBeenCalled();
  });

  it('toggles gender off when the active chip is tapped twice', async () => {
    const { getByText } = await render(<EditProfileScreen />);
    await fireEvent.press(getByText('Male'));
    await fireEvent.press(getByText('Save'));
    await waitFor(() => {
      expect(mockUpdateProfile).toHaveBeenCalledWith({ gender: null });
    });
  });

  it('caps bio at 200 chars', async () => {
    const { getByDisplayValue } = await render(<EditProfileScreen />);
    await fireEvent.changeText(getByDisplayValue('Original bio'), 'x'.repeat(250));
    expect(getByDisplayValue('x'.repeat(200))).toBeTruthy();
  });
});
