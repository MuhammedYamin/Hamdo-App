import { storage } from '../../utils/storage';
import type { Khatam } from '../../types/khatam.types';

/**
 * Local, per-device log of completed khatams.
 *
 * This exists because the backend currently exposes only `GET /api/khatam/active`
 * — there is no endpoint that returns a user's list of completed khatams.
 * Local storage gives us: total completed count, "last completed X days ago",
 * a history list. It does NOT sync across devices, and it survives sign-out
 * (we intentionally keep it as personal-device history, same policy as bookmarks).
 *
 * When the backend later ships `GET /api/khatam/history`, this service
 * becomes a cache/fallback. The public API stays the same.
 *
 * Capped at 100 entries — the underlying MMKV write is ~60 bytes per entry.
 */

const KEY = 'profile_khatam_history_v1';
const CAP = 100;

export type CompletedKhatam = {
  id: string;
  targetJuz: number;
  targetDays: number;
  startedAt: string;
  completedAt: string;
};

const readAll = (): CompletedKhatam[] => {
  try {
    const raw = storage.getString(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (k): k is CompletedKhatam =>
        !!k &&
        typeof k.id === 'string' &&
        typeof k.targetJuz === 'number' &&
        typeof k.targetDays === 'number' &&
        typeof k.startedAt === 'string' &&
        typeof k.completedAt === 'string',
    );
  } catch {
    return [];
  }
};

const writeAll = (list: CompletedKhatam[]): void => {
  try {
    storage.set(KEY, JSON.stringify(list.slice(0, CAP)));
  } catch {
    // best-effort
  }
};

/**
 * Append a completed khatam. Dedupes by id — safe to call from an
 * onSuccess handler that might fire twice (React 19 double-invoke in dev,
 * or a retry).
 */
export const recordCompletedKhatam = (k: Khatam): void => {
  if (!k.completedAt) return;
  const list = readAll();
  if (list.some((c) => c.id === k.id)) return;
  const entry: CompletedKhatam = {
    id: k.id,
    targetJuz: k.targetJuz,
    targetDays: k.targetDays,
    startedAt: k.startedAt,
    completedAt: k.completedAt,
  };
  writeAll([entry, ...list]);
};

/** Newest-first list. */
export const getCompletedKhatams = (): CompletedKhatam[] => readAll();

export const getTotalCompleted = (): number => readAll().length;

export const clearKhatamHistory = (): void => {
  try {
    storage.set(KEY, '');
  } catch {
    // best-effort
  }
};
