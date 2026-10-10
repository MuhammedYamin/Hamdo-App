import { formatRelativeTime } from '../../src/utils/formatRelativeTime';

const NOW = new Date('2026-10-04T12:00:00Z').getTime();

const ago = (ms: number) => formatRelativeTime(NOW - ms, NOW);

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;
const MONTH = 30 * DAY;

describe('formatRelativeTime', () => {
  it('returns "Just now" for sub-minute gaps', () => {
    expect(ago(0)).toBe('Just now');
    expect(ago(1 * SECOND)).toBe('Just now');
    expect(ago(59 * SECOND)).toBe('Just now');
  });

  it('returns "Just now" for future timestamps (clock skew)', () => {
    expect(formatRelativeTime(NOW + 10 * MINUTE, NOW)).toBe('Just now');
  });

  it('reports minutes for gaps under an hour', () => {
    expect(ago(1 * MINUTE)).toBe('1 minute ago');
    expect(ago(2 * MINUTE)).toBe('2 minutes ago');
    expect(ago(59 * MINUTE)).toBe('59 minutes ago');
  });

  it('reports hours for gaps under a day', () => {
    expect(ago(1 * HOUR)).toBe('1 hour ago');
    expect(ago(5 * HOUR)).toBe('5 hours ago');
    expect(ago(23 * HOUR)).toBe('23 hours ago');
  });

  it('returns "Yesterday" for gaps of one to two days', () => {
    expect(ago(25 * HOUR)).toBe('Yesterday');
    expect(ago(47 * HOUR)).toBe('Yesterday');
  });

  it('reports days for gaps under a week', () => {
    expect(ago(2 * DAY)).toBe('2 days ago');
    expect(ago(6 * DAY)).toBe('6 days ago');
  });

  it('reports weeks for gaps under a month', () => {
    expect(ago(7 * DAY)).toBe('1 week ago');
    expect(ago(14 * DAY)).toBe('2 weeks ago');
    expect(ago(29 * DAY)).toBe('4 weeks ago');
  });

  it('reports months for gaps under a year', () => {
    expect(ago(30 * DAY)).toBe('1 month ago');
    expect(ago(90 * DAY)).toBe('3 months ago');
    expect(ago(364 * DAY)).toBe('12 months ago');
  });

  it('reports years for gaps of a year or more', () => {
    expect(ago(365 * DAY)).toBe('1 year ago');
    expect(ago(365 * DAY * 2)).toBe('2 years ago');
  });

  it('singular vs plural correctly', () => {
    expect(ago(1 * MINUTE)).toBe('1 minute ago');
    expect(ago(2 * MINUTE)).toBe('2 minutes ago');
    expect(ago(1 * HOUR)).toBe('1 hour ago');
    expect(ago(1 * WEEK)).toBe('1 week ago');
    expect(ago(1 * MONTH)).toBe('1 month ago');
  });
});
