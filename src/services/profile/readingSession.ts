import { storage } from '../../utils/storage';

/**
 * Reading-session tracking.
 *
 * Reader screens call startSession(type) on mount and endSession() on
 * unmount. Between those, the service tracks wall-clock elapsed time and
 * appends a CompletedSession to a capped history log on close.
 *
 * Sessions are DISCARDED (not recorded) when:
 *   - shorter than MIN_SESSION_MS  (accidental taps)
 *   - longer than MAX_SESSION_MS   (app left open / force-kill)
 *
 * Only one session is tracked at a time. If startSession is called while
 * an active session already exists, the previous one is discarded
 * silently — assumed to be a stale in-flight session from a crashed
 * process. We never fabricate a duration.
 *
 * Stats use a ROLLING 7-day window: entries with
 * `startedAt >= now - 7 * 24h`. Deterministic, timezone-free, matches
 * "the past 7 days" intuition. No calendar-week semantics.
 *
 * NOTE (wiring, not part of this file): reader screens should also close
 * the session on AppState 'background' — otherwise a mid-reading app
 * kill by the OS can leave a stale active session which the next
 * startSession discards, silently losing real reading time. That
 * AppState logic lives in the useReadingSession hook (Step 3).
 *
 * Cleared on sign-out — see AuthContext.
 */

const KEYS = {
  ACTIVE: 'profile_active_reading_session_v1',
  HISTORY: 'profile_reading_history_v1',
} as const;

const MIN_SESSION_MS = 3_000;                 // 3 sec
const MAX_SESSION_MS = 4 * 60 * 60 * 1000;    // 4 hours
const HISTORY_CAP = 200;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export type ReadingSessionType = 'quran' | 'kitab';

export type ActiveSession = {
  type: ReadingSessionType;
  startedAt: number;
};

export type CompletedSession = {
  type: ReadingSessionType;
  startedAt: number;
  endedAt: number;
  durationMs: number;
};

// ─────────────────────────────────────────────────────────────
// Internals
// ─────────────────────────────────────────────────────────────

const readActive = (): ActiveSession | null => {
  try {
    const raw = storage.getString(KEYS.ACTIVE);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ActiveSession>;
    if (
      (parsed.type === 'quran' || parsed.type === 'kitab') &&
      typeof parsed.startedAt === 'number'
    ) {
      return { type: parsed.type, startedAt: parsed.startedAt };
    }
    return null;
  } catch {
    return null;
  }
};

const writeActive = (session: ActiveSession | null): void => {
  try {
    if (session === null) {
      storage.set(KEYS.ACTIVE, '');
    } else {
      storage.set(KEYS.ACTIVE, JSON.stringify(session));
    }
  } catch {
    // best-effort — a failure here only loses a stat, not user data
  }
};

const readHistory = (): CompletedSession[] => {
  try {
    const raw = storage.getString(KEYS.HISTORY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (s): s is CompletedSession =>
        s &&
        (s.type === 'quran' || s.type === 'kitab') &&
        typeof s.startedAt === 'number' &&
        typeof s.endedAt === 'number' &&
        typeof s.durationMs === 'number',
    );
  } catch {
    return [];
  }
};

const writeHistory = (list: CompletedSession[]): void => {
  try {
    // Keep the most recent entries.
    const capped = [...list]
      .sort((a, b) => b.endedAt - a.endedAt)
      .slice(0, HISTORY_CAP);
    storage.set(KEYS.HISTORY, JSON.stringify(capped));
  } catch {
    // best-effort
  }
};

// ─────────────────────────────────────────────────────────────
// Public API
// ─────────────────────────────────────────────────────────────

export const startSession = (type: ReadingSessionType): void => {
  // Any pre-existing active session is implicitly discarded — we can't
  // trust its start time across process boundaries.
  writeActive({ type, startedAt: Date.now() });
};

export const endSession = (): void => {
  const active = readActive();
  if (!active) return;

  writeActive(null);

  const endedAt = Date.now();
  const durationMs = endedAt - active.startedAt;

  if (durationMs < MIN_SESSION_MS) return;
  if (durationMs > MAX_SESSION_MS) return;

  writeHistory([
    ...readHistory(),
    { type: active.type, startedAt: active.startedAt, endedAt, durationMs },
  ]);
};

export const getActiveSession = (): ActiveSession | null => readActive();

/** Sorted by startedAt desc — most recent first. */
export const getHistory = (): CompletedSession[] =>
  [...readHistory()].sort((a, b) => b.startedAt - a.startedAt);

/**
 * Total minutes (rounded down) of reading for a given reader over the
 * last 7 rolling days. `now` is injectable for tests.
 */
export const getWeeklyMinutes = (
  type: ReadingSessionType,
  now: number = Date.now(),
): number => {
  const cutoff = now - WEEK_MS;
  const total = readHistory()
    .filter((s) => s.type === type && s.startedAt >= cutoff)
    .reduce((sum, s) => sum + s.durationMs, 0);
  return Math.floor(total / 60_000);
};

/** Called from AuthContext.signOut. Wipes active session + history. */
export const clearAllReadingSessions = (): void => {
  writeActive(null);
  try {
    storage.set(KEYS.HISTORY, '');
  } catch {
    // best-effort
  }
};
