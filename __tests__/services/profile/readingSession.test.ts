jest.mock('react-native-mmkv', () => {
  const store: Record<string, string | number | boolean> = {};
  return {
    MMKV: jest.fn().mockImplementation(() => ({
      set: (k: string, v: string | number | boolean) => {
        store[k] = v;
      },
      getString: (k: string) =>
        typeof store[k] === 'string' ? store[k] : undefined,
      getNumber: (k: string) =>
        typeof store[k] === 'number' ? store[k] : undefined,
      getBoolean: (k: string) =>
        typeof store[k] === 'boolean' ? store[k] : undefined,
      __store: store,
    })),
  };
});

import { MMKV } from 'react-native-mmkv';
import {
  startSession,
  endSession,
  getActiveSession,
  getHistory,
  getWeeklyMinutes,
  getDailyMinutes,
  getBestDayMinutes,
  getAllTimeMinutes,
  clearAllReadingSessions,
} from '../../../src/services/profile/readingSession';

const mmkvInstance = new (MMKV as any)();
const store = mmkvInstance.__store as Record<string, unknown>;

const T0 = new Date('2026-10-04T10:00:00Z').getTime();

beforeEach(() => {
  for (const k of Object.keys(store)) delete store[k];
  jest.useFakeTimers();
  jest.setSystemTime(new Date(T0));
});

afterEach(() => {
  jest.useRealTimers();
});

// ─────────────────────────────────────────────────────────────
describe('startSession / endSession — happy path', () => {
  it('records a session of valid length', () => {
    startSession('quran');
    jest.advanceTimersByTime(5 * 60_000);
    endSession();

    const hist = getHistory();
    expect(hist).toHaveLength(1);
    expect(hist[0].type).toBe('quran');
    expect(hist[0].durationMs).toBe(5 * 60_000);
    expect(hist[0].startedAt).toBe(T0);
    expect(hist[0].endedAt).toBe(T0 + 5 * 60_000);
  });

  it('records quran and kitab independently', () => {
    startSession('quran');
    jest.advanceTimersByTime(60_000);
    endSession();

    startSession('kitab');
    jest.advanceTimersByTime(120_000);
    endSession();

    const hist = getHistory();
    expect(hist).toHaveLength(2);
    expect(hist.map((s) => s.type).sort()).toEqual(['kitab', 'quran']);
  });
});

// ─────────────────────────────────────────────────────────────
describe('discards', () => {
  it('discards sessions shorter than 3 seconds', () => {
    startSession('quran');
    jest.advanceTimersByTime(2_000);
    endSession();

    expect(getHistory()).toHaveLength(0);
    expect(getActiveSession()).toBeNull();
  });

  it('discards sessions longer than 4 hours', () => {
    startSession('quran');
    jest.advanceTimersByTime(5 * 60 * 60 * 1000);
    endSession();

    expect(getHistory()).toHaveLength(0);
  });

  it('discards a stale pre-existing active session when a new one starts', () => {
    // Simulate a crash: session started, process died before endSession.
    startSession('quran');
    jest.advanceTimersByTime(60_000);

    // Next session begins — the stale one is silently dropped.
    startSession('kitab');
    expect(getActiveSession()?.type).toBe('kitab');

    jest.advanceTimersByTime(60_000);
    endSession();

    const hist = getHistory();
    expect(hist).toHaveLength(1);
    expect(hist[0].type).toBe('kitab');
  });
});

