import { useQuery } from '@tanstack/react-query';
import { getIlmCategories } from '../services/ilmApi';
import type { CategoriesResponse } from '../types/ilm.types';

export const useIlmCategories = () => {
  const query = useQuery<CategoriesResponse, Error>({
    queryKey: ['ilm', 'categories'],
    queryFn: ({ signal }) => getIlmCategories(signal),
    staleTime: 1000 * 60 * 30, // 30 minutes — categories rarely change
    gcTime: 1000 * 60 * 60 * 24, // 24h in memory
  });

  return {
    categories: query.data?.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
};
