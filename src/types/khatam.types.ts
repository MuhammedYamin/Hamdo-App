/**
 * Khatam Journey — cross-device Qur'an completion tracking.
 * Matches the backend API reference (v1, Oct 2026).
 *
 * A khatam is always exactly one Qur'an (30 juz). The only user choice is
 * how many days they want to finish it in.
 *
 * Field semantics:
 *   targetJuz     — always 30. Kept in the response for schema stability.
 *   targetDays    — integer 1…3650. The user's deadline.
 *   completedJuz  — 0…30. Cumulative within this single khatam.
 *   currentJuz    — 1…30. Position within this khatam.
 *   lastPage      — Madani Mushaf page 1…604. Optional resume point.
 *   completedAt   — null while active, ISO once finished.
 */

export type KhatamTargetJuz = 30;
export type KhatamTargetDays = number;   // backend: integer 1…3650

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
  /** Days to complete one Qur'an. Integer 1–3650. */
  targetDays: number;
};

export type UpdateKhatamProgressRequest = {
  completedJuz?: number;   // 0…30
  currentJuz?: number;     // 1…30
  lastPage?: number;       // 1…604
};

/**
 * Local-only: what the app tracks on-device between backend syncs.
 * Stored in MMKV. Used for offline resume + merge reconciliation.
 * Never sent to the backend as-is.
 */
export type LocalKhatamProgress = {
  completedJuz: number;
  currentJuz: number;
  lastPage: number | null;
  lastSyncedAt: string;       // ISO — when we last heard from the backend
};
