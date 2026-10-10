jest.mock('react-native-vector-icons/Feather', () => 'Feather');
jest.mock('react-native-linear-gradient', () => 'LinearGradient');

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ProfileBanner } from '../../../src/components/profile/ProfileBanner';

describe('ProfileBanner — verify variant', () => {
  it('renders the verify copy', async () => {
    await render(<ProfileBanner variant="verify" onPress={() => {}} />);
    expect(screen.getByText('Verify your email')).toBeTruthy();
    expect(screen.getByText(/Unlock interactions/)).toBeTruthy();
  });

  it('calls onPress when tapped', async () => {
    const onPress = jest.fn();
    await render(<ProfileBanner variant="verify" onPress={onPress} />);
    await fireEvent.press(screen.getByTestId('profile-banner-verify'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not call onPress while loading', async () => {
    const onPress = jest.fn();
    await render(
      <ProfileBanner variant="verify" onPress={onPress} loading />,
    );
    await fireEvent.press(screen.getByTestId('profile-banner-verify'));
    expect(onPress).not.toHaveBeenCalled();
  });
});

describe('ProfileBanner — premium variant', () => {
  it('renders the premium copy', async () => {
    await render(<ProfileBanner variant="premium" onPress={() => {}} />);
    expect(screen.getByText('Become a Hamdoo Member')).toBeTruthy();
    expect(screen.getByText(/Premium content/)).toBeTruthy();
  });

  it('calls onPress when tapped', async () => {
    const onPress = jest.fn();
    await render(<ProfileBanner variant="premium" onPress={onPress} />);
    await fireEvent.press(screen.getByTestId('profile-banner-premium'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
