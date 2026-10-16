import { useQuery } from '@tanstack/react-query';
import { getQaQuestion } from '../../api/qa';
import type { QaQuestionDetail } from '../../types/qa.types';
import { qaKeys } from './keys';

interface Options {
  enabled?: boolean;
}

/**
 * Single question detail. Unanswered questions are only visible to the
 * asker; everyone else gets QUESTION_NOT_FOUND (404) — surfaced as an
 * error the screen can render as "not found".
 */
export const useQaQuestion = (id: string, opts: Options = {}) => {
  const { enabled = true } = opts;

  const query = useQuery<QaQuestionDetail, Error>({
    queryKey: qaKeys.question(id),
    queryFn: () => getQaQuestion(id),
    staleTime: 1000 * 60 * 1,
    enabled: enabled && !!id,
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
