jest.mock('react-native-config', () => ({
  BASE_URL: 'http://test.local',
  TURNSTILE_SITE_KEY: 'test-site-key',
}));

jest.mock('../../../src/api/qa');
import * as qaApi from '../../../src/api/qa';

import { waitFor } from '@testing-library/react-native';
import { useQaFeed } from '../../../src/hooks/qa/useQaFeed';
import { useQaSearch } from '../../../src/hooks/qa/useQaSearch';
import { useQaQuestion } from '../../../src/hooks/qa/useQaQuestion';
import { useQaMyQuestions } from '../../../src/hooks/qa/useQaMyQuestions';
import { renderQaHook } from '../../../src/test-utils/qa';
import type {
  QaFeedResponse,
  QaQuestionDetail,
  QaMyQuestionsResponse,
} from '../../../src/types/qa.types';

const mockQaApi = qaApi as jest.Mocked<typeof qaApi>;

/** Give React Query a beat to settle microtasks. */
const flush = () =>
  new Promise<void>((resolve) => {
    setTimeout(() => resolve(), 30);
  });

const p1 = {
  page: 1,
  limit: 20,
  total: 42,
  totalPages: 3,
  hasMore: true,
};
const p2 = { ...p1, page: 2, hasMore: false };

const summary = {
  id: 'q1',
  askerAlias: 'Talib #482193',
  body: 'Is it permissible to pray while seated?',
  createdAt: '2026-10-16T10:00:00.000Z',
  answeredAt: '2026-10-16T14:30:00.000Z',
  answer: null,
  isOwnQuestion: false,
};

const feedResponse: QaFeedResponse = { items: [summary], pagination: p1 };
const feedResponse2: QaFeedResponse = {
  items: [{ ...summary, id: 'q2' }],
  pagination: p2,
};

const detail: QaQuestionDetail = {
  ...summary,
  status: 'ANSWERED',
  closedAt: null,
  claimedAt: null,
};

const mineResponse: QaMyQuestionsResponse = {
  items: [
    {
      id: 'q1',
      askerAlias: 'Talib #482193',
      body: '…',
      status: 'ANSWERED',
      createdAt: '2026-10-16T10:00:00.000Z',
      answeredAt: '2026-10-16T14:30:00.000Z',
      answerScholarName: 'Scholar Name',
      answerBody: 'Yes, if unable…',
    },
  ],
  pagination: p1,
};

beforeEach(() => {
  jest.clearAllMocks();
});

// ─────────────────────────────────────────────
describe('useQaFeed', () => {
  it('returns items and pagination from the first page', async () => {
    mockQaApi.getQaFeed.mockResolvedValueOnce(feedResponse);

    const { result } = await renderQaHook(() => useQaFeed());

    await waitFor(() => expect(result.current.items).toHaveLength(1));
    expect(result.current.total).toBe(42);
    expect(result.current.hasNextPage).toBe(true);
    expect(result.current.isError).toBe(false);
  });

  it('stops fetching when hasMore is false', async () => {
    mockQaApi.getQaFeed.mockResolvedValueOnce(feedResponse2);

    const { result } = await renderQaHook(() => useQaFeed());

    await waitFor(() => expect(result.current.items).toHaveLength(1));
    expect(result.current.hasNextPage).toBe(false);
  });
});

// ─────────────────────────────────────────────
describe('useQaSearch', () => {
  it('does not fire when the query is shorter than 3 chars', async () => {
    const { result } = await renderQaHook(() => useQaSearch('ab'));

    await flush();
    expect(mockQaApi.searchQa).not.toHaveBeenCalled();
    expect(result.current.isSearching).toBe(false);
    expect(result.current.items).toEqual([]);
  });

  it('fires when the query reaches 3 chars', async () => {
    mockQaApi.searchQa.mockResolvedValueOnce(feedResponse);

    const { result } = await renderQaHook(() => useQaSearch('prayer'));

    await waitFor(() => expect(result.current.items).toHaveLength(1));
    expect(mockQaApi.searchQa).toHaveBeenCalledWith('prayer', {
      page: 1,
      limit: 20,
    });
    expect(result.current.isSearching).toBe(true);
  });

  it('trims whitespace before checking length', async () => {
    const { result } = await renderQaHook(() => useQaSearch('  ab  '));

    await flush();
    expect(mockQaApi.searchQa).not.toHaveBeenCalled();
    expect(result.current.isSearching).toBe(false);
  });
});

// ─────────────────────────────────────────────
describe('useQaQuestion', () => {
  it('returns the detail when the query succeeds', async () => {
    mockQaApi.getQaQuestion.mockResolvedValueOnce(detail);

    const { result } = await renderQaHook(() => useQaQuestion('q1'));

    await waitFor(() => expect(result.current.question).not.toBeNull());
    expect(result.current.question?.status).toBe('ANSWERED');
    expect(mockQaApi.getQaQuestion).toHaveBeenCalledWith('q1');
  });

  it('does not fire when enabled is false', async () => {
    const { result } = await renderQaHook(() =>
      useQaQuestion('q1', { enabled: false }),
    );

    await flush();
    expect(mockQaApi.getQaQuestion).not.toHaveBeenCalled();
    expect(result.current.question).toBeNull();
  });

  it('surfaces a not-found error', async () => {
    const err = Object.assign(new Error('Question not found'), {
      code: 'QUESTION_NOT_FOUND',
      status: 404,
    });
    mockQaApi.getQaQuestion.mockRejectedValueOnce(err);

    const { result } = await renderQaHook(() => useQaQuestion('missing'));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.question).toBeNull();
  });
});

// ─────────────────────────────────────────────
describe('useQaMyQuestions', () => {
  it('returns the current user questions', async () => {
    mockQaApi.getMyQuestions.mockResolvedValueOnce(mineResponse);

    const { result } = await renderQaHook(() => useQaMyQuestions());

    await waitFor(() => expect(result.current.items).toHaveLength(1));
    expect(result.current.items[0].status).toBe('ANSWERED');
  });
});
