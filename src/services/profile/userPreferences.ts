import { storage } from '../../utils/storage';

/**
 * App-level user preferences. Separate namespace from reader/prayer prefs
 * so we can wipe these independently if we ever need to.
 */

const KEYS = {
  PUSH_ENABLED: 'pref_push_enabled_v1',
  READING_MODE: 'pref_reading_mode_v1',
  APP_THEME: 'pref_app_theme_v1',
} as const;

export type AppTheme = 'light' | 'dark' | 'system';

export const getPushEnabled = (): boolean =>
  storage.getBoolean(KEYS.PUSH_ENABLED) ?? true;

export const setPushEnabled = (v: boolean): void =>
  storage.set(KEYS.PUSH_ENABLED, v);

export const getReadingMode = (): boolean =>
  storage.getBoolean(KEYS.READING_MODE) ?? false;

export const setReadingMode = (v: boolean): void =>
  storage.set(KEYS.READING_MODE, v);

export const getAppTheme = (): AppTheme => {
  const v = storage.getString(KEYS.APP_THEME);
  return v === 'light' || v === 'dark' || v === 'system' ? v : 'system';
};

export const setAppTheme = (v: AppTheme): void =>
  storage.set(KEYS.APP_THEME, v);
