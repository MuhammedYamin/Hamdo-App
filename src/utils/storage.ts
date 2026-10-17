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
  NOTIFICATION_SETTINGS: 'prayer_notification_settings_v1',
  KITAB_BOOKMARKS: 'kitab_bookmarks_v1',
  QA_DRAFTS: 'qa_drafts_v1',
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


export interface KitabBookmark {
  id: string;              // `${kitabId}|${itemId}|${lineIndex}`
  kitabId: string;
  kitabTitle: string;
  itemId: string;
  lineIndex: number;
  preview: string;
  createdAt: number;
}

export type AzanSoundKey = 'makkah' | 'madinah';

export type PrayerNotificationMode =
  | 'full_azan'      // Full-length azan via TrackPlayer (1–2.5 min)
  | 'short_azan'     // ~30s clip via OS notification sound
  | 'vibrate_wake'   // No sound; wakes screen + long vibration
  | 'sound_only'     // OS default notification sound
  | 'silent'         // Banner only, no sound/vibration
  | 'off';           // Completely disabled for this prayer

export type VibrationPattern = 'default' | 'strong' | 'long';

export interface PerPrayerNotificationSetting {
  enabled: boolean;
  mode: PrayerNotificationMode;
  sound: AzanSoundKey;
}

export interface PreAzanReminderSetting {
  enabled: boolean;
  minutesBefore: 5 | 10 | 15 | 30;
}

export interface PrayerNotificationSettings {
  masterEnabled: boolean;
  vibrationEnabled: boolean;
  vibrationPattern: VibrationPattern;
  preAzanReminder: PreAzanReminderSetting;
  perPrayer: {
    fajr: PerPrayerNotificationSetting;
    sunrise: PerPrayerNotificationSetting;
    dhuhr: PerPrayerNotificationSetting;
    asr: PerPrayerNotificationSetting;
    maghrib: PerPrayerNotificationSetting;
    isha: PerPrayerNotificationSetting;
  };
}

//  Default fallbacks Tailored for global stability
const DEFAULT_OFFSETS: ManualOffsets = { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 };
const DEFAULT_FONT_SIZE = 28;
const DEFAULT_KITAB_FONT_SIZE = 26;
const DEFAULT_NOTIFICATION_SETTINGS: PrayerNotificationSettings = {
  masterEnabled: true,
  vibrationEnabled: true,
  vibrationPattern: 'default',
  preAzanReminder: {
    enabled: false,
    minutesBefore: 10,
  },
  perPrayer: {
    fajr:    { enabled: true,  mode: 'sound_only', sound: 'makkah' },
    sunrise: { enabled: false, mode: 'silent',     sound: 'makkah' },
    dhuhr:   { enabled: true,  mode: 'sound_only', sound: 'makkah' },
    asr:     { enabled: true,  mode: 'sound_only', sound: 'makkah' },
    maghrib: { enabled: true,  mode: 'sound_only', sound: 'makkah' },
    isha:    { enabled: true,  mode: 'sound_only', sound: 'makkah' },
  },
};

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


export const getNotificationSettings = (): PrayerNotificationSettings => {
  const raw = storage.getString(KEYS.NOTIFICATION_SETTINGS);
  if (!raw) return DEFAULT_NOTIFICATION_SETTINGS;

  try {
    const parsed = JSON.parse(raw) as Partial<PrayerNotificationSettings>;

    // Deep-merge with defaults so newly-added fields in future versions
    // don't come back `undefined` for existing installs.
    return {
      ...DEFAULT_NOTIFICATION_SETTINGS,
      ...parsed,
      preAzanReminder: {
        ...DEFAULT_NOTIFICATION_SETTINGS.preAzanReminder,
        ...(parsed.preAzanReminder ?? {}),
      },
      perPrayer: {
        ...DEFAULT_NOTIFICATION_SETTINGS.perPrayer,
        ...(parsed.perPrayer ?? {}),
      },
    };
  } catch {
    return DEFAULT_NOTIFICATION_SETTINGS;
  }
};

