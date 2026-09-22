import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
} from 'react';
import { AppState, AppStateStatus } from 'react-native';
import notifee, { AuthorizationStatus } from '@notifee/react-native';

import {
  getPrayerCoordinates,
  getPrayerMadhab,
  getPrayerMethod,
  getPrayerTimezone,
  getPrayerOffsets,
  savePrayerMadhab,
  savePrayerMethod,
  savePrayerTimezone,
  savePrayerOffsets,
  JuristicMethod,
  CalculationMethod,
  ManualOffsets,
  getRegionalLocationSettings,
  saveRegionalLocationSettings,
  getNotificationSettings,
  saveNotificationSettings,
  PrayerNotificationSettings,
} from '../utils/storage';
import { calculatePrayerTimes, CalculatedPrayer } from '../services/prayerEngine';
import {
  scheduleAllPrayerNotifications,
  requestNotificationPermissions,
} from '../services/prayerNotificationService';

const ROLLING_DAYS = 7;
const SCHEDULE_DEBOUNCE_MS = 5_000;

export interface RegionalLocationState {
  enabled: boolean;
  country: string | null;
  state: string | null;
  district: string | null;
}

interface PrayerContextValue {
  prayers: CalculatedPrayer[];
  secondsRemaining: number;
  totalIntervalSeconds: number;
  currentDateString: string;
  cityName: string;
  settings: {
    madhab: JuristicMethod;
    method: CalculationMethod;
    timezone: string;
    offsets: ManualOffsets;
    regionalLocation: RegionalLocationState;
    notificationSettings: PrayerNotificationSettings;
  };
  actions: {
    updateMadhab: (m: JuristicMethod) => void;
    updateMethod: (m: CalculationMethod) => void;
    updateTimezone: (tz: string) => void;
    adjustSingleOffset: (key: keyof ManualOffsets, dir: 'inc' | 'dec') => void;
    refreshLocationCoordinates: () => void;
    updateRegionalEnabled: (enabled: boolean) => void;
    updateRegionalCountry: (c: string | null) => void;
    updateRegionalState: (s: string | null) => void;
    updateRegionalDistrict: (d: string | null) => void;
    updateNotificationSettings: (next: PrayerNotificationSettings) => void;
  };
}

const PrayerContext = createContext<PrayerContextValue | null>(null);

// Compute prayers synchronously from a settings snapshot
const computePrayers = (snapshot: {
  locationInfo: { latitude: number; longitude: number };
  madhab: JuristicMethod;
  method: CalculationMethod;
  offsets: ManualOffsets;
  timezone: string;
  regionalLocation: RegionalLocationState;
}) => {
  try {
    return calculatePrayerTimes(
      snapshot.locationInfo.latitude,
      snapshot.locationInfo.longitude,
      snapshot.madhab,
      snapshot.method,
      snapshot.offsets,
      snapshot.timezone,
      {
        enabled: snapshot.regionalLocation.enabled,
        country: snapshot.regionalLocation.country ?? '',
        state: snapshot.regionalLocation.state ?? '',
        district: snapshot.regionalLocation.district ?? '',
      },
    );
  } catch (e) {
    console.error('[PrayerContext] compute failed:', e);
    return [];
  }
};

