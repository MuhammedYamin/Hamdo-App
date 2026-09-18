import { useQuery } from '@tanstack/react-query';
import { getIlmArticleBySlug } from '../services/ilmApi';
import type { IlmArticleDetail } from '../types/ilm.types';

export const useIlmArticle = (slug: string | null) => {
  const query = useQuery<IlmArticleDetail, Error>({
    queryKey: ['ilm', 'article', slug],
    queryFn: async ({ signal }) => {
      const res = await getIlmArticleBySlug(slug!, signal);
      return res.data;
    },
    enabled: !!slug,
    staleTime: 1000 * 60 * 15,
  });

  return {
    article: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
};
