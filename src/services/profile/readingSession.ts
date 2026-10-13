import { storage } from '../../utils/storage';

/**
 * Reading-session tracking.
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

// Daily rollup — powers the reading-time modal

const toLocalDateKey = (ms: number): string => {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

/**
 * Minutes read per local calendar day for the last `days` days.
 */
export const getDailyMinutes = (
  type: ReadingSessionType,
  days: number = 7,
  now: number = Date.now(),
): { date: string; minutes: number }[] => {
  const today = new Date(now);
  const out: { date: string; minutes: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    out.push({ date: toLocalDateKey(d.getTime()), minutes: 0 });
  }

  const byDate = new Map(out.map((d) => [d.date, d]));
  readHistory().forEach((s) => {
    if (s.type !== type) return;
    const bucket = byDate.get(toLocalDateKey(s.startedAt));
    if (bucket) bucket.minutes += Math.floor(s.durationMs / 60_000);
  });

  return out;
};

/** Highest minute total across all calendar days, for the given reader. */
export const getBestDayMinutes = (type: ReadingSessionType): number => {
  const map = new Map<string, number>();
  readHistory().forEach((s) => {
    if (s.type !== type) return;
    const key = toLocalDateKey(s.startedAt);
    map.set(key, (map.get(key) ?? 0) + Math.floor(s.durationMs / 60_000));
  });
  let best = 0;
  map.forEach((v) => {
    if (v > best) best = v;
  });
  return best;
};

/** Total minutes logged for the given reader, across all history. */
export const getAllTimeMinutes = (type: ReadingSessionType): number => {
  const total = readHistory()
    .filter((s) => s.type === type)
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
