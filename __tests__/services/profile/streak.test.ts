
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
  recordActivity,
  getStreak,
  getActiveDates,
  clearStreak,
} from '../../../src/services/profile/streak';

const mmkvInstance = new (MMKV as any)();
const store = mmkvInstance.__store as Record<string, unknown>;

/**
 * Set the system clock to LOCAL noon of a specific calendar day.
 * Local noon is safely mid-day in every timezone, so the local date
 * string is unambiguously the intended day regardless of the machine's
 * TZ. Using UTC strings ('...Z') would drift across timezones.
 */
const setDay = (y: number, m: number, d: number) => {
  jest.setSystemTime(new Date(y, m - 1, d, 12, 0, 0));
};

beforeEach(() => {
  for (const k of Object.keys(store)) delete store[k];
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

// ─────────────────────────────────────────────────────────────
describe('getStreak — empty state', () => {
  it('returns zeros when nothing is stored', () => {
    const s = getStreak();
    expect(s.current).toBe(0);
    expect(s.longest).toBe(0);
    expect(s.lastActiveDate).toBeNull();
    expect(s.activeDates).toEqual([]);
  });

  it('returns zeros on corrupted JSON', () => {
    store.profile_streak_v1 = 'not-json';
    const s = getStreak();
    expect(s).toEqual({
      current: 0,
      longest: 0,
      lastActiveDate: null,
      activeDates: [],
    });
  });

  it('returns zeros on malformed shape', () => {
    store.profile_streak_v1 = JSON.stringify({ current: 'x', longest: 2 });
    const s = getStreak();
    expect(s.current).toBe(0);
  });
});

// ─────────────────────────────────────────────────────────────
describe('recordActivity — first time', () => {
  it('sets current = 1 and records today', () => {
    setDay(2026, 10, 4);
    recordActivity();
    const s = getStreak();
    expect(s.current).toBe(1);
    expect(s.longest).toBe(1);
    expect(s.lastActiveDate).toBe('2026-10-04');
  });
});

// ─────────────────────────────────────────────────────────────
describe('recordActivity — same day', () => {
  it('is idempotent within the same local day', () => {
    setDay(2026, 10, 4);
    recordActivity();
    recordActivity();
    recordActivity();
    const s = getStreak();
    expect(s.current).toBe(1);
    expect(s.lastActiveDate).toBe('2026-10-04');
  });
});

// ─────────────────────────────────────────────────────────────
describe('recordActivity — consecutive days', () => {
  it('increments current on the next day', () => {
    setDay(2026, 10, 4);
    recordActivity();
    setDay(2026, 10, 5);
    recordActivity();
    expect(getStreak().current).toBe(2);
  });

  it('builds a 5-day streak correctly', () => {
    for (let i = 0; i < 5; i++) {
      setDay(2026, 10, 4 + i);
      recordActivity();
    }
    const s = getStreak();
    expect(s.current).toBe(5);
    expect(s.longest).toBe(5);
    expect(s.lastActiveDate).toBe('2026-10-08');
  });
});

// ─────────────────────────────────────────────────────────────
describe('recordActivity — break and reset', () => {
  it('resets current to 1 after a gap', () => {
    setDay(2026, 10, 4);
    recordActivity();
    setDay(2026, 10, 5);
    recordActivity();
    setDay(2026, 10, 6);
    recordActivity();
    // Skip a day
    setDay(2026, 10, 8);
    recordActivity();

    const s = getStreak();
    expect(s.current).toBe(1);
    expect(s.longest).toBe(3);
    expect(s.lastActiveDate).toBe('2026-10-08');
  });

  it('preserves longest streak across multiple breaks', () => {
    // 5-day streak
    for (let i = 0; i < 5; i++) {
      setDay(2026, 10, 1 + i);
      recordActivity();
    }
    // Break
    setDay(2026, 10, 10);
    recordActivity();
    // 3-day streak
    for (let i = 1; i < 3; i++) {
      setDay(2026, 10, 10 + i);
      recordActivity();
    }
    // Break
    setDay(2026, 10, 20);
    recordActivity();

    const s = getStreak();
    expect(s.current).toBe(1);
    expect(s.longest).toBe(5);
  });
});

// ─────────────────────────────────────────────────────────────
describe('recordActivity — clock skew', () => {
  it('ignores a future lastActiveDate', () => {
    setDay(2026, 10, 10);
    recordActivity();

    // Device clock moves back a day
    setDay(2026, 10, 9);
    recordActivity();

    const s = getStreak();
    expect(s.current).toBe(1);
    expect(s.lastActiveDate).toBe('2026-10-10'); // unchanged
  });
});

// ─────────────────────────────────────────────────────────────
describe('local timezone semantics', () => {
  it('uses local date — a late-night session counts as today', () => {
    // 11:30 pm local
    jest.setSystemTime(new Date(2026, 9, 4, 23, 30, 0));
    recordActivity();
    expect(getStreak().lastActiveDate).toBe('2026-10-04');
  });

  it('crossing local midnight counts as a new day', () => {
    jest.setSystemTime(new Date(2026, 9, 4, 23, 59, 0));
    recordActivity();

    jest.setSystemTime(new Date(2026, 9, 5, 0, 1, 0));
    recordActivity();

    expect(getStreak().current).toBe(2);
  });
});

// ─────────────────────────────────────────────────────────────
describe('clearStreak', () => {
  it('wipes the state', () => {
    setDay(2026, 10, 4);
    recordActivity();
    clearStreak();
    expect(getStreak()).toEqual({
      current: 0,
      longest: 0,
      lastActiveDate: null,
      activeDates: [],
    });
  });

  it('is idempotent', () => {
    expect(() => clearStreak()).not.toThrow();
    expect(() => clearStreak()).not.toThrow();
  });

  // ─────────────────────────────────────────────────────────────
  describe('activeDates history', () => {
    it('records the first active date', () => {
      setDay(2026, 10, 4);
      recordActivity();
      expect(getStreak().activeDates).toEqual(['2026-10-04']);
    });

    it('prepends on consecutive days', () => {
      setDay(2026, 10, 4);
      recordActivity();
      setDay(2026, 10, 5);
      recordActivity();
      setDay(2026, 10, 6);
      recordActivity();
      expect(getStreak().activeDates).toEqual([
        '2026-10-06',
        '2026-10-05',
        '2026-10-04',
      ]);
    });

    it('does not add a duplicate entry on the same day', () => {
      setDay(2026, 10, 4);
      recordActivity();
      recordActivity();
      recordActivity();
      expect(getStreak().activeDates).toEqual(['2026-10-04']);
    });

    it('records a date even after a gap (streak resets, history keeps)', () => {
      setDay(2026, 10, 4);
      recordActivity();
      setDay(2026, 10, 10);
      recordActivity();
      const s = getStreak();
      expect(s.current).toBe(1);
      expect(s.activeDates).toEqual(['2026-10-10', '2026-10-04']);
    });

    it('getActiveDates matches the state field', () => {
      setDay(2026, 10, 4);
      recordActivity();
      expect(getActiveDates()).toEqual(getStreak().activeDates);
    });

    it('clearStreak wipes activeDates too', () => {
      setDay(2026, 10, 4);
      recordActivity();
      clearStreak();
      expect(getActiveDates()).toEqual([]);
    });

    it('caps history at 365 entries', () => {
      // 370 consecutive days
      for (let i = 0; i < 370; i++) {
        setDay(2026, 1, 1 + i);
        recordActivity();
      }
      expect(getStreak().activeDates.length).toBe(365);
    });

    it('ignores malformed activeDates in stored JSON', () => {
      store.profile_streak_v1 = JSON.stringify({
        current: 1,
        longest: 1,
        lastActiveDate: '2026-10-04',
        activeDates: ['valid', 123, null, 'also-valid'],
      });
      const s = getStreak();
      expect(s.activeDates).toEqual(['valid', 'also-valid']);
    });
  });
});
