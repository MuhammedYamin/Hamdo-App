import { client } from './client';
import type {
  QaAnswerRequest,
  QaCreateRequest,
  QaFeedResponse,
  QaHeartbeatResponse,
  QaMyQuestionsResponse,
  QaQuestionDetail,
  QaQuestionSummary,
  QaReportRequest,
  QaScholarQueueResponse,
  QaSuccessResponse,
} from '../types/qa.types';

/**
 * Ask Moulana (Qa) — HTTP layer.
 *
 * Auth is attached automatically by `client.ts`. Envelope unwrap is
 * automatic. Every function returns the payload directly (no `.data`
 * indirection at the call site).
 *
 * Errors arrive as `ApiError` with `.code`, `.status`, `.message`, and
 * optionally `.issues`. Never parse the message; switch on the code.
 *
 * Rate limit surface (enforced by the backend):
 *   - 5 questions / 24h per user
 *   - 10 questions / hour per IP
 *   - 10 reports / hour per IP
 * Both are surfaced as `RATE_LIMITED` (429).
 */

// ─────────────────────────────────────────────
// Reads (auth optional)
// ─────────────────────────────────────────────

/** Public feed of ANSWERED questions, sorted by most-recently answered. */
export const getQaFeed = async (
  params: { page?: number; limit?: number } = {},
): Promise<QaFeedResponse> => {
  const res = await client.get<QaFeedResponse>('/api/qa/questions', { params });
  return res.data;
};

/**
 * Full-text search over question AND answer bodies.
 * Minimum useful query length is 3 characters — shorter returns empty.
 */
export const searchQa = async (
  q: string,
  params: { page?: number; limit?: number } = {},
): Promise<QaFeedResponse> => {
  const res = await client.get<QaFeedResponse>('/api/qa/questions/search', {
    params: { q, ...params },
  });
  return res.data;
};

/**
 * Single question detail. Unanswered (OPEN/CLAIMED) questions are visible
 * only to the asker — everyone else gets QUESTION_NOT_FOUND (404).
 */
export const getQaQuestion = async (id: string): Promise<QaQuestionDetail> => {
  const res = await client.get<QaQuestionDetail>(
    `/api/qa/questions/${encodeURIComponent(id)}`,
  );
  return res.data;
};

// ─────────────────────────────────────────────
// Asker actions (auth + verified email)
// ─────────────────────────────────────────────

/** Rate limited: 5 / 24h per user, 10 / hour per IP. */
export const createQaQuestion = async (
  body: QaCreateRequest,
): Promise<QaQuestionSummary> => {
  const res = await client.post<QaQuestionSummary>('/api/qa/questions', body);
  return res.data;
};

export const getMyQuestions = async (
  params: { page?: number; limit?: number } = {},
): Promise<QaMyQuestionsResponse> => {
  const res = await client.get<QaMyQuestionsResponse>('/api/qa/my-questions', {
    params,
  });
  return res.data;
};

/** Idempotent — closing an already-answered question is a no-op success. */
export const closeQaQuestion = async (
  id: string,
): Promise<QaSuccessResponse> => {
  const res = await client.post<QaSuccessResponse>(
    `/api/qa/questions/${encodeURIComponent(id)}/close`,
  );
  return res.data;
};

/**
 * Hard delete. Only allowed before any answer exists. Once answered,
 * use closeQaQuestion instead (otherwise CANNOT_DELETE_ANSWERED 409).
 */
export const deleteQaQuestion = async (
  id: string,
): Promise<QaSuccessResponse> => {
  const res = await client.delete<QaSuccessResponse>(
    `/api/qa/questions/${encodeURIComponent(id)}`,
  );
  return res.data;
};

// ─────────────────────────────────────────────
// Scholar actions (auth + verified + role=SCHOLAR)
// Built now, wired to UI in a later phase.
// ─────────────────────────────────────────────

export const getScholarQueue = async (
  params: { page?: number; limit?: number } = {},
): Promise<QaScholarQueueResponse> => {
  const res = await client.get<QaScholarQueueResponse>(
    '/api/qa/scholar/queue',
    { params },
  );
  return res.data;
};

/**
 * Advisory claim. Auto-expires after 15 min of inactivity. Not a lock —
 * any scholar (including the claimant) can still submit an answer.
 */
export const claimQaQuestion = async (
  id: string,
): Promise<QaQuestionSummary> => {
  const res = await client.post<QaQuestionSummary>(
    `/api/qa/questions/${encodeURIComponent(id)}/claim`,
  );
  return res.data;
};

/**
 * Renew an active claim while the answer composer is open. Call every
 * 5 minutes. If it returns QUESTION_NOT_CLAIMED_BY_YOU, keep the composer
 * open — the scholar can still submit and win the race.
 */
export const heartbeatQaClaim = async (
  id: string,
): Promise<QaHeartbeatResponse> => {
  const res = await client.post<QaHeartbeatResponse>(
    `/api/qa/questions/${encodeURIComponent(id)}/heartbeat`,
  );
  return res.data;
};

/**
 * First complete answer wins. No claim required to submit.
 * If another scholar submitted first, this returns ALREADY_ANSWERED (409).
 */
export const answerQaQuestion = async (
  id: string,
  body: QaAnswerRequest,
): Promise<QaQuestionSummary> => {
  const res = await client.post<QaQuestionSummary>(
    `/api/qa/questions/${encodeURIComponent(id)}/answer`,
    body,
  );
  return res.data;
};

// ─────────────────────────────────────────────
// Reports (auth + verified email)
// ─────────────────────────────────────────────

/**
 * Rate limited: 10 / hour per IP. Duplicate reports (same user, same
 * target, within 24h) are silent no-ops on the backend.
 */
export const reportQaContent = async (
  body: QaReportRequest,
): Promise<QaSuccessResponse> => {
  const res = await client.post<QaSuccessResponse>('/api/qa/reports', body);
  return res.data;
};

export const releaseQaClaim = async (id: string): Promise<{ released: boolean }> => {
  const res = await client.delete<{ released: boolean }>(
    `/api/qa/questions/${encodeURIComponent(id)}/claim`
  );
  return res.data;
};

// ─────────────────────────────────────────────
// Namespace export
// ─────────────────────────────────────────────

export const qaApi = {
  getQaFeed,
  searchQa,
  getQaQuestion,
  createQaQuestion,
  getMyQuestions,
  closeQaQuestion,
  deleteQaQuestion,
  getScholarQueue,
  claimQaQuestion,
  heartbeatQaClaim,
  answerQaQuestion,
  reportQaContent,
  releaseQaClaim,
} as const;
