import { useQuery } from '@tanstack/react-query';
import { getQaQuestion } from '../../api/qa';
import type { QaQuestionDetail } from '../../types/qa.types';
import { qaKeys } from './keys';

export const useQaQuestion = (id: string, opts: { enabled?: boolean } = {}) => {
  const { enabled = true } = opts;

  const query = useQuery<QaQuestionDetail, Error>({
    queryKey: qaKeys.question(id),
    queryFn: () => getQaQuestion(id),
    staleTime: 1000 * 15,
    enabled: enabled && !!id,
    // Poll every 10 seconds if waiting or claimed
    refetchInterval: (query) => {
      const data = query.state.data;
      if (data && (data.status === 'OPEN' || data.status === 'CLAIMED')) {
        return 10000;
      }
      return false; // Stop polling once ANSWERED or CLOSED
    },
  });

  return {
    question: query.data ?? null,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
};