export const saveNotificationSettings = (settings: PrayerNotificationSettings) => {
  storage.set(KEYS.NOTIFICATION_SETTINGS, JSON.stringify(settings));
};

// Convenience: reset to defaults (handy for a "Restore Defaults" button later)
export const resetNotificationSettings = () => {
  storage.set(KEYS.NOTIFICATION_SETTINGS, JSON.stringify(DEFAULT_NOTIFICATION_SETTINGS));
};

// Convenience: update only one prayer's notification config
export const updatePerPrayerNotification = (
  prayer: keyof PrayerNotificationSettings['perPrayer'],
  patch: Partial<PerPrayerNotificationSetting>,
) => {
  const current = getNotificationSettings();
  const next: PrayerNotificationSettings = {
    ...current,
    perPrayer: {
      ...current.perPrayer,
      [prayer]: { ...current.perPrayer[prayer], ...patch },
    },
  };
  saveNotificationSettings(next);
  return next;
};

// --- Kitab Line Bookmarks (v1) ---

const buildKitabBookmarkId = (
  kitabId: string,
  itemId: string,
  lineIndex: number,
) => `${kitabId}|${itemId}|${lineIndex}`;

export const getKitabBookmarks = (): KitabBookmark[] => {
  const json = storage.getString(KEYS.KITAB_BOOKMARKS);
  if (!json) return [];
  try {
    const parsed = JSON.parse(json);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const saveKitabBookmarks = (list: KitabBookmark[]) => {
  storage.set(KEYS.KITAB_BOOKMARKS, JSON.stringify(list));
};

export const getKitabBookmarksForKitab = (kitabId: string): KitabBookmark[] => {
  if (!kitabId) return [];
  return getKitabBookmarks()
    .filter((b) => b.kitabId === kitabId)
    .sort((a, b) => b.createdAt - a.createdAt);
};

export const isKitabLineBookmarked = (
  kitabId: string,
  itemId: string,
  lineIndex: number,
): boolean => {
  const id = buildKitabBookmarkId(kitabId, itemId, lineIndex);
  return getKitabBookmarks().some((b) => b.id === id);
};

export const toggleKitabLineBookmark = (params: {
  kitabId: string;
  kitabTitle: string;
  itemId: string;
  lineIndex: number;
  preview: string;
}): { added: boolean; list: KitabBookmark[] } => {
  const { kitabId, kitabTitle, itemId, lineIndex, preview } = params;
  const id = buildKitabBookmarkId(kitabId, itemId, lineIndex);
  const all = getKitabBookmarks();
  const exists = all.some((b) => b.id === id);

  const next: KitabBookmark[] = exists
    ? all.filter((b) => b.id !== id)
    : [
        {
          id,
          kitabId,
          kitabTitle,
          itemId,
          lineIndex,
          preview,
          createdAt: Date.now(),
        },
        ...all,
      ];

  saveKitabBookmarks(next);
  return { added: !exists, list: next };
};

export const removeKitabBookmarkById = (id: string): KitabBookmark[] => {
  const next = getKitabBookmarks().filter((b) => b.id !== id);
  saveKitabBookmarks(next);
  return next;
};

// --- Qa (Ask Moulana) Drafts ---

export const getQaDraft = (questionId: string): string | undefined => {
  const json = storage.getString(KEYS.QA_DRAFTS);
  if (!json) return undefined;
  try {
    const drafts = JSON.parse(json);
    return drafts[questionId];
  } catch {
    return undefined;
  }
};

export const saveQaDraft = (questionId: string, text: string) => {
  const json = storage.getString(KEYS.QA_DRAFTS);
  let drafts: Record<string, string> = {};
  if (json) {
    try {
      drafts = JSON.parse(json);
    } catch {
      drafts = {};
    }
  }

  if (text.trim().length > 0) {
    drafts[questionId] = text;
  } else {
    delete drafts[questionId];
  }

  storage.set(KEYS.QA_DRAFTS, JSON.stringify(drafts));
};

export const clearQaDraft = (questionId: string) => {
  saveQaDraft(questionId, "");
};
