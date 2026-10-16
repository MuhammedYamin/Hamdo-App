import { useInfiniteQuery } from '@tanstack/react-query';
import { getMyQuestions } from '../../api/qa';
import type { QaMyQuestionItem } from '../../types/qa.types';
import { qaKeys } from './keys';

const DEFAULT_LIMIT = 20;

interface Options {
  limit?: number;
  enabled?: boolean;
}

/**
 * The current user's own questions, every status.
 *
 * staleTime 30 seconds — this list changes when the user asks, closes,
 * or deletes a question, all of which we already invalidate. Short
 * staleTime keeps the status chips fresh without spamming.
 */
export const useQaMyQuestions = (opts: Options = {}) => {
  const { limit = DEFAULT_LIMIT, enabled = true } = opts;

  const query = useInfiniteQuery({
    queryKey: qaKeys.myQuestions(),
    queryFn: ({ pageParam }) => getMyQuestions({ page: pageParam, limit }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pagination.hasMore ? lastPage.pagination.page + 1 : undefined,
    staleTime: 1000 * 30,
    enabled,
  });

  const items: QaMyQuestionItem[] =
    query.data?.pages.flatMap((p) => p.items) ?? [];

  return {
    items,
    total: query.data?.pages[0]?.pagination.total ?? 0,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isFetchingNextPage: query.isFetchingNextPage,
    hasNextPage: query.hasNextPage,
    fetchNextPage: query.fetchNextPage,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
};
