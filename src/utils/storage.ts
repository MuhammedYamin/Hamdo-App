import { MMKV } from 'react-native-mmkv';

// The actual native instance (Exported for Reactotron)
export const mmkv = new MMKV({
  id: 'user-settings',
});

// Memory fallback for edge cases
const memoryStorage: Record<string, any> = {};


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
  MAX_COUNTER: 'counter_max_target_value',
  PRAYER_MADHAB: 'prayer_madhab',
  PRAYER_METHOD: 'prayer_method',
  PRAYER_OFFSETS: 'prayer_offsets',
  PRAYER_TIMEZONE: 'prayer_timezone',
  PRAYER_LATITUDE: 'prayer_latitude',
  PRAYER_LONGITUDE: 'prayer_longitude',
  PRAYER_LOCATION_NAME: 'prayer_location_name',
  REGIONAL_COUNTRY: 'regional_country',
  REGIONAL_STATE: 'regional_state',
  REGIONAL_DISTRICT: 'regional_district',
  REGIONAL_ENABLED: 'regional_enabled',
  LAST_READ_SURAH: 'last_read_surah_id',
  BOOKMARKS: 'quran_bookmarks_list',
  READER_FONT_SIZE: 'reader_font_size',
  SELECTED_RECITER: 'selected_reciter_id',
  KITAB_FONT_SIZE: 'kitab_font_size',
  FAVORITE_KITABS: 'favorite_kitabs_list',
};

//  Type-Safe Parameter Enums
export enum JuristicMethod {
  STANDARD = 0, // Shafi'i, Maliki, Hanbali
  HANAFI = 1,   // Hanafi
}

export enum CalculationMethod {
  'University of Islamic Sciences, Karachi' = 'KARACHI',
  'Umm Al-Qura University, Makkah' = 'UMM_AL_QURA',
  'Muslim World League' = 'MWL',
  'Islamic Society of North America' = 'ISNA',
  'Egyptian General Authority of Survey' = 'EGYPT',
  'Turkish Directorate of Religious Affairs' = 'DIYANET',
  'Majlis Ugama Islam Singapura' = 'SINGAPORE',
  'Dubai Islamic Affairs and Charitable Activities Department' = 'DUBAI',
  'Ministry of Endowments and Islamic Affairs, Qatar' = 'QATAR',
  'Ministry of Awqaf and Islamic Affairs, Kuwait' = 'KUWAIT',
}

export interface ManualOffsets {
  fajr: number;
  sunrise: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
}

export interface RegionalLocationSettings {
  enabled: boolean;
  country: string;
  state: string;
  district: string;
}

export interface BookmarkItem {
  id: string;
  surahId: number;
  surahNameAr: string;
  surahNameEn: string;
  juzNumber?: number;
  pageNumber?: number;
  timestamp: number;
}

export interface FavoriteKitabItem {
  kitabId: string;
  kitabTitle?: string;
  timestamp: number;
}

//  Default fallbacks Tailored for global stability
const DEFAULT_OFFSETS: ManualOffsets = { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 };
const DEFAULT_FONT_SIZE = 20;
const DEFAULT_KITAB_FONT_SIZE = 26;

// Regional defaults Fallback to a central location if no regional data is set
export const getRegionalLocationSettings = (): RegionalLocationSettings => {
  return {
    enabled: storage.getBoolean(KEYS.REGIONAL_ENABLED) ?? false,
    country: storage.getString(KEYS.REGIONAL_COUNTRY) || '',
    state: storage.getString(KEYS.REGIONAL_STATE) || '',
    district: storage.getString(KEYS.REGIONAL_DISTRICT) || '',
  };
};

export const saveRegionalLocationSettings = (settings: RegionalLocationSettings) => {
  storage.set(KEYS.REGIONAL_ENABLED, settings.enabled);
  storage.set(KEYS.REGIONAL_COUNTRY, settings.country);
  storage.set(KEYS.REGIONAL_STATE, settings.state);
  storage.set(KEYS.REGIONAL_DISTRICT, settings.district);
};

// Exposed Core Getters & Setters
export const getPrayerMadhab = (): JuristicMethod =>
  (storage.getNumber(KEYS.PRAYER_MADHAB) as JuristicMethod) ?? JuristicMethod.STANDARD;

export const savePrayerMadhab = (value: JuristicMethod) =>
  storage.set(KEYS.PRAYER_MADHAB, value);

export const getPrayerMethod = (): CalculationMethod =>
  (storage.getString(KEYS.PRAYER_METHOD) as CalculationMethod) || CalculationMethod['University of Islamic Sciences, Karachi'];

export const savePrayerMethod = (value: CalculationMethod) =>
  storage.set(KEYS.PRAYER_METHOD, value);

export const getPrayerOffsets = (): ManualOffsets => {
  const value = storage.getString(KEYS.PRAYER_OFFSETS);
  return value ? JSON.parse(value) : DEFAULT_OFFSETS;
};