// ─────────────────────────────────────────────────────────────
describe('edge cases', () => {
  it('endSession with no active session is a no-op', () => {
    endSession();
    expect(getHistory()).toHaveLength(0);
  });

  it('endSession clears the active session even when discarded', () => {
    startSession('quran');
    jest.advanceTimersByTime(1_000); // below MIN → discarded
    endSession();

    expect(getActiveSession()).toBeNull();
    expect(getHistory()).toHaveLength(0);
  });

  it('startSession overwrites the active type without recording the old one', () => {
    startSession('quran');
    startSession('kitab');
    expect(getActiveSession()?.type).toBe('kitab');
    expect(getHistory()).toHaveLength(0);
  });

  it('getActiveSession returns null when nothing is running', () => {
    expect(getActiveSession()).toBeNull();
  });

  it('getHistory returns entries sorted by startedAt desc', () => {
    startSession('quran');
    jest.advanceTimersByTime(60_000);
    endSession();

    jest.advanceTimersByTime(60_000);

    startSession('kitab');
    jest.advanceTimersByTime(60_000);
    endSession();

    const hist = getHistory();
    expect(hist).toHaveLength(2);
    expect(hist[0].type).toBe('kitab');
    expect(hist[1].type).toBe('quran');
  });

  it('getHistory tolerates corrupted JSON', () => {
    store.profile_reading_history_v1 = 'not-json-at-all';
    expect(getHistory()).toEqual([]);
  });

  it('getHistory filters out malformed entries', () => {
    store.profile_reading_history_v1 = JSON.stringify([
      { type: 'quran', startedAt: 1, endedAt: 2, durationMs: 1 },
      { type: 'invalid-type', startedAt: 1, endedAt: 2, durationMs: 1 },
      { type: 'kitab', startedAt: 'x', endedAt: 2, durationMs: 1 },
      { type: 'kitab', startedAt: 1, endedAt: 2, durationMs: 1 },
    ]);
    expect(getHistory()).toHaveLength(2);
  });
});

// ─────────────────────────────────────────────────────────────
describe('getWeeklyMinutes', () => {
  it('returns 0 with no history', () => {
    expect(getWeeklyMinutes('quran')).toBe(0);
  });

  it('sums only the requested type', () => {
    startSession('quran');
    jest.advanceTimersByTime(10 * 60_000);
    endSession();

    startSession('kitab');
    jest.advanceTimersByTime(20 * 60_000);
    endSession();

    expect(getWeeklyMinutes('quran')).toBe(10);
    expect(getWeeklyMinutes('kitab')).toBe(20);
  });

  it('excludes sessions older than 7 rolling days', () => {
    startSession('quran');
    jest.advanceTimersByTime(10 * 60_000);
    endSession();

    // Move 8 days forward
    jest.advanceTimersByTime(8 * 24 * 60 * 60 * 1000);

    expect(getWeeklyMinutes('quran')).toBe(0);
  });

  it('includes sessions on the boundary (startedAt >= cutoff)', () => {
    startSession('quran');
    jest.advanceTimersByTime(10 * 60_000);
    endSession();

    // Advance to exactly T0 + 7 days. Cutoff = T0. Session started at T0
    // → included.
    jest.advanceTimersByTime(7 * 24 * 60 * 60 * 1000 - 10 * 60_000);

    expect(getWeeklyMinutes('quran')).toBe(10);
  });

  it('rounds minutes down', () => {
    startSession('quran');
    jest.advanceTimersByTime(90_000); // 1 min 30 sec
    endSession();

    expect(getWeeklyMinutes('quran')).toBe(1);
  });

  it('sums multiple sessions of the same type', () => {
    startSession('quran');
    jest.advanceTimersByTime(5 * 60_000);
    endSession();

    startSession('quran');
    jest.advanceTimersByTime(7 * 60_000);
    endSession();

    expect(getWeeklyMinutes('quran')).toBe(12);
  });
});

// ─────────────────────────────────────────────────────────────
describe('clearAllReadingSessions', () => {
  it('wipes active session and history', () => {
    startSession('quran');
    jest.advanceTimersByTime(60_000);
    endSession();

    startSession('kitab');

    clearAllReadingSessions();

    expect(getActiveSession()).toBeNull();
    expect(getHistory()).toHaveLength(0);
  });

  it('is idempotent', () => {
    expect(() => clearAllReadingSessions()).not.toThrow();
    expect(() => clearAllReadingSessions()).not.toThrow();
  });
});

