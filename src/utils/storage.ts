import { MMKV } from 'react-native-mmkv';

// The actual native instance (Exported for Reactotron)
export const mmkv = new MMKV({
  id: 'user-settings',
});

// Memory fallback for edge cases
const memoryStorage: Record<string, any> = {};

/**
 * Clean Wrapper for App Logic
 */
export const storage = {
  set: (key: string, value: string | number | boolean) => {
    try {
      mmkv.set(key, value);
    } catch (e) {
      console.error("MMKV Set Error:", e);
      memoryStorage[key] = value;
    }
  },

  getNumber: (key: string): number | undefined => {
    try {
      const value = mmkv.getNumber(key);
      return value !== undefined ? value : memoryStorage[key];
    } catch {
      return memoryStorage[key];
    }
  },

  getString: (key: string): string | undefined => {
    try {
      const value = mmkv.getString(key);
      return value !== undefined ? value : memoryStorage[key];
    } catch {
      return memoryStorage[key];
    }
  },
  getBoolean: (key: string): boolean | undefined => {
    try {
      const value = mmkv.getBoolean(key);
      return value !== undefined ? value : memoryStorage[key];
    } catch {
      return memoryStorage[key];
    }
  },
};

// centralize keys for storage
const KEYS = {
  HIJRI_OFFSET: 'hijri_offset',
  COUNTER: 'counter_value',
  THEME: 'selected_theme',
  ADHKAR: 'selected_adhkar',
  SOUND: 'sound_enabled',
};

// hijri offset
export const getHijriOffset = (): number =>
  storage.getNumber(KEYS.HIJRI_OFFSET) ?? 0;
export const saveHijriOffset = (value: number) =>
  storage.set(KEYS.HIJRI_OFFSET, value);

// counter value
export const getCounter = (): number =>
  storage.getNumber(KEYS.COUNTER) ?? 0;
export const saveCounter = (value: number) =>
  storage.set(KEYS.COUNTER, value);

// counter theme
export const saveTheme = (theme: any) => {
  storage.set(KEYS.THEME, JSON.stringify(theme));
};
export const getTheme = () => {
  const value = storage.getString(KEYS.THEME);
  return value ? JSON.parse(value) : null;
};

// counter adhkar
export const saveAdhkar = (adhkar: any) => {
  storage.set(KEYS.ADHKAR, JSON.stringify(adhkar));
};
export const getAdhkar = () => {
  const value = storage.getString(KEYS.ADHKAR);
  return value ? JSON.parse(value) : null;
};

// counter sound enabled
export const getSoundEnabled = (): boolean =>
  storage.getBoolean?.(KEYS.SOUND) ?? true; // default ON
export const saveSoundEnabled = (value: boolean) =>
  storage.set(KEYS.SOUND, value);