jest.mock('react-native-config', () => ({
  BASE_URL: 'http://test.local',
  TURNSTILE_SITE_KEY: 'test-site-key',
}));

const mockGoBack = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ goBack: mockGoBack, navigate: jest.fn() }),
  useRoute: () => ({ params: { id: 'q1' } }),
}));

jest.mock('../../../../../src/hooks/useAuth', () => ({
  useAuth: () => ({ isScholar: false, user: { id: 'u1' } }),
}));

const mockClose = jest.fn().mockResolvedValue({ success: true });
const mockDelete = jest.fn().mockResolvedValue({ success: true });
const mockReport = jest.fn().mockResolvedValue({ success: true });
const mockRefetch = jest.fn();

let mockQuestionReturn: any = null;
jest.mock('../../../../../src/hooks/qa', () => ({
  useQaQuestion: () => mockQuestionReturn,
  useCloseQuestion: () => ({ mutateAsync: mockClose, isPending: false }),
  useDeleteQuestion: () => ({ mutateAsync: mockDelete, isPending: false }),
  useReportContent: () => ({ mutateAsync: mockReport, isPending: false }),
}));

jest.mock('../../../../../src/components/qa', () => {
  const actual = jest.requireActual('../../../../../src/components/qa');
  return {
    ...actual,
    QaReportDialog: ({ visible }: { visible: boolean }) =>
      visible ? require('react').createElement('Text', null, 'REPORT') : null,
  };
});

import React from 'react';
import { render } from '@testing-library/react-native';
import QaQuestionDetailScreen from '../../../../../src/screens/main/emadrasa/qa/QaQuestionDetailScreen';
import { ApiError } from '../../../../../src/types/api.types';

const answeredQuestion = {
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
  status: 'ANSWERED' as const,
  closedAt: null,
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('QaQuestionDetailScreen', () => {
  it('renders the question and answer for an answered question', async () => {
    mockQuestionReturn = {
      question: answeredQuestion,
      isLoading: false,
      isError: false,
      error: null,
      refetch: mockRefetch,
    };
    const { getByText } = await render(<QaQuestionDetailScreen />);
    expect(
      getByText('Is it permissible to pray while seated?'),
    ).toBeTruthy();
    expect(getByText('Yes, if unable to stand…')).toBeTruthy();
    expect(getByText('Ibn Kathir')).toBeTruthy();
    expect(getByText('ANSWERED')).toBeTruthy();
  });

  it('shows a not-found state when the API returns QUESTION_NOT_FOUND', async () => {
    const err = new ApiError({
      code: 'QUESTION_NOT_FOUND',
      message: 'Not found',
      status: 404,
    });
    mockQuestionReturn = {
      question: null,
      isLoading: false,
      isError: true,
      error: err,
      refetch: mockRefetch,
    };
    const { getByText } = await render(<QaQuestionDetailScreen />);
    expect(getByText('Question not found')).toBeTruthy();
  });

  it('shows the pending-answer card for own unanswered question', async () => {
    mockQuestionReturn = {
      question: {
        ...answeredQuestion,
        status: 'OPEN',
        answeredAt: null,
        answer: null,
        isOwnQuestion: true,
      },
      isLoading: false,
      isError: false,
      error: null,
      refetch: mockRefetch,
    };
    const { getByText } = await render(<QaQuestionDetailScreen />);
    expect(getByText('Your question')).toBeTruthy();
    expect(
      getByText(/A scholar will answer this soon/),
    ).toBeTruthy();
  });

  it('shows a loading spinner while fetching', async () => {
    mockQuestionReturn = {
      question: null,
      isLoading: true,
      isError: false,
      error: null,
      refetch: mockRefetch,
    };
    const { toJSON } = await render(<QaQuestionDetailScreen />);
    expect(toJSON()).toBeTruthy();
  });
});
