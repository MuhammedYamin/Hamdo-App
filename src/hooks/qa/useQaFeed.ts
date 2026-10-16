import { useInfiniteQuery } from '@tanstack/react-query';
import { getQaFeed } from '../../api/qa';
import type { QaQuestionSummary } from '../../types/qa.types';
import { qaKeys } from './keys';

const DEFAULT_LIMIT = 20;

interface Options {
  limit?: number;
  enabled?: boolean;
}

/**
 * Public feed of answered questions. Infinite-scroll paginated.
 *
 * staleTime 2 minutes: new answers appear via pull-to-refresh or when
 * the user navigates back; we don't hammer the endpoint.
 */
export const useQaFeed = (opts: Options = {}) => {
  const { limit = DEFAULT_LIMIT, enabled = true } = opts;

  const query = useInfiniteQuery({
    queryKey: qaKeys.feed(),
    queryFn: ({ pageParam }) => getQaFeed({ page: pageParam, limit }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pagination.hasMore ? lastPage.pagination.page + 1 : undefined,
    staleTime: 1000 * 60 * 2,
    enabled,
  });

  const items: QaQuestionSummary[] =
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
