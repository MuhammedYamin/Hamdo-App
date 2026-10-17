import { useMutation, useQueryClient } from '@tanstack/react-query';
import { claimQaQuestion, answerQaQuestion, getScholarQueue } from '../../api/qa';
import { qaKeys } from './keys';
import type { QaAnswerRequest} from '../../types/qa.types';
import { useInfiniteQuery } from '@tanstack/react-query';

export const useQaScholarQueue = () => {
  const query = useInfiniteQuery({
    queryKey: qaKeys.scholarQueue(),
    queryFn: ({ pageParam }) => getScholarQueue({ page: pageParam, limit: 20 }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pagination.hasMore ? lastPage.pagination.page + 1 : undefined,
    staleTime: 1000 * 60 * 2,
  });

  const items = query.data?.pages.flatMap((p) => p.items) ?? [];

  return {
    items,
    isLoading: query.isLoading,
    isFetchingNextPage: query.isFetchingNextPage,
    hasNextPage: query.hasNextPage,
    fetchNextPage: query.fetchNextPage,
    refetch: query.refetch,
    isError: query.isError,
  };
};

export const useClaimQuestion = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => claimQaQuestion(id),
    onSuccess: (data) => {
      // Refresh both the scholar queue (to show the claim badge)
      // and the public feed (if this question somehow got answered).
      qc.invalidateQueries({ queryKey: qaKeys.scholarQueue() });
      qc.invalidateQueries({ queryKey: qaKeys.question(data.id) });
    },
  });
};

export const useAnswerQuestion = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: QaAnswerRequest }) =>
      answerQaQuestion(id, body),
    onSuccess: (data) => {
      // The question is now answered. Invalidate everything related to it.
      qc.invalidateQueries({ queryKey: qaKeys.scholarQueue() });
      qc.invalidateQueries({ queryKey: qaKeys.feed() });
      qc.invalidateQueries({ queryKey: qaKeys.question(data.id) });
      // If the scholar has a "my answers" screen later, we'd invalidate that too.
    },
  });
};
