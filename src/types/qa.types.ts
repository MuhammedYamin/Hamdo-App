/**
 * Ask Moulana (Qa) — types mirroring the backend API reference.
 *
 * Anonymity model: the backend never serializes the asker's real identity.
 * Every response carries `askerAlias` (e.g. "Talib #482193") and, when the
 * viewer is the asker, `isOwnQuestion: true`. Screens must render the alias
 * literally — never try to look up a user by id.
 *
 * Aliases are globally unique per question and are never reused. Two
 * questions asked by the same person have different aliases and cannot be
 * correlated by any client.
 */

// ─────────────────────────────────────────────
// Primitives
// ─────────────────────────────────────────────

export type QaStatus = 'OPEN' | 'CLAIMED' | 'ANSWERED' | 'CLOSED';

export type QaScholar = {
  id: string;
  name: string;
  avatarUrl: string | null;
  isVerified: boolean;
};

export type QaAnswer = {
  id: string;
  body: string;
  scholar: QaScholar;
  createdAt: string; // ISO
  updatedAt: string; // ISO
};

// ─────────────────────────────────────────────
// Question shapes
// ─────────────────────────────────────────────

/** Returned by the public feed, search, and after creating/answering. */
export type QaQuestionSummary = {
  id: string;
  askerAlias: string;
  body: string;
  createdAt: string;
  answeredAt: string | null;
  answer: QaAnswer | null;
  isOwnQuestion: boolean;
};

/** Single question view — adds status + closedAt + claimedAt. */
export type QaQuestionDetail = QaQuestionSummary & {
  status: QaStatus;
  closedAt: string | null;
  claimedAt: string | null; // <-- Add this line
};

/** Row shape for GET /api/qa/my-questions. */
export type QaMyQuestionItem = {
  id: string;
  askerAlias: string;
  body: string;
  status: QaStatus;
  createdAt: string;
  answeredAt: string | null;
  answerScholarName: string | null;
  answerBody: string | null;
};

/** Row shape for GET /api/qa/scholar/queue. */
export type QaScholarQueueItem = {
  id: string;
  askerAlias: string;
  body: string;
  createdAt: string;
  claimedByMe: boolean;
  claimExpiresAt: string | null;
};

// ─────────────────────────────────────────────
// Pagination + envelopes
// ─────────────────────────────────────────────

export type QaPagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
};

export type QaFeedResponse = {
  items: QaQuestionSummary[];
  pagination: QaPagination;
};

export type QaMyQuestionsResponse = {
  items: QaMyQuestionItem[];
  pagination: QaPagination;
};

export type QaScholarQueueResponse = {
  items: QaScholarQueueItem[];
  pagination: QaPagination;
};

// ─────────────────────────────────────────────
// Request bodies
// ─────────────────────────────────────────────

export type QaCreateRequest = { body: string };
export type QaAnswerRequest = { body: string };

export type QaHeartbeatResponse = { expiresAt: string };
export type QaSuccessResponse = { success: true };

// ─────────────────────────────────────────────
// Reports
// ─────────────────────────────────────────────

export type QaReportTargetType =
  | 'PUBLIC_QUESTION'
  | 'PUBLIC_ANSWER'
  | 'PRIVATE_MESSAGE';

export type QaReportReason =
  | 'SPAM'
  | 'ABUSE'
  | 'OFF_TOPIC'
  | 'PII'
  | 'OTHER';

export type QaReportRequest = {
  targetType: QaReportTargetType;
  targetId: string;
  reason: QaReportReason;
  /** Optional free-text, max 2000 chars. */
  notes?: string;
};

// ─────────────────────────────────────────────
// Error codes this feature can surface
// Screens should switch on these, never parse the message.
// ─────────────────────────────────────────────

export type QaErrorCode =
  | 'MISSING_TOKEN'
  | 'EMAIL_NOT_VERIFIED'
  | 'INSUFFICIENT_ROLE'
  | 'VALIDATION_ERROR'
  | 'INVALID_INPUT'
  | 'NOT_YOUR_QUESTION'
  | 'QUESTION_NOT_CLAIMED_BY_YOU'
  | 'CANNOT_ANSWER_OWN_QUESTION'
  | 'CANNOT_CLAIM_OWN_QUESTION'
  | 'CANNOT_REPORT_OWN_CONTENT'
  | 'QUESTION_NOT_FOUND'
  | 'QUESTION_NOT_OPEN'
  | 'ALREADY_ANSWERED'
  | 'CANNOT_DELETE_ANSWERED'
  | 'CLAIM_EXPIRED'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR';
