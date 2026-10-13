import { useCallback } from 'react';
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
} from '@tanstack/react-query';

import * as khatamApi from '../api/khatam';
import type {
  Khatam,
  StartKhatamRequest,
  UpdateKhatamProgressRequest,
} from '../types/khatam.types';

/**
 * Centralized query key — one source of truth for the active khatam.
 * Any feature that needs to invalidate or read this should import it.
 */
export const KHATAM_QUERY_KEY = ['khatam', 'active'] as const;

type UseKhatamResult = {
  /** The active khatam, or null if none. */
  activeKhatam: Khatam | null;
  isLoading: boolean;
  isError: boolean;
  /** Force a refetch from the backend. */
  refetch: () => void;
  /** Start a new khatam. Rejects with KHATAM_ALREADY_ACTIVE (409) if one is running. */
  start: UseMutationResult<Khatam, unknown, StartKhatamRequest>;
  /** Patch progress (any subset of completedJuz / currentJuz / lastPage). */
  updateProgress: UseMutationResult<Khatam, unknown, UpdateKhatamProgressRequest>;
  /** Complete the active khatam. Idempotent. */
  complete: UseMutationResult<Khatam, unknown, void>;
};

/**
 * React Query wrapper around the four khatam endpoints.
 *
 * Design notes:
 *   - staleTime 2 minutes: the khatam is not real-time. A user reading a
 *     page and reopening the tab 3 seconds later shouldn't trigger a
 *     network round-trip.
 *   - retry 1: one retry on transient failure.
 *   - All mutations invalidate the same query key, so UI reads from a
 *     single consistent cache. Callers never need to manually update
 *     local state.
 *   - We always send absolute values in updates, never increments.
 *     Two devices incrementing concurrently would lose one — acceptable
 *     for a low-frequency action like "I finished a juz".
 */
export const useKhatam = (): UseKhatamResult => {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: KHATAM_QUERY_KEY,
    queryFn: khatamApi.getActiveKhatam,
    staleTime: 1000 * 60 * 2,
    retry: 1,
  });

  const invalidate = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: KHATAM_QUERY_KEY });
  }, [queryClient]);

  const startMutation = useMutation({
    mutationFn: (body: StartKhatamRequest) => khatamApi.startKhatam(body),
    onSuccess: () => invalidate(),
  });

  const progressMutation = useMutation({
    mutationFn: (body: UpdateKhatamProgressRequest) =>
      khatamApi.updateKhatamProgress(body),
    onSuccess: () => invalidate(),
  });

  const completeMutation = useMutation({
    mutationFn: () => khatamApi.completeKhatam(),
    onSuccess: () => invalidate(),
  });

  const refetch = useCallback(() => {
    query.refetch();
  }, [query]);

  return {
    activeKhatam: query.data ?? null,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch,
    start: startMutation,
    updateProgress: progressMutation,
    complete: completeMutation,
  };
};