export const PrayerProvider = ({ children }: { children: React.ReactNode }) => {
  // ── Settings state (from storage) ──────────────────────────
  const [locationInfo, setLocationInfo] = useState(() => getPrayerCoordinates());
  const [madhab, setMadhab] = useState<JuristicMethod>(() => getPrayerMadhab());
  const [method, setMethod] = useState<CalculationMethod>(() => getPrayerMethod());
  const [timezone, setTimezone] = useState<string>(() => getPrayerTimezone());
  const [offsets, setOffsets] = useState<ManualOffsets>(() => getPrayerOffsets());
  const [regionalLocation, setRegionalLocation] = useState<RegionalLocationState>(() => {
    const saved = getRegionalLocationSettings();
    return saved || { enabled: false, country: null, state: null, district: null };
  });
  const [notificationSettings, setNotificationSettingsState] =
    useState<PrayerNotificationSettings>(() => getNotificationSettings());

  // ── Derived: prayers computed synchronously on first render ──
  const [prayers, setPrayers] = useState<CalculatedPrayer[]>(() =>
    computePrayers({
      locationInfo: getPrayerCoordinates(),
      madhab: getPrayerMadhab(),
      method: getPrayerMethod(),
      offsets: getPrayerOffsets(),
      timezone: getPrayerTimezone(),
      regionalLocation: (() => {
        const s = getRegionalLocationSettings();
        return s || { enabled: false, country: null, state: null, district: null };
      })(),
    }),
  );

  // ── Countdown state ────────────────────────────────────────
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const [totalIntervalSeconds, setTotalIntervalSeconds] = useState(14400);
  const [currentDateString, setCurrentDateString] = useState('');

  // ── Recompute prayers when any input changes ───────────────
  useEffect(() => {
    const next = computePrayers({
      locationInfo,
      madhab,
      method,
      offsets,
      timezone,
      regionalLocation,
    });
    setPrayers(next);
  }, [locationInfo, madhab, method, offsets, timezone, regionalLocation]);

  // ── Countdown ticker ───────────────────────────────────────
  useEffect(() => {
    const compute = () => {
      const now = Date.now();
      const nextIdx = prayers.findIndex((p) => p.isNext);
      if (nextIdx !== -1) {
        const nextP = prayers[nextIdx];
        const diff = Math.max(0, Math.floor((nextP.timestamp - now) / 1000));
        const prevTs =
          nextIdx > 0 ? prayers[nextIdx - 1].timestamp : nextP.timestamp - 9 * 3600 * 1000;
        const total = Math.max(1, Math.floor((nextP.timestamp - prevTs) / 1000));
        setSecondsRemaining(diff);
        setTotalIntervalSeconds(total);
      } else if (prayers.length > 0) {
        const todayFajr = prayers[0];
        const todayIsha = prayers[prayers.length - 1];
        const nextFajr = todayFajr.timestamp + 24 * 3600 * 1000;
        setSecondsRemaining(Math.max(0, Math.floor((nextFajr - now) / 1000)));
        setTotalIntervalSeconds(
          Math.max(1, Math.floor((nextFajr - todayIsha.timestamp) / 1000)),
        );
      } else {
        setSecondsRemaining(3600);
        setTotalIntervalSeconds(3600);
      }
    };

    compute();
    const timer = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          // Prayer boundary crossed — recompute prayer list
          const next = computePrayers({
            locationInfo,
            madhab,
            method,
            offsets,
            timezone,
            regionalLocation,
          });
          setPrayers(next);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [prayers, locationInfo, madhab, method, offsets, timezone, regionalLocation]);

  // ── Current date string (localized with timezone) ──────────
  useEffect(() => {
    const opts: Intl.DateTimeFormatOptions = {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      weekday: 'long',
    };
    try {
      setCurrentDateString(
        new Intl.DateTimeFormat('en-US', { ...opts, timeZone: timezone }).format(new Date()),
      );
    } catch {
      setCurrentDateString(new Intl.DateTimeFormat('en-US', opts).format(new Date()));
    }
  }, [timezone]);

  // ── Display-friendly location name ─────────────────────────
  const cityName = useMemo(() => {
    if (!regionalLocation.enabled) return locationInfo.cityName;
    return (
      regionalLocation.district ||
      regionalLocation.state ||
      regionalLocation.country ||
      locationInfo.cityName
    );
  }, [regionalLocation, locationInfo]);

  // ── Scheduler: fire on prayers/settings change (debounced) ─
  const lastScheduleAt = useRef(0);
  const schedulingInFlight = useRef(false);

  const runScheduler = useCallback(async (reason: string) => {
    const now = Date.now();
    if (now - lastScheduleAt.current < SCHEDULE_DEBOUNCE_MS) return;
    if (schedulingInFlight.current) return;

    schedulingInFlight.current = true;
    lastScheduleAt.current = now;

    try {
      const settings = getNotificationSettings();
      if (!settings.masterEnabled) return;

      const auth = await notifee.getNotificationSettings();
      if (auth.authorizationStatus !== AuthorizationStatus.AUTHORIZED) {
        const granted = await requestNotificationPermissions();
        if (!granted) return;
      }

      const coords = getPrayerCoordinates();
      const reg = getRegionalLocationSettings();
      const regSettings = {
        enabled: reg.enabled,
        country: reg.country ?? '',
        state: reg.state ?? '',
        district: reg.district ?? '',
      };

      const nowMs = Date.now();
      const seen = new Set<string>();
      const window: CalculatedPrayer[] = [];

      for (let d = 0; d < ROLLING_DAYS; d++) {
        const target = new Date();
        target.setDate(target.getDate() + d);
        const dayPrayers = calculatePrayerTimes(
          coords.latitude,
          coords.longitude,
          getPrayerMadhab(),
          getPrayerMethod(),
          getPrayerOffsets(),
          getPrayerTimezone(),
          regSettings,
          target,
        );
        for (const p of dayPrayers) {
          if (p.timestamp <= nowMs) continue;
          const key = `${p.name}|${p.timestamp}`;
          if (seen.has(key)) continue;
          seen.add(key);
          window.push(p);
        }
      }

      console.log(`[Prayer] (${reason}) scheduling ${window.length} prayers`);
      await scheduleAllPrayerNotifications(window, settings);
    } catch (err) {
      console.error('[Prayer] scheduler error:', err);
    } finally {
      schedulingInFlight.current = false;
    }
  }, []);

  // Content-based dependency key for scheduling
  const scheduleKey = useMemo(() => {
    if (!prayers.length) return '';
    return JSON.stringify({
      p: prayers.map((p) => `${p.name}:${p.timestamp}`).join('|'),
      m: notificationSettings.masterEnabled,
      r: notificationSettings.preAzanReminder.enabled,
      rm: notificationSettings.preAzanReminder.minutesBefore,
      pp: Object.entries(notificationSettings.perPrayer)
        .map(([k, v]) => `${k}:${v.enabled}:${v.mode}:${v.sound}`)
        .join('|'),
    });
  }, [prayers, notificationSettings]);

  useEffect(() => {
    if (!scheduleKey) return;
    runScheduler('change');
  }, [scheduleKey, runScheduler]);

  // ── AppState: recompute on foreground ─────────────────────
  useEffect(() => {
    let prev: AppStateStatus = AppState.currentState;
    const sub = AppState.addEventListener('change', (next) => {
      const wasBackground = prev === 'background' || prev === 'inactive';
      prev = next;
      if (wasBackground && next === 'active') {
        // Recompute in case date rolled over
        const fresh = computePrayers({
          locationInfo,
          madhab,
          method,
          offsets,
          timezone,
          regionalLocation,
        });
        setPrayers(fresh);
        runScheduler('foreground');
      }
    });
    return () => sub.remove();
  }, [locationInfo, madhab, method, offsets, timezone, regionalLocation, runScheduler]);

  // ── Actions ────────────────────────────────────────────────
  const updateMadhab = useCallback((m: JuristicMethod) => {
    savePrayerMadhab(m);
    setMadhab(m);
  }, []);

  const updateMethod = useCallback((m: CalculationMethod) => {
    savePrayerMethod(m);
    setMethod(m);
  }, []);

  const updateTimezone = useCallback((tz: string) => {
    savePrayerTimezone(tz);
    setTimezone(tz);
  }, []);

  const adjustSingleOffset = useCallback(
    (key: keyof ManualOffsets, dir: 'inc' | 'dec') => {
      setOffsets((prevOffsets) => {
        const val = prevOffsets[key];
        const next = { ...prevOffsets, [key]: dir === 'inc' ? val + 1 : val - 1 };
        savePrayerOffsets(next);
        return next;
      });
    },
    [],
  );

  const refreshLocationCoordinates = useCallback(() => {
    setLocationInfo(getPrayerCoordinates());
  }, []);

  const updateRegionalEnabled = useCallback((enabled: boolean) => {
    setRegionalLocation((prev) => {
      const next = { ...prev, enabled };
      saveRegionalLocationSettings({
        enabled: next.enabled,
        country: next.country ?? '',
        state: next.state ?? '',
        district: next.district ?? '',
      });
      return next;
    });
  }, []);

  const updateRegionalCountry = useCallback((country: string | null) => {
    setRegionalLocation((prev) => {
      const next = { ...prev, country, state: null, district: null };
      saveRegionalLocationSettings({
        enabled: next.enabled,
        country: country ?? '',
        state: '',
        district: '',
      });
      return next;
    });
  }, []);

  const updateRegionalState = useCallback((state: string | null) => {
    setRegionalLocation((prev) => {
      const next = { ...prev, state, district: null };
      saveRegionalLocationSettings({
        enabled: next.enabled,
        country: next.country ?? '',
        state: state ?? '',
        district: '',
      });
      return next;
    });
  }, []);

  const updateRegionalDistrict = useCallback((district: string | null) => {
    setRegionalLocation((prev) => {
      const next = { ...prev, district };
      saveRegionalLocationSettings({
        enabled: next.enabled,
        country: next.country ?? '',
        state: next.state ?? '',
        district: district ?? '',
      });
      return next;
    });
  }, []);

  const updateNotificationSettings = useCallback((next: PrayerNotificationSettings) => {
    saveNotificationSettings(next);
    setNotificationSettingsState(next);
  }, []);

  const value: PrayerContextValue = useMemo(
    () => ({
      prayers,
      secondsRemaining,
      totalIntervalSeconds,
      currentDateString,
      cityName,
      settings: {
        madhab,
        method,
        timezone,
        offsets,
        regionalLocation,
        notificationSettings,
      },
      actions: {
        updateMadhab,
        updateMethod,
        updateTimezone,
        adjustSingleOffset,
        refreshLocationCoordinates,
        updateRegionalEnabled,
        updateRegionalCountry,
        updateRegionalState,
        updateRegionalDistrict,
        updateNotificationSettings,
      },
    }),
    [
      prayers,
      secondsRemaining,
      totalIntervalSeconds,
      currentDateString,
      cityName,
      madhab,
      method,
      timezone,
      offsets,
      regionalLocation,
      notificationSettings,
      updateMadhab,
      updateMethod,
      updateTimezone,
      adjustSingleOffset,
      refreshLocationCoordinates,
      updateRegionalEnabled,
      updateRegionalCountry,
      updateRegionalState,
      updateRegionalDistrict,
      updateNotificationSettings,
    ],
  );

  return <PrayerContext.Provider value={value}>{children}</PrayerContext.Provider>;
};

export const usePrayer = (): PrayerContextValue => {
  const ctx = useContext(PrayerContext);
  if (!ctx) {
    throw new Error('usePrayer must be used inside <PrayerProvider>');
  }
  return ctx;
};
