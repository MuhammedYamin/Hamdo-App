jest.mock('react-native-config', () => ({
  BASE_URL: 'http://test.local',
  TURNSTILE_SITE_KEY: 'test-site-key',
}));

jest.mock('../../../src/api/qa');
import * as qaApi from '../../../src/api/qa';

import { act } from '@testing-library/react-native';
import {
  useAskQuestion,
  useCloseQuestion,
  useDeleteQuestion,
  useReportContent,
} from '../../../src/hooks/qa/useQaMutations';
import { qaKeys } from '../../../src/hooks/qa/keys';
import { renderQaHook } from '../../../src/test-utils/qa';

const mockQaApi = qaApi as jest.Mocked<typeof qaApi>;

const summary = {
  id: 'q1',
  askerAlias: 'Talib #482193',
  body: 'x',
  createdAt: '2026-10-16T10:00:00.000Z',
  answeredAt: null,
  answer: null,
  isOwnQuestion: true,
};

beforeEach(() => {
  jest.clearAllMocks();
});

// ─────────────────────────────────────────────
describe('useAskQuestion', () => {
  it('calls the API and invalidates my-questions', async () => {
    mockQaApi.createQaQuestion.mockResolvedValueOnce(summary);

    const { result, client } = await renderQaHook(() => useAskQuestion());
    const invalidateSpy = jest.spyOn(client, 'invalidateQueries');

    await act(async () => {
      await result.current.mutateAsync({ body: 'What is the ruling…' });
    });

    expect(mockQaApi.createQaQuestion).toHaveBeenCalledWith({
      body: 'What is the ruling…',
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: qaKeys.myQuestions(),
    });
  });

  it('surfaces a RATE_LIMITED error', async () => {
    const err = Object.assign(new Error('Too many'), {
      code: 'RATE_LIMITED',
      status: 429,
    });
    mockQaApi.createQaQuestion.mockRejectedValueOnce(err);

    const { result } = await renderQaHook(() => useAskQuestion());

    await expect(
      result.current.mutateAsync({ body: 'x' }),
    ).rejects.toMatchObject({ code: 'RATE_LIMITED' });
  });
});

// ─────────────────────────────────────────────
describe('useCloseQuestion', () => {
  it('calls closeQaQuestion and invalidates the detail + my-questions', async () => {
    mockQaApi.closeQaQuestion.mockResolvedValueOnce({ success: true });

    const { result, client } = await renderQaHook(() => useCloseQuestion());
    const invalidateSpy = jest.spyOn(client, 'invalidateQueries');

    await act(async () => {
      await result.current.mutateAsync({ id: 'q1' });
    });

    expect(mockQaApi.closeQaQuestion).toHaveBeenCalledWith('q1');
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: qaKeys.question('q1'),
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: qaKeys.myQuestions(),
    });
  });
});

// ─────────────────────────────────────────────
describe('useDeleteQuestion', () => {
  it('removes the cached detail and invalidates my-questions', async () => {
    mockQaApi.deleteQaQuestion.mockResolvedValueOnce({ success: true });

    const { result, client } = await renderQaHook(() => useDeleteQuestion());
    const removeSpy = jest.spyOn(client, 'removeQueries');
    const invalidateSpy = jest.spyOn(client, 'invalidateQueries');

    await act(async () => {
      await result.current.mutateAsync({ id: 'q1' });
    });

    expect(mockQaApi.deleteQaQuestion).toHaveBeenCalledWith('q1');
    expect(removeSpy).toHaveBeenCalledWith({
      queryKey: qaKeys.question('q1'),
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: qaKeys.myQuestions(),
    });
  });
});

// ─────────────────────────────────────────────
describe('useReportContent', () => {
  it('posts the report body', async () => {
    mockQaApi.reportQaContent.mockResolvedValueOnce({ success: true });

    const { result } = await renderQaHook(() => useReportContent());

    await act(async () => {
      await result.current.mutateAsync({
        targetType: 'PUBLIC_QUESTION',
        targetId: 'q1',
        reason: 'SPAM',
      });
    });

    expect(mockQaApi.reportQaContent).toHaveBeenCalledWith({
      targetType: 'PUBLIC_QUESTION',
      targetId: 'q1',
      reason: 'SPAM',
    });
  });
});
