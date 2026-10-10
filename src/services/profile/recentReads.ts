import { storage } from '../../utils/storage';

/**
 * Local, per-device tracking of "where was I last time I opened a reader".
 *
 * This is deliberately NOT the Khatam Journey. Khatam lives on the backend
 * (cross-device, per-account). This module is a fast offline hint that
 * powers the profile screen's "Continue where you left off" card.
 *
 * Cleared on sign-out — see AuthContext.
 *
 * Shape notes:
 *   - Quran uses the 604-page Madani Mushaf. Page 1-604.
 *     Surah name is derived via services/surahPageMapping.ts, not stored.
 *   - Kitab has no canonical position unit (continuous line scroll), so we
 *     store only the book.
 */

const KEYS = {
  LAST_READ_QURAN: 'profile_last_read_quran_v1',
  LAST_READ_KITAB: 'profile_last_read_kitab_v1',
} as const;

const TOTAL_QURAN_PAGES = 604;

// ─────────────────────────────────────────────────────────────
// Quran
// ─────────────────────────────────────────────────────────────

export type LastReadQuran = {
  page: number;      // 1-604
  savedAt: number;   // Unix ms
};

export const saveLastReadQuran = (page: number): void => {
  if (!Number.isFinite(page)) return;
  const safe = Math.max(1, Math.min(TOTAL_QURAN_PAGES, Math.round(page)));
  const payload: LastReadQuran = { page: safe, savedAt: Date.now() };
  try {
    storage.set(KEYS.LAST_READ_QURAN, JSON.stringify(payload));
  } catch {
    // MMKV write failures are non-fatal for a "recent read" hint —
    // the reader can still function without it.
  }
};

export const getLastReadQuran = (): LastReadQuran | null => {
  try {
    const raw = storage.getString(KEYS.LAST_READ_QURAN);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LastReadQuran>;
    if (
      typeof parsed.page !== 'number' ||
      parsed.page < 1 ||
      parsed.page > TOTAL_QURAN_PAGES ||
      typeof parsed.savedAt !== 'number'
    ) {
      return null;
    }
    return { page: parsed.page, savedAt: parsed.savedAt };
  } catch {
    return null;
  }
};

export const clearLastReadQuran = (): void => {
  try {
    storage.set(KEYS.LAST_READ_QURAN, '');
  } catch {
    // swallow — clearing is best-effort
  }
};

// ─────────────────────────────────────────────────────────────
// Kitab
// ─────────────────────────────────────────────────────────────

export type LastReadKitab = {
  kitabId: string;
  kitabTitle: string;
  savedAt: number;   // Unix ms — refreshed on reader mount and unmount
};

export const saveLastReadKitab = (
  kitabId: string,
  kitabTitle: string,
): void => {
  if (!kitabId) return;
  const payload: LastReadKitab = {
    kitabId,
    kitabTitle: kitabTitle || 'Untitled Kitab',
    savedAt: Date.now(),
  };
  try {
    storage.set(KEYS.LAST_READ_KITAB, JSON.stringify(payload));
  } catch {
    // swallow — best-effort
  }
};

export const getLastReadKitab = (): LastReadKitab | null => {
  try {
    const raw = storage.getString(KEYS.LAST_READ_KITAB);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LastReadKitab>;
    if (
      typeof parsed.kitabId !== 'string' ||
      !parsed.kitabId ||
      typeof parsed.kitabTitle !== 'string' ||
      typeof parsed.savedAt !== 'number'
    ) {
      return null;
    }
    return {
      kitabId: parsed.kitabId,
      kitabTitle: parsed.kitabTitle,
      savedAt: parsed.savedAt,
    };
  } catch {
    return null;
  }
};

export const clearLastReadKitab = (): void => {
  try {
    storage.set(KEYS.LAST_READ_KITAB, '');
  } catch {
    // swallow
  }
};

/**
 * Called from AuthContext.signOut. Wipes every local "recent read" hint.
 */
export const clearAllRecentReads = (): void => {
  clearLastReadQuran();
  clearLastReadKitab();
};
