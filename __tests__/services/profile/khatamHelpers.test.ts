import type { Khatam } from '../../../src/types/khatam.types';
import {
  getProgressPercent,
  getDaysElapsed,
  getDaysRemaining,
  isOnSchedule,
  getStatusLabel,
  getNextJuz,
  getNextCompletedJuz,
  getEndPageOfJuz
} from '../../../src/services/profile/khatamHelpers';

const NOW = new Date('2026-10-13T12:00:00Z').getTime();
const DAY = 24 * 60 * 60 * 1000;

const makeKhatam = (overrides: Partial<Khatam> = {}): Khatam => ({
  id: 'k1',
  targetJuz: 30,
  targetDays: 30,
  startedAt: new Date(NOW - 5 * DAY).toISOString(),
  completedAt: null,
  completedJuz: 5,
  currentJuz: 6,
  lastPage: 100,
  createdAt: new Date(NOW - 5 * DAY).toISOString(),
  updatedAt: new Date(NOW - 5 * DAY).toISOString(),
  ...overrides,
});

// ─────────────────────────────────────────────────────────────
describe('getProgressPercent', () => {
  it('returns 0 when nothing is complete', () => {
    expect(getProgressPercent(makeKhatam({ completedJuz: 0 }))).toBe(0);
  });

  it('returns 100 when complete', () => {
    expect(getProgressPercent(makeKhatam({ completedJuz: 30 }))).toBe(100);
  });

  it('rounds to nearest integer', () => {
    // 5/30 = 16.67% → 17
    expect(getProgressPercent(makeKhatam({ completedJuz: 5 }))).toBe(17);
  });

  it('clamps to 100 if somehow over', () => {
    expect(getProgressPercent(makeKhatam({ completedJuz: 40 }))).toBe(100);
  });

  it('returns 0 for a malformed target', () => {
    expect(getProgressPercent(makeKhatam({ targetJuz: 0 as any }))).toBe(0);
  });
});


// ─────────────────────────────────────────────────────────────
describe('getDaysElapsed', () => {
  it('returns 1 on the first day', () => {
    const k = makeKhatam({ startedAt: new Date(NOW).toISOString() });
    expect(getDaysElapsed(k, NOW)).toBe(1);
  });

  it('returns 1 for a partial first day (6 hours in)', () => {
    const k = makeKhatam({
      startedAt: new Date(NOW - 6 * 60 * 60 * 1000).toISOString(),
    });
    expect(getDaysElapsed(k, NOW)).toBe(1);
  });

  it('returns 5 for exactly 5 days elapsed (with a 12h buffer)', () => {
    const k = makeKhatam({
      startedAt: new Date(NOW - 5 * DAY + 60 * 1000).toISOString(),
    });
    expect(getDaysElapsed(k, NOW)).toBe(5);
  });

  it('rounds up to the next day when partially through', () => {
    const k = makeKhatam({
      startedAt: new Date(NOW - 5.2 * DAY).toISOString(),
    });
    expect(getDaysElapsed(k, NOW)).toBe(6);
  });
});

// ─────────────────────────────────────────────────────────────
describe('getDaysRemaining', () => {
  it('returns targetDays minus elapsed', () => {
    const k = makeKhatam({
      startedAt: new Date(NOW).toISOString(),
      targetDays: 30,
    });
    expect(getDaysRemaining(k, NOW)).toBe(30);
  });

  it('returns 0 when the deadline has passed', () => {
    const k = makeKhatam({
      startedAt: new Date(NOW - 40 * DAY).toISOString(),
      targetDays: 30,
    });
    expect(getDaysRemaining(k, NOW)).toBe(0);
  });

  it('returns 1 on the last day', () => {
    const k = makeKhatam({
      startedAt: new Date(NOW - 29 * DAY).toISOString(),
      targetDays: 30,
    });
    expect(getDaysRemaining(k, NOW)).toBe(1);
  });
});

// ─────────────────────────────────────────────────────────────
describe('isOnSchedule', () => {
  it('true when ahead of linear pace', () => {
    // 5 days into a 30-day target = 16.7% expected = 5 juz. We're at 7.
    const k = makeKhatam({ completedJuz: 7 });
    expect(isOnSchedule(k, NOW)).toBe(true);
  });

  it('true when exactly on pace (within tolerance)', () => {
    // 5 days in, expected ~5 juz. We're at 5.
    const k = makeKhatam({ completedJuz: 5 });
    expect(isOnSchedule(k, NOW)).toBe(true);
  });

  it('false when behind pace', () => {
    const k = makeKhatam({ completedJuz: 1 });
    expect(isOnSchedule(k, NOW)).toBe(false);
  });

  it('true when completed, regardless of numbers', () => {
    const k = makeKhatam({ completedJuz: 10, completedAt: new Date().toISOString() });
    expect(isOnSchedule(k, NOW)).toBe(true);
  });
});

// ─────────────────────────────────────────────────────────────
describe('getStatusLabel', () => {
  it('"Completed" when completedAt is set', () => {
    const k = makeKhatam({ completedAt: new Date().toISOString() });
    expect(getStatusLabel(k, NOW)).toBe('Completed');
  });

  it('"On schedule" when on pace', () => {
    expect(getStatusLabel(makeKhatam({ completedJuz: 7 }), NOW)).toBe('On schedule');
  });

  it('"Behind" when behind pace', () => {
    expect(getStatusLabel(makeKhatam({ completedJuz: 1 }), NOW)).toBe('Behind');
  });
});

// ─────────────────────────────────────────────────────────────
describe('getNextJuz', () => {
  it('increments within a cycle', () => {
    expect(getNextJuz(5)).toBe(6);
  });

  it('caps at 30 (no wrap)', () => {
    expect(getNextJuz(30)).toBe(30);
  });
});

// ─────────────────────────────────────────────────────────────
describe('getNextCompletedJuz', () => {
  it('increments normally', () => {
    expect(getNextCompletedJuz(makeKhatam({ completedJuz: 5 }))).toBe(6);
  });

  it('caps at targetJuz', () => {
    expect(
      getNextCompletedJuz(makeKhatam({ completedJuz: 30, targetJuz: 30 })),
    ).toBe(30);
  });

});

describe('getEndPageOfJuz', () => {
  it('approximates end of juz 1', () => {
    expect(getEndPageOfJuz(1)).toBe(20);
  });
  it('returns 604 at juz 30', () => {
    expect(getEndPageOfJuz(30)).toBe(604);
  });
  it('clamps above 30', () => {
    expect(getEndPageOfJuz(31)).toBe(604);
  });
});