export const savePrayerOffsets = (offsets: ManualOffsets) => {
  storage.set(KEYS.PRAYER_OFFSETS, JSON.stringify(offsets));
};

export const getPrayerTimezone = (): string =>
  storage.getString(KEYS.PRAYER_TIMEZONE) || 'Asia/Kolkata';

export const savePrayerTimezone = (tz: string) =>
  storage.set(KEYS.PRAYER_TIMEZONE, tz);

export const getPrayerCoordinates = (): { latitude: number; longitude: number; cityName: string } => {
  return {
    latitude: storage.getNumber(KEYS.PRAYER_LATITUDE) ?? 13.0827,
    longitude: storage.getNumber(KEYS.PRAYER_LONGITUDE) ?? 80.2707,
    cityName: storage.getString(KEYS.PRAYER_LOCATION_NAME) || 'Kota Padukare',
  };
};

export const savePrayerCoordinates = (lat: number, lng: number, cityName: string) => {
  storage.set(KEYS.PRAYER_LATITUDE, lat);
  storage.set(KEYS.PRAYER_LONGITUDE, lng);
  storage.set(KEYS.PRAYER_LOCATION_NAME, cityName);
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
  storage.getBoolean?.(KEYS.SOUND) ?? true;
export const saveSoundEnabled = (value: boolean) =>
  storage.set(KEYS.SOUND, value);

// counter max value
export const getMaxCounter = (): string =>
  storage.getString(KEYS.MAX_COUNTER) || '100';

export const saveMaxCounter = (value: string) =>
  storage.set(KEYS.MAX_COUNTER, value);

// Last read surah
export const getLastReadSurah = (): number | undefined =>
    storage.getNumber(KEYS.LAST_READ_SURAH);

export const saveLastReadSurah = (surahId: number) =>
    storage.set(KEYS.LAST_READ_SURAH, surahId);

// Get all bookmarks
export const getBookmarks = (): BookmarkItem[] => {
  const json = storage.getString(KEYS.BOOKMARKS);
  if (!json) return [];
  try {
    return JSON.parse(json);
  } catch {
    return [];
  }
};

// Toggle bookmark: Adds if not exists, removes if exists
export const toggleBookmark = (item: Omit<BookmarkItem, 'timestamp'>): boolean => {
  const currentList = getBookmarks();
  const exists = currentList.some((b) => b.id === item.id);

  let updatedList: BookmarkItem[];
  if (exists) {
    updatedList = currentList.filter((b) => b.id !== item.id);
  } else {
    updatedList = [
      { ...item, timestamp: Date.now() },
      ...currentList,
    ];
  }

  storage.set(KEYS.BOOKMARKS, JSON.stringify(updatedList));
  return !exists; // Returns true if added, false if removed
};

// Check if bookmark exists
export const isBookmarked = (id: string): boolean => {
  const currentList = getBookmarks();
  return currentList.some((b) => b.id === id);
};

// Qur'an reader screen fontsize
export const getReaderFontSize = (): number => {
  return storage.getNumber(KEYS.READER_FONT_SIZE) ?? DEFAULT_FONT_SIZE;
};

export const saveReaderFontSize = (fontSize: number) => {
  storage.set(KEYS.READER_FONT_SIZE, fontSize);
};

// Selected Reciter
export const getSavedReciterId = (): string => {
  return storage.getString(KEYS.SELECTED_RECITER) || 'alafasy';
};

export const saveSelectedReciterId = (reciterId: string) => {
  storage.set(KEYS.SELECTED_RECITER, reciterId);
};

// --- Kitab Reader Font Size ---
export const getKitabFontSize = (): number => {
  return storage.getNumber(KEYS.KITAB_FONT_SIZE) ?? DEFAULT_KITAB_FONT_SIZE;
};

export const saveKitabFontSize = (fontSize: number) => {
  storage.set(KEYS.KITAB_FONT_SIZE, fontSize);
};

// --- Kitab Favorites Management ---
export const getFavoriteKitabs = (): FavoriteKitabItem[] => {
  const json = storage.getString(KEYS.FAVORITE_KITABS);
  if (!json) return [];
  try {
    return JSON.parse(json);
  } catch {
    return [];
  }
};

export const toggleFavoriteKitab = (item: Omit<FavoriteKitabItem, 'timestamp'>): boolean => {
  const currentList = getFavoriteKitabs();
  const exists = currentList.some((k) => k.kitabId === item.kitabId);

  let updatedList: FavoriteKitabItem[];
  if (exists) {
    updatedList = currentList.filter((k) => k.kitabId !== item.kitabId);
  } else {
    updatedList = [
      { ...item, timestamp: Date.now() },
      ...currentList,
    ];
  }

  storage.set(KEYS.FAVORITE_KITABS, JSON.stringify(updatedList));
  return !exists; // Returns true if added to favorites, false if removed
};

export const isKitabFavorite = (kitabId: string): boolean => {
  const currentList = getFavoriteKitabs();
  return currentList.some((k) => k.kitabId === kitabId);
};
