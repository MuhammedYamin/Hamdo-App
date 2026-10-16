jest.mock('react-native-config', () => ({
  BASE_URL: 'http://test.local',
  TURNSTILE_SITE_KEY: 'test-site-key',
}));

jest.mock('react-native-mmkv', () => {
  const store: Record<string, unknown> = {};
  return {
    MMKV: jest.fn().mockImplementation(() => ({
      set: (k: string, v: unknown) => {
        store[k] = v;
      },
      getString: (k: string) =>
        typeof store[k] === 'string' ? store[k] : undefined,
      getNumber: (k: string) =>
        typeof store[k] === 'number' ? store[k] : undefined,
      getBoolean: (k: string) =>
        typeof store[k] === 'boolean' ? store[k] : undefined,
      getAllKeys: () => Object.keys(store),
      delete: (k: string) => {
        delete store[k];
      },
    })),
  };
});

const mockNavigate = jest.fn();
const mockGoBack = jest.fn();

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate, goBack: mockGoBack }),
}));

jest.mock('../../../../../src/hooks/qa', () => ({
  useQaFeed: jest.fn(),
  useQaSearch: jest.fn(),
  useQaMyQuestions: jest.fn(),
  useDebouncedValue: <T,>(v: T) => v,
}));

import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import QaHomeScreen from '../../../../../src/screens/main/emadrasa/qa/QaHomeScreen';
import * as qaHooks from '../../../../../src/hooks/qa';

const mockedHooks = qaHooks as jest.Mocked<typeof qaHooks>;

const feedShape = {
  items: [
    {
      id: 'q1',
      askerAlias: 'Talib #482193',
      body: 'Is it permissible to pray while seated?',
      createdAt: '2026-10-16T10:00:00.000Z',
      answeredAt: '2026-10-16T14:30:00.000Z',
      answer: {
        id: 'a1',
        body: 'Yes, if unable to stand…',
        scholar: {
          id: 's1',
          name: 'Ibn Kathir',
          avatarUrl: null,
          isVerified: true,
        },
        createdAt: '2026-10-16T14:30:00.000Z',
        updatedAt: '2026-10-16T14:30:00.000Z',
      },
      isOwnQuestion: false,
    },
  ],
  total: 1,
  isLoading: false,
  isFetching: false,
  isFetchingNextPage: false,
  hasNextPage: false,
  fetchNextPage: jest.fn(),
  isError: false,
  error: null,
  refetch: jest.fn().mockResolvedValue(undefined),
};

const mineShape = {
  items: [
    {
      id: 'q1',
      askerAlias: 'Talib #482193',
      body: 'Is it permissible to pray while seated?',
      status: 'ANSWERED' as const,
      createdAt: '2026-10-16T10:00:00.000Z',
      answeredAt: '2026-10-16T14:30:00.000Z',
      answerScholarName: 'Ibn Kathir',
      answerBody: 'Yes…',
    },
  ],
  total: 1,
  isLoading: false,
  isFetching: false,
  isFetchingNextPage: false,
  hasNextPage: false,
  fetchNextPage: jest.fn(),
  isError: false,
  error: null,
  refetch: jest.fn().mockResolvedValue(undefined),
};

beforeEach(() => {
  jest.clearAllMocks();
  mockedHooks.useQaFeed.mockReturnValue(feedShape as any);
  mockedHooks.useQaSearch.mockReturnValue({ ...feedShape, isSearching: false } as any);
  mockedHooks.useQaMyQuestions.mockReturnValue(mineShape as any);
});

describe('QaHomeScreen', () => {
  it('renders the header, segments, search bar and feed on first paint', async () => {
    const { getByText, getByPlaceholderText } = await render(<QaHomeScreen />);
    expect(getByText('Ask Moulana')).toBeTruthy();
    expect(getByText('Feed')).toBeTruthy();
    expect(getByText('My Questions')).toBeTruthy();
    expect(getByPlaceholderText('Search questions & answers…')).toBeTruthy();
    expect(
      getByText('Is it permissible to pray while seated?'),
    ).toBeTruthy();
  });

  it('navigates to detail when a feed card is tapped', async () => {
    const { getByText } = await render(<QaHomeScreen />);
    await fireEvent.press(
      getByText('Is it permissible to pray while seated?'),
    );
    expect(mockNavigate).toHaveBeenCalledWith('QaQuestionDetail', {
      id: 'q1',
    });
  });

  it('navigates to QaAsk when the FAB is tapped', async () => {
    const { getByText } = await render(<QaHomeScreen />);
    await fireEvent.press(getByText('Ask a question'));
    expect(mockNavigate).toHaveBeenCalledWith('QaAsk');
  });

  it('switches to My Questions segment and hides the search bar', async () => {
    const { getByText, queryByPlaceholderText } = await render(
      <QaHomeScreen />,
    );
    await fireEvent.press(getByText('My Questions'));
    expect(queryByPlaceholderText('Search questions & answers…')).toBeNull();
    expect(getByText('Your question')).toBeTruthy();
    expect(getByText('ANSWERED')).toBeTruthy();
  });

});
