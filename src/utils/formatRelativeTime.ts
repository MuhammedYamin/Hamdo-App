/**
 * Compact relative-time formatter for UI labels.
 * Tested against a fixed `now` so behavior stays deterministic.
 *
 * Buckets (from most to least recent):
 *   < 60s        → "Just now"
 *   < 60min      → "{n} minute(s) ago"
 *   < 24h        → "{n} hour(s) ago"
 *   1 day        → "Yesterday"
 *   < 7 days     → "{n} days ago"
 *   < 30 days    → "{n} week(s) ago"
 *   < 365 days   → "{n} month(s) ago"
 *   else         → "{n} year(s) ago"
 *
 * Future timestamps (clock skew, timezone drift) clamp to "Just now"
 * rather than showing a negative duration.
 */

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;
const MONTH = 30 * DAY;
const YEAR = 365 * DAY;

const plural = (n: number, unit: string): string =>
  `${n} ${unit}${n === 1 ? '' : 's'} ago`;

export const formatRelativeTime = (
  ms: number,
  now: number = Date.now(),
): string => {
  const diff = now - ms;

  // Future or near-zero
  if (diff < MINUTE) return 'Just now';

  if (diff < HOUR) {
    return plural(Math.floor(diff / MINUTE), 'minute');
  }

  if (diff < DAY) {
    return plural(Math.floor(diff / HOUR), 'hour');
  }

  if (diff < 2 * DAY) return 'Yesterday';

  if (diff < WEEK) {
    return plural(Math.floor(diff / DAY), 'day');
  }

  if (diff < MONTH) {
    return plural(Math.floor(diff / WEEK), 'week');
  }

  if (diff < YEAR) {
    return plural(Math.floor(diff / MONTH), 'month');
  }

  return plural(Math.floor(diff / YEAR), 'year');
};
