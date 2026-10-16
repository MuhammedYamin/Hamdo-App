import {
  useMutation,
  useQueryClient,
  type UseMutationResult,
} from '@tanstack/react-query';
import {
  createQaQuestion,
  closeQaQuestion,
  deleteQaQuestion,
  reportQaContent,
} from '../../api/qa';
import type {
  QaCreateRequest,
  QaQuestionSummary,
  QaReportRequest,
  QaSuccessResponse,
} from '../../types/qa.types';
import { qaKeys } from './keys';

// ─────────────────────────────────────────────
// Create
// ─────────────────────────────────────────────

/**
 * Ask a question. On success, invalidates My Questions so the new
 * question appears immediately. The public feed is not invalidated —
 * unanswered questions never appear there.
 */
export const useAskQuestion = (): UseMutationResult<
  QaQuestionSummary,
  Error,
  QaCreateRequest
> => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: QaCreateRequest) => createQaQuestion(body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qaKeys.myQuestions() });
    },
  });
};

// ─────────────────────────────────────────────
// Close
// ─────────────────────────────────────────────

interface CloseVars {
  id: string;
}

/**
 * Close a question — stop accepting answers. Idempotent.
 * Invalidates the detail + my-questions. The public feed isn't touched
 * (closing an answered question doesn't remove it from the feed).
 */
export const useCloseQuestion = (): UseMutationResult<
  QaSuccessResponse,
  Error,
  CloseVars
> => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id }: CloseVars) => closeQaQuestion(id),
    onSuccess: (_data, { id }) => {
      qc.invalidateQueries({ queryKey: qaKeys.question(id) });
      qc.invalidateQueries({ queryKey: qaKeys.myQuestions() });
    },
  });
};

// ─────────────────────────────────────────────
// Delete
// ─────────────────────────────────────────────

interface DeleteVars {
  id: string;
}

/**
 * Hard delete. Only allowed before an answer exists.
 * Removes the detail from cache and invalidates my-questions. Feed isn't
 * affected (only answered questions appear in the feed, and answered
 * questions can't be deleted).
 */
export const useDeleteQuestion = (): UseMutationResult<
  QaSuccessResponse,
  Error,
  DeleteVars
> => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id }: DeleteVars) => deleteQaQuestion(id),
    onSuccess: (_data, { id }) => {
      qc.removeQueries({ queryKey: qaKeys.question(id) });
      qc.invalidateQueries({ queryKey: qaKeys.myQuestions() });
    },
  });
};

// ─────────────────────────────────────────────
// Report
// ─────────────────────────────────────────────

/**
 * Report abuse. No cache invalidation — reports don't change visible
 * content. The backend silently no-ops duplicate reports within 24h.
 */
export const useReportContent = (): UseMutationResult<
  QaSuccessResponse,
  Error,
  QaReportRequest
> => {
  return useMutation({
    mutationFn: (body: QaReportRequest) => reportQaContent(body),
  });
};
