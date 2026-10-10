// Mock react-native-mmkv with an in-memory store. The actual `storage`
// wrapper swallows read/write errors, so we only need to provide a
// functional MMKV-shaped object.
jest.mock('react-native-mmkv', () => {
  const store: Record<string, string | number | boolean> = {};
  return {
    MMKV: jest.fn().mockImplementation(() => ({
      set: (k: string, v: string | number | boolean) => {
        store[k] = v;
      },
      getString: (k: string) => (typeof store[k] === 'string' ? store[k] : undefined),
      getNumber: (k: string) => (typeof store[k] === 'number' ? store[k] : undefined),
      getBoolean: (k: string) => (typeof store[k] === 'boolean' ? store[k] : undefined),
      __store: store,
    })),
  };
});

import { MMKV } from 'react-native-mmkv';
import {
  saveLastReadQuran,
  getLastReadQuran,
  clearLastReadQuran,
  saveLastReadKitab,
  getLastReadKitab,
  clearLastReadKitab,
  clearAllRecentReads,
} from '../../../src/services/profile/recentReads';

// Grab the in-memory store the mock exposes so we can reset between tests
const mmkvInstance = new (MMKV as any)();
const store = mmkvInstance.__store as Record<string, unknown>;

beforeEach(() => {
  for (const k of Object.keys(store)) delete store[k];
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2026-10-04T12:00:00Z'));
});

afterEach(() => {
  jest.useRealTimers();
});

// ─────────────────────────────────────────────────────────────
describe('Quran — save / get / clear', () => {
  it('returns null when nothing is stored', () => {
    expect(getLastReadQuran()).toBeNull();
  });

  it('round-trips a valid page', () => {
    saveLastReadQuran(82);
    const out = getLastReadQuran();
    expect(out).not.toBeNull();
    expect(out!.page).toBe(82);
    expect(typeof out!.savedAt).toBe('number');
  });

  it('clamps page values below 1', () => {
    saveLastReadQuran(0);
    expect(getLastReadQuran()!.page).toBe(1);
    saveLastReadQuran(-50);
    expect(getLastReadQuran()!.page).toBe(1);
  });

  it('clamps page values above 604', () => {
    saveLastReadQuran(1000);
    expect(getLastReadQuran()!.page).toBe(604);
  });

  it('rounds non-integer page values', () => {
    saveLastReadQuran(82.7);
    expect(getLastReadQuran()!.page).toBe(83);
  });

  it('ignores non-finite page values silently', () => {
    saveLastReadQuran(NaN);
    expect(getLastReadQuran()).toBeNull();
    saveLastReadQuran(Infinity);
    expect(getLastReadQuran()).toBeNull();
  });

  it('overwrites the previous value on save', () => {
    saveLastReadQuran(10);
    jest.advanceTimersByTime(60_000);
    saveLastReadQuran(20);
    expect(getLastReadQuran()!.page).toBe(20);
  });

  it('clear removes the value', () => {
    saveLastReadQuran(50);
    clearLastReadQuran();
    expect(getLastReadQuran()).toBeNull();
  });

  it('returns null on corrupted JSON', () => {
    store.profile_last_read_quran_v1 = '{not-json';
    expect(getLastReadQuran()).toBeNull();
  });

  it('returns null on out-of-range stored page (defensive)', () => {
    store.profile_last_read_quran_v1 = JSON.stringify({
      page: 999,
      savedAt: Date.now(),
    });
    expect(getLastReadQuran()).toBeNull();
  });
});

// ─────────────────────────────────────────────────────────────
describe('Kitab — save / get / clear', () => {
  it('returns null when nothing is stored', () => {
    expect(getLastReadKitab()).toBeNull();
  });

  it('round-trips a valid kitab', () => {
    saveLastReadKitab('riyad-us-saliheen', 'Riyad us-Saliheen');
    const out = getLastReadKitab();
    expect(out).not.toBeNull();
    expect(out!.kitabId).toBe('riyad-us-saliheen');
    expect(out!.kitabTitle).toBe('Riyad us-Saliheen');
    expect(typeof out!.savedAt).toBe('number');
  });

  it('falls back to a placeholder title when given empty string', () => {
    saveLastReadKitab('some-book', '');
    expect(getLastReadKitab()!.kitabTitle).toBe('Untitled Kitab');
  });

  it('ignores empty kitabId', () => {
    saveLastReadKitab('', 'Whatever');
    expect(getLastReadKitab()).toBeNull();
  });

  it('refreshes savedAt on every save', () => {
    saveLastReadKitab('book-a', 'Book A');
    const first = getLastReadKitab()!.savedAt;
    jest.advanceTimersByTime(60_000);
    saveLastReadKitab('book-a', 'Book A');
    const second = getLastReadKitab()!.savedAt;
    expect(second).toBeGreaterThan(first);
  });

  it('clear removes the value', () => {
    saveLastReadKitab('book-a', 'Book A');
    clearLastReadKitab();
    expect(getLastReadKitab()).toBeNull();
  });

  it('returns null on corrupted JSON', () => {
    store.profile_last_read_kitab_v1 = 'not-json';
    expect(getLastReadKitab()).toBeNull();
  });
});

// ─────────────────────────────────────────────────────────────
describe('clearAllRecentReads', () => {
  it('wipes both Quran and Kitab entries', () => {
    saveLastReadQuran(100);
    saveLastReadKitab('book-a', 'Book A');

    clearAllRecentReads();

    expect(getLastReadQuran()).toBeNull();
    expect(getLastReadKitab()).toBeNull();
  });

  it('is idempotent', () => {
    expect(() => clearAllRecentReads()).not.toThrow();
    expect(() => clearAllRecentReads()).not.toThrow();
  });
});
