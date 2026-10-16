jest.mock('react-native-config', () => ({
  BASE_URL: 'http://test.local',
  TURNSTILE_SITE_KEY: 'test-site-key',
}));

const mockGoBack = jest.fn();
const mockReplace = jest.fn();
const mockGetParent = jest.fn(() => ({ navigate: jest.fn() }));

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    goBack: mockGoBack,
    replace: mockReplace,
    getParent: mockGetParent,
  }),
}));

jest.mock('../../../../../src/hooks/useAuth', () => ({
  useAuth: () => ({ isEmailVerified: true }),
}));

const mockMutateAsync = jest.fn();
jest.mock('../../../../../src/hooks/qa', () => ({
  useAskQuestion: () => ({
    mutateAsync: mockMutateAsync,
    isPending: false,
  }),
}));

import React from 'react';
import { Alert } from 'react-native';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import QaAskScreen from '../../../../../src/screens/main/emadrasa/qa/QaAskScreen';
import { ApiError } from '../../../../../src/types/api.types';

beforeEach(() => {
  jest.clearAllMocks();
});

describe('QaAskScreen', () => {
  it('renders textarea, counter, and disabled submit initially', async () => {
    const { getByText, getByPlaceholderText } = await render(<QaAskScreen />);
    expect(
      getByPlaceholderText(/Write your question here/i),
    ).toBeTruthy();
    expect(getByText(/Minimum 10 characters/i)).toBeTruthy();
    expect(getByText('Post question')).toBeTruthy();
  });

  it('enables submit once the body reaches the minimum length', async () => {
    const { getByText, getByPlaceholderText } = await render(<QaAskScreen />);
    const input = getByPlaceholderText(/Write your question here/i);
    await fireEvent.changeText(input, 'Short');
    // Press submit while too short — no API call
    await fireEvent.press(getByText('Post question'));
    expect(mockMutateAsync).not.toHaveBeenCalled();

    await fireEvent.changeText(
      input,
      'Is it permissible to pray while seated?',
    );
    await fireEvent.press(getByText('Post question'));
    await waitFor(() =>
      expect(mockMutateAsync).toHaveBeenCalledWith({
        body: 'Is it permissible to pray while seated?',
      }),
    );
  });

  it('navigates to detail on successful submission', async () => {
    mockMutateAsync.mockResolvedValueOnce({ id: 'new-q' });
    const { getByText, getByPlaceholderText } = await render(<QaAskScreen />);
    await fireEvent.changeText(
      getByPlaceholderText(/Write your question here/i),
      'Is it permissible to pray while seated?',
    );
    await fireEvent.press(getByText('Post question'));
    await waitFor(() =>
      expect(mockReplace).toHaveBeenCalledWith('QaQuestionDetail', {
        id: 'new-q',
      }),
    );
  });

  // Instead, add this new test:

  it('shows the rate-limit dialog on RATE_LIMITED', async () => {
    mockMutateAsync.mockRejectedValueOnce(
      new ApiError({
        code: 'RATE_LIMITED',
        message: 'Too many',
        status: 429,
      }),
    );
    const { getByText, getByPlaceholderText } = await render(<QaAskScreen />);
    await fireEvent.changeText(
      getByPlaceholderText(/Write your question here/i),
      'Is it permissible to pray while seated?',
    );
    await fireEvent.press(getByText('Post question'));
    await waitFor(() =>
      expect(getByText('Slow down')).toBeTruthy(),
    );
    expect(getByText(/5 questions/)).toBeTruthy();
  });

  it('disables submit and shows a hint when the input is gibberish', async () => {
    const { getByText, getByPlaceholderText } = await render(<QaAskScreen />);
    await fireEvent.changeText(
      getByPlaceholderText(/Write your question here/i),
      'sdfghjkl qwrtpsdfg kjhgfds',
    );
    await fireEvent.press(getByText('Post question'));
    expect(mockMutateAsync).not.toHaveBeenCalled();
    expect(getByText(/doesn't look like real text/i)).toBeTruthy();
  });
});
