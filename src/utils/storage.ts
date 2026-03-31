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
      return mmkv.getNumber(key) ?? memoryStorage[key];
    } catch {
      return memoryStorage[key];
    }
  },

  getString: (key: string): string | undefined => {
    try {
      return mmkv.getString(key) ?? memoryStorage[key];
    } catch {
      return memoryStorage[key];
    }
  },
};

// Business logic
export const getHijriOffset = (): number => storage.getNumber('hijri_offset') ?? 0;
export const saveHijriOffset = (value: number) => storage.set('hijri_offset', value);