/**
 * Khatam Journey — cross-device Qur'an completion tracking.
 * Matches the backend API reference (v1, Oct 2026).
 *
 * Field semantics (from backend doc):
 *   targetJuz     — 30 | 60 | 90. Total juz in this khatam.
 *   targetDays    — 30 | 60 | 90. User's deadline.
 *   completedJuz  — cumulative across all cycles. 0…targetJuz.
 *   currentJuz    — position within the CURRENT cycle. 1…30. Never cumulative.
 *   lastPage      — Madani Mushaf page 1…604. Optional resume point.
 *   completedAt   — null while active, ISO once finished.
 */

export type KhatamTargetJuz = 30 | 60 | 90;
export type KhatamTargetDays = 30 | 60 | 90;

export type Khatam = {
  id: string;
  targetJuz: KhatamTargetJuz;
  targetDays: KhatamTargetDays;
  startedAt: string;          // ISO
  completedAt: string | null;
  completedJuz: number;
  currentJuz: number;
  lastPage: number | null;
  createdAt: string;
  updatedAt: string;
};

export type StartKhatamRequest = {
  targetJuz: KhatamTargetJuz;
  targetDays: KhatamTargetDays;
};

export type UpdateKhatamProgressRequest = {
  completedJuz?: number;
  currentJuz?: number;
  lastPage?: number;
};

/**
 * Local-only: what the app tracks on-device between backend syncs.
 * Stored in MMKV. Used for offline resume + merge reconciliation.
 * Never sent to the backend as-is — see services/profile/khatamMerge.ts.
 */
export type LocalKhatamProgress = {
  completedJuz: number;
  currentJuz: number;
  lastPage: number | null;
  lastSyncedAt: string;       // ISO — when we last heard from the backend
};
