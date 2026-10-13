import type { Khatam } from '../../types/khatam.types';

/**
 * Derived values from a Khatam object. All pure functions — no state, no
 * MMKV, no network. The UI reads these instead of recomputing logic
 * inline, so behavior stays consistent everywhere a khatam is rendered.
 *
 * `now` is injectable on time-based helpers so tests are deterministic.
 */

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** 0-100, rounded. Returns 0 for a malformed target. */
export const getProgressPercent = (k: Khatam): number => {
  if (!k.targetJuz || k.targetJuz <= 0) return 0;
  const pct = (k.completedJuz / k.targetJuz) * 100;
  return Math.max(0, Math.min(100, Math.round(pct)));
};

/**
 * Which 30-juz cycle the user is currently in.
 * E.g. completedJuz 0-29 → cycle 1; 30-59 → cycle 2. Always ≥ 1.
 */
export const getCycleNumber = (k: Khatam): number =>
  Math.floor(k.completedJuz / 30) + 1;

/**
 * Days since the khatam was started. Day 1 is the start day itself, so a
 * khatam started 6 hours ago returns 1, not 0. Used to compute "on
 * schedule" without dividing by zero.
 */
export const getDaysElapsed = (k: Khatam, now: number = Date.now()): number => {
  const start = new Date(k.startedAt).getTime();
  const ms = now - start;
  return Math.max(1, Math.ceil(ms / MS_PER_DAY));
};

/**
 * Days remaining until the deadline. Returns 0 if the deadline has
 * passed (the khatam is overdue but still active).
 */
export const getDaysRemaining = (k: Khatam, now: number = Date.now()): number => {
  const start = new Date(k.startedAt).getTime();
  const deadline = start + k.targetDays * MS_PER_DAY;
  const ms = deadline - now;
  return Math.max(0, Math.ceil(ms / MS_PER_DAY));
};

/**
 * Is the user keeping up with their own pace?
 * Compares actual progress to what linear pacing would produce by now.
 * A half-juz tolerance smooths rounding noise at the boundary.
 */
export const isOnSchedule = (k: Khatam, now: number = Date.now()): boolean => {
  if (k.completedAt) return true;
  const daysElapsed = getDaysElapsed(k, now);
  const expected = (daysElapsed / k.targetDays) * k.targetJuz;
  return k.completedJuz + 0.5 >= expected;
};

export type KhatamStatusLabel = 'Completed' | 'On schedule' | 'Behind';

export const getStatusLabel = (k: Khatam, now: number = Date.now()): KhatamStatusLabel => {
  if (k.completedAt) return 'Completed';
  return isOnSchedule(k, now) ? 'On schedule' : 'Behind';
};

// Next juz wraps 30 → 1 (juz 30 is the last of a khatam; wrapping is
// only meaningful if the caller is about to start a new one).
export const getNextJuz = (currentJuz: number): number =>
  Math.min(KHATAM_TOTAL_JUZ, currentJuz + 1);

export const getNextCompletedJuz = (k: Khatam): number =>
  Math.min(KHATAM_TOTAL_JUZ, k.completedJuz + 1);

// ─────────────────────────────────────────────────────────────
// Page-based helpers
// ─────────────────────────────────────────────────────────────

export const TOTAL_MUSHAF_PAGES = 604;
export const KHATAM_TOTAL_JUZ = 30;

/** Always one Qur'an → always 604 pages. Kept as a fn for API stability. */
export const getTotalPages = (_k: Khatam): number => TOTAL_MUSHAF_PAGES;

/** Absolute page position — no cycles anymore, just lastPage. */
export const getCurrentPagePosition = (k: Khatam): number => k.lastPage ?? 0;

/** Page-based progress 0–100. */
export const getPageProgressPercent = (k: Khatam): number => {
  const pct = (getCurrentPagePosition(k) / TOTAL_MUSHAF_PAGES) * 100;
  return Math.max(0, Math.min(100, Math.round(pct)));
};

/** Pages completed so far. Falls back to juz math if lastPage is unset. */
export const getPagesCompleted = (k: Khatam): number => {
  if (k.lastPage == null) {
    return Math.round((k.completedJuz / KHATAM_TOTAL_JUZ) * TOTAL_MUSHAF_PAGES);
  }
  return k.lastPage;
};

/** ~20.13 pages per juz. Only an approximation — juz lengths vary. */
export const PAGES_PER_JUZ = TOTAL_MUSHAF_PAGES / KHATAM_TOTAL_JUZ;

/** Approximate page at the END of juz N (1-indexed). Clamped to 604. */
export const getEndPageOfJuz = (juzN: number): number =>
  Math.min(TOTAL_MUSHAF_PAGES, Math.round(juzN * PAGES_PER_JUZ));
