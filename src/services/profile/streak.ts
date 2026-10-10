import { storage } from '../../utils/storage';

/**
 * Daily reading streak.
 *
 * recordActivity() is called once per app open when the user is
 * authenticated. It advances the streak if today is a new local calendar
 * day. Same-day repeat opens are no-ops.
 *
 * Date handling:
 *   - Uses LOCAL date (YYYY-MM-DD), not UTC. A user reading at 11 pm local
 *     should count as "today," regardless of UTC offset.
 *   - Local dates are compared by normalizing to UTC midnight of that
 *     local day, so DST transitions don't cause off-by-one errors.
 *
 * Rules:
 *   - First ever call → current = 1.
 *   - Same local day → no change.
 *   - Consecutive local day → current += 1.
 *   - Gap of 2+ days → current = 1 (reset).
 *   - Future lastActiveDate (device clock skew) → ignored, no change.
 *   - longest is a high-water mark; never decreases.
 *   - activeDates is a newest-first history, capped at 365 entries.
 *
 * Cleared on sign-out — see AuthContext.
 */

const KEYS = {
  STATE: 'profile_streak_v1',
} as const;

const HISTORY_CAP = 365;

export type StreakState = {
  current: number;
  longest: number;
  lastActiveDate: string | null;
  /** Newest first. e.g. ['2026-10-08', '2026-10-07', ...] */
  activeDates: string[];
};

const DEFAULT_STATE: StreakState = {
  current: 0,
  longest: 0,
  lastActiveDate: null,
  activeDates: [],
};

// ─────────────────────────────────────────────────────────────
// Date helpers — pure, unit-testable
// ─────────────────────────────────────────────────────────────

const toLocalDateString = (ms: number): string => {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

/**
 * Whole-day difference between two local YYYY-MM-DD strings.
 * Positive when `later` is after `earlier`.
 */
const localDateDiff = (earlier: string, later: string): number => {
  const [ey, em, ed] = earlier.split('-').map(Number);
  const [ly, lm, ld] = later.split('-').map(Number);
  const a = Date.UTC(ey, em - 1, ed);
  const b = Date.UTC(ly, lm - 1, ld);
  return Math.round((b - a) / (24 * 60 * 60 * 1000));
};

// ─────────────────────────────────────────────────────────────
// Storage I/O
// ─────────────────────────────────────────────────────────────

const readState = (): StreakState => {
  try {
    const raw = storage.getString(KEYS.STATE);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw) as Partial<StreakState>;
    if (
      typeof parsed.current !== 'number' ||
      typeof parsed.longest !== 'number' ||
      (parsed.lastActiveDate !== null &&
        typeof parsed.lastActiveDate !== 'string')
    ) {
      return { ...DEFAULT_STATE };
    }
    const activeDates = Array.isArray(parsed.activeDates)
      ? parsed.activeDates
          .filter((d): d is string => typeof d === 'string')
          .slice(0, HISTORY_CAP)
      : [];
    return {
      current: Math.max(0, Math.floor(parsed.current)),
      longest: Math.max(0, Math.floor(parsed.longest)),
      lastActiveDate: parsed.lastActiveDate ?? null,
      activeDates,
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
};

const writeState = (state: StreakState): void => {
  try {
    storage.set(KEYS.STATE, JSON.stringify(state));
  } catch {
    // best-effort
  }
};

/** Prepend today's date (if not already the head), cap at HISTORY_CAP. */
const prependDate = (dates: string[], today: string): string[] => {
  if (dates[0] === today) return dates;
  return [today, ...dates].slice(0, HISTORY_CAP);
};

// ─────────────────────────────────────────────────────────────
// Public API
// ─────────────────────────────────────────────────────────────

export const recordActivity = (now: number = Date.now()): void => {
  const today = toLocalDateString(now);
  const state = readState();

  // First-ever activity
  if (state.lastActiveDate === null) {
    writeState({
      current: 1,
      longest: Math.max(1, state.longest),
      lastActiveDate: today,
      activeDates: prependDate(state.activeDates, today),
    });
    return;
  }

  const diff = localDateDiff(state.lastActiveDate, today);

  // Same day → no change
  if (diff === 0) return;

  // Future date (device clock skew) → ignore
  if (diff < 0) return;

  // Consecutive day → advance
  if (diff === 1) {
    const nextCurrent = state.current + 1;
    writeState({
      current: nextCurrent,
      longest: Math.max(state.longest, nextCurrent),
      lastActiveDate: today,
      activeDates: prependDate(state.activeDates, today),
    });
    return;
  }

  // Gap of 2+ days → reset current, preserve longest
  writeState({
    current: 1,
    longest: Math.max(state.longest, 1),
    lastActiveDate: today,
    activeDates: prependDate(state.activeDates, today),
  });
};

export const getStreak = (): StreakState => readState();

/** Newest-first list of active dates. Powers the 7-day strip. */
export const getActiveDates = (): string[] => readState().activeDates;

/** Called from AuthContext.signOut. Wipes local streak state. */
export const clearStreak = (): void => {
  try {
    storage.set(KEYS.STATE, '');
  } catch {
    // best-effort
  }
};
