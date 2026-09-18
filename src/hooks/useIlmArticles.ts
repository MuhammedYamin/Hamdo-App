import { useQuery } from '@tanstack/react-query';
import { getIlmArticles } from '../services/ilmApi';
import type { PaginatedArticles } from '../types/ilm.types';

interface Options {
  page?: number;
  limit?: number;
  category?: string;
  enabled?: boolean;
}

export const useIlmArticles = (opts: Options = {}) => {
  const { page = 1, limit = 10, category, enabled = true } = opts;

  const query = useQuery<PaginatedArticles, Error>({
    queryKey: ['ilm', 'articles', { page, limit, category }],
    queryFn: ({ signal }) =>
      getIlmArticles({ page, limit, category }, signal),
    staleTime: 1000 * 60 * 5, // 5 minutes
    enabled,
  });

  return {
    articles: query.data?.articles ?? [],
    pagination: query.data?.pagination,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
};
