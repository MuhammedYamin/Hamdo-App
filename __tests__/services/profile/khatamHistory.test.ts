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
  recordCompletedKhatam,
  getCompletedKhatams,
  getTotalCompleted,
  clearKhatamHistory,
} from '../../../src/services/profile/khatamHistory';
import type { Khatam } from '../../../src/types/khatam.types';

const mmkv = new (MMKV as any)();
const store = mmkv.__store as Record<string, unknown>;

const makeKhatam = (overrides: Partial<Khatam> = {}): Khatam => ({
  id: 'k1',
  targetJuz: 30,
  targetDays: 30,
  startedAt: '2026-09-01T10:00:00.000Z',
  completedAt: '2026-09-26T10:00:00.000Z',
  completedJuz: 30,
  currentJuz: 30,
  lastPage: 604,
  createdAt: '2026-09-01T10:00:00.000Z',
  updatedAt: '2026-09-26T10:00:00.000Z',
  ...overrides,
});

beforeEach(() => {
  for (const k of Object.keys(store)) delete store[k];
});

// ─────────────────────────────────────────────────────────────
describe('recordCompletedKhatam', () => {
  it('appends a completed khatam', () => {
    recordCompletedKhatam(makeKhatam());
    expect(getTotalCompleted()).toBe(1);
    expect(getCompletedKhatams()[0].id).toBe('k1');
  });

  it('ignores khatams without completedAt', () => {
    recordCompletedKhatam(makeKhatam({ completedAt: null }));
    expect(getTotalCompleted()).toBe(0);
  });

  it('dedupes by id', () => {
    recordCompletedKhatam(makeKhatam());
    recordCompletedKhatam(makeKhatam());
    recordCompletedKhatam(makeKhatam());
    expect(getTotalCompleted()).toBe(1);
  });

  it('prepends newest first', () => {
    recordCompletedKhatam(makeKhatam({ id: 'k1' }));
    recordCompletedKhatam(makeKhatam({ id: 'k2' }));
    recordCompletedKhatam(makeKhatam({ id: 'k3' }));
    const list = getCompletedKhatams();
    expect(list.map((c) => c.id)).toEqual(['k3', 'k2', 'k1']);
  });

  it('preserves target metadata', () => {
    recordCompletedKhatam(
      makeKhatam({ id: 'k1', targetDays: 45 }),
    );
    const entry = getCompletedKhatams()[0];
    expect(entry.targetJuz).toBe(30);
    expect(entry.targetDays).toBe(45);
  });
});

// ─────────────────────────────────────────────────────────────
describe('getCompletedKhatams', () => {
  it('returns [] when nothing is stored', () => {
    expect(getCompletedKhatams()).toEqual([]);
  });

  it('tolerates corrupted JSON', () => {
    store.profile_khatam_history_v1 = 'not-json';
    expect(getCompletedKhatams()).toEqual([]);
  });

  it('filters malformed entries', () => {
    store.profile_khatam_history_v1 = JSON.stringify([
      { id: 'a', targetJuz: 30, targetDays: 30, startedAt: 'x', completedAt: 'y' },
      { id: 'b', targetJuz: '30' }, // wrong types
      null,
      { id: 'c', targetJuz: 30, targetDays: 90, startedAt: 'x', completedAt: 'y' },
    ]);
    const list = getCompletedKhatams();
    expect(list).toHaveLength(2);
    expect(list.map((c) => c.id)).toEqual(['a', 'c']);
  });
});

// ─────────────────────────────────────────────────────────────
describe('getTotalCompleted', () => {
  it('returns 0 when empty', () => {
    expect(getTotalCompleted()).toBe(0);
  });

  it('counts entries', () => {
    recordCompletedKhatam(makeKhatam({ id: 'k1' }));
    recordCompletedKhatam(makeKhatam({ id: 'k2' }));
    expect(getTotalCompleted()).toBe(2);
  });
});

// ─────────────────────────────────────────────────────────────
describe('clearKhatamHistory', () => {
  it('wipes the list', () => {
    recordCompletedKhatam(makeKhatam());
    clearKhatamHistory();
    expect(getTotalCompleted()).toBe(0);
  });

  it('is idempotent', () => {
    expect(() => clearKhatamHistory()).not.toThrow();
    expect(() => clearKhatamHistory()).not.toThrow();
  });
});

// ─────────────────────────────────────────────────────────────
describe('history cap', () => {
  it('keeps at most 100 entries, newest first', () => {
    for (let i = 0; i < 110; i++) {
      recordCompletedKhatam(makeKhatam({ id: `k${i}` }));
    }
    const list = getCompletedKhatams();
    expect(list).toHaveLength(100);
    expect(list[0].id).toBe('k109');
  });
});
