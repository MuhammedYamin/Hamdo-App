import { useInfiniteQuery } from '@tanstack/react-query';
import { searchQa } from '../../api/qa';
import type { QaQuestionSummary } from '../../types/qa.types';
import { qaKeys } from './keys';

const DEFAULT_LIMIT = 20;
const MIN_QUERY_LENGTH = 3;

interface Options {
  limit?: number;
}

/**
 * Full-text search across question and answer bodies.
 *
 * The caller is expected to pass a debounced query (see useDebouncedValue).
 * The hook itself only gates on length — queries shorter than 3 chars
 * return empty (matches backend behavior).
 *
 * `enabled` is false when q is too short, so React Query doesn't fire a
 * request. When it flips true, the request runs; when q changes, the key
 * changes and a new request fires.
 */
export const useQaSearch = (q: string, opts: Options = {}) => {
  const { limit = DEFAULT_LIMIT } = opts;
  const trimmed = q.trim();
  const canSearch = trimmed.length >= MIN_QUERY_LENGTH;

  const query = useInfiniteQuery({
    queryKey: qaKeys.search(trimmed),
    queryFn: ({ pageParam }) => searchQa(trimmed, { page: pageParam, limit }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pagination.hasMore ? lastPage.pagination.page + 1 : undefined,
    staleTime: 1000 * 60 * 1,
    enabled: canSearch,
  });

  const items: QaQuestionSummary[] =
    query.data?.pages.flatMap((p) => p.items) ?? [];

  return {
    items,
    total: query.data?.pages[0]?.pagination.total ?? 0,
    isSearching: canSearch,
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
