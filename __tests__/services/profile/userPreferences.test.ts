jest.mock('react-native-mmkv', () => {
  const store: Record<string, string | number | boolean> = {};
  return {
    MMKV: jest.fn().mockImplementation(() => ({
      set: (k: string, v: string | number | boolean) => {
        store[k] = v;
      },
      getString: (k: string) =>
        typeof store[k] === 'string' ? (store[k] as string) : undefined,
      getNumber: (k: string) =>
        typeof store[k] === 'number' ? (store[k] as number) : undefined,
      getBoolean: (k: string) =>
        typeof store[k] === 'boolean' ? (store[k] as boolean) : undefined,
      getAllKeys: () => Object.keys(store),
      delete: (k: string) => {
        delete store[k];
      },
      __store: store,
    })),
  };
});

import { MMKV } from 'react-native-mmkv';
import {
  getAppTheme,
  getPushEnabled,
  getReadingMode,
  setAppTheme,
  setPushEnabled,
  setReadingMode,
} from '../../../src/services/profile/userPreferences';

const mmkv = new (MMKV as any)();
const store = mmkv.__store as Record<string, unknown>;

beforeEach(() => {
  for (const k of Object.keys(store)) delete store[k];
});

describe('push enabled', () => {
  it('defaults to true', () => {
    expect(getPushEnabled()).toBe(true);
  });

  it('round-trips set true', () => {
    setPushEnabled(true);
    expect(getPushEnabled()).toBe(true);
  });

  it('round-trips set false', () => {
    setPushEnabled(false);
    expect(getPushEnabled()).toBe(false);
  });
});

describe('reading mode', () => {
  it('defaults to false', () => {
    expect(getReadingMode()).toBe(false);
  });

  it('round-trips set true', () => {
    setReadingMode(true);
    expect(getReadingMode()).toBe(true);
  });
});

describe('app theme', () => {
  it('defaults to system', () => {
    expect(getAppTheme()).toBe('system');
  });

  it('accepts light', () => {
    setAppTheme('light');
    expect(getAppTheme()).toBe('light');
  });

  it('accepts dark', () => {
    setAppTheme('dark');
    expect(getAppTheme()).toBe('dark');
  });

  it('accepts system', () => {
    setAppTheme('dark');
    setAppTheme('system');
    expect(getAppTheme()).toBe('system');
  });

  it('falls back to system when stored value is garbage', () => {
    store.pref_app_theme_v1 = 'neon';
    expect(getAppTheme()).toBe('system');
  });
});