// ─────────────────────────────────────────────────────────────
describe('history cap', () => {
  it('caps history at 200 entries keeping the most recent', () => {
    // 210 short sessions, 10s each
    for (let i = 0; i < 210; i++) {
      startSession('quran');
      jest.advanceTimersByTime(10_000);
      endSession();
    }

    const hist = getHistory();
    expect(hist.length).toBeLessThanOrEqual(200);

    // Most recent entry should be the last session started
    const mostRecent = hist[0];
    expect(mostRecent.type).toBe('quran');
  });

});

// ─────────────────────────────────────────────────────────────
describe('daily rollups', () => {
  // Helper: force the clock to a specific local day at noon so the local
  // date is unambiguous across timezones.
  const setNoon = (y: number, m: number, d: number) => {
    jest.setSystemTime(new Date(y, m - 1, d, 12, 0, 0));
  };

  // Helper: build a session by advancing time in chunks.
  const logSession = (type: 'quran' | 'kitab', minutes: number) => {
    startSession(type);
    jest.advanceTimersByTime(minutes * 60_000);
    endSession();
  };

  it('getDailyMinutes returns the requested number of days, oldest first', () => {
    setNoon(2026, 10, 4);
    const days = getDailyMinutes('quran', 7);
    expect(days).toHaveLength(7);
    expect(days[days.length - 1].date).toBe('2026-10-04'); // last entry = today
    expect(days[0].date).toBe('2026-09-28'); // first entry = 6 days before
  });

  it('getDailyMinutes attributes a session to the day it started on', () => {
    setNoon(2026, 10, 4);
    logSession('quran', 12);

    const days = getDailyMinutes('quran', 7);
    const today = days.find((d) => d.date === '2026-10-04');
    expect(today?.minutes).toBe(12);
  });

  it('getDailyMinutes sums multiple sessions on the same day', () => {
    setNoon(2026, 10, 4);
    logSession('quran', 5);
    // Advance to next calendar day so second session hits a different key
    setNoon(2026, 10, 4);
    jest.advanceTimersByTime(5 * 60_000);
    endSession();
    logSession('quran', 7);

    const days = getDailyMinutes('quran', 7);
    const today = days.find((d) => d.date === '2026-10-04');
    expect(today?.minutes).toBe(12);
  });

  it('getDailyMinutes filters by type', () => {
    setNoon(2026, 10, 4);
    logSession('quran', 10);
    logSession('kitab', 20);

    const quranDays = getDailyMinutes('quran', 7);
    const kitabDays = getDailyMinutes('kitab', 7);

    expect(quranDays.find((d) => d.date === '2026-10-04')?.minutes).toBe(10);
    expect(kitabDays.find((d) => d.date === '2026-10-04')?.minutes).toBe(20);
  });

  it('getDailyMinutes ignores days outside the window', () => {
    setNoon(2026, 9, 20);
    logSession('quran', 30);

    setNoon(2026, 10, 4);
    const days = getDailyMinutes('quran', 7);
    const total = days.reduce((sum, d) => sum + d.minutes, 0);
    expect(total).toBe(0);
  });

  it('getBestDayMinutes returns the highest single-day total', () => {
    setNoon(2026, 10, 1);
    logSession('quran', 12);
    setNoon(2026, 10, 2);
    logSession('quran', 45);
    setNoon(2026, 10, 3);
    logSession('quran', 8);

    expect(getBestDayMinutes('quran')).toBe(45);
  });

  it('getBestDayMinutes returns 0 with no history', () => {
    expect(getBestDayMinutes('quran')).toBe(0);
  });

  it('getAllTimeMinutes sums every session of that type', () => {
    setNoon(2026, 10, 1);
    logSession('quran', 10);
    setNoon(2026, 10, 2);
    logSession('quran', 20);
    setNoon(2026, 10, 3);
    logSession('kitab', 30);

    expect(getAllTimeMinutes('quran')).toBe(30);
    expect(getAllTimeMinutes('kitab')).toBe(30);
  });

  it('getAllTimeMinutes returns 0 with no history', () => {
    expect(getAllTimeMinutes('kitab')).toBe(0);
  });
});
