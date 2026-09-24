import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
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

export interface RegionalLocationState {
  enabled: boolean;
  country: string | null;
  state: string | null;
  district: string | null;
}

export const usePrayerEngine = () => {
  // Core State Hooks loaded from Storage
  const [locationInfo, setLocationInfo] = useState(() => getPrayerCoordinates());
  const [madhab, setMadhab] = useState<JuristicMethod>(() => getPrayerMadhab());
  const [method, setMethod] = useState<CalculationMethod>(() => getPrayerMethod());
  const [timezone, setTimezone] = useState<string>(() => getPrayerTimezone());
  const [offsets, setOffsets] = useState<ManualOffsets>(() => getPrayerOffsets());
  const [regionalLocation, setRegionalLocation] = useState<RegionalLocationState>(() => {
    const saved = getRegionalLocationSettings();
    return saved || { enabled: false, country: null, state: null, district: null };
  });

  const [prayers, setPrayers] = useState<CalculatedPrayer[]>(() => {
    // Compute synchronously on first render — no skeleton flash
    try {
      return calculatePrayerTimes(
        locationInfo.latitude,
        locationInfo.longitude,
        madhab,
        method,
        offsets,
        timezone,
        {
          enabled: regionalLocation.enabled,
          country: regionalLocation.country ?? '',
          state: regionalLocation.state ?? '',
          district: regionalLocation.district ?? '',
        },
      );
    } catch (e) {
      console.error('[PrayerEngine] sync init failed:', e);
      return [];
    }
  });

  const [notificationSettings, setNotificationSettingsState] =
    useState<PrayerNotificationSettings>(() => getNotificationSettings());

  const [secondsRemaining, setSecondsRemaining] = useState<number>(0);
  const [totalIntervalSeconds, setTotalIntervalSeconds] = useState<number>(14400); // Default 4 hours
  const [currentDateString, setCurrentDateString] = useState<string>('');

  const stateRef = useRef({ locationInfo, madhab, method, offsets, timezone, regionalLocation, notificationSettings });

  useEffect(() => {
    stateRef.current = { locationInfo, madhab, method, offsets, timezone, regionalLocation, notificationSettings };
  }, [locationInfo, madhab, method, offsets, timezone, regionalLocation, notificationSettings]);

  // Recalculate prayer list from active configuration
  const runEngineRecalculation = useCallback((customState?: typeof stateRef.current) => {
    const activeState = customState || stateRef.current;

    const freshPrayers = calculatePrayerTimes(
      activeState.locationInfo.latitude,
      activeState.locationInfo.longitude,
      activeState.madhab,
      activeState.method,
      activeState.offsets,
      activeState.timezone,
      {
        enabled: activeState.regionalLocation.enabled,
        country: activeState.regionalLocation.country ?? '',
        state: activeState.regionalLocation.state ?? '',
        district: activeState.regionalLocation.district ?? '',
      }
    );
    setPrayers(freshPrayers);
    return freshPrayers;
  }, []);

  // Compute remaining seconds AND total interval duration for accurate arc progress
  const computeNextPrayerCountdown = useCallback((activePrayers: CalculatedPrayer[]) => {
    const now = Date.now();
    const activeNextIndex = activePrayers.findIndex(p => p.isNext);

    if (activeNextIndex !== -1) {
      const activeNext = activePrayers[activeNextIndex];
      const differenceInSeconds = Math.max(0, Math.floor((activeNext.timestamp - now) / 1000));

      let previousTimestamp: number;
      if (activeNextIndex > 0) {
        previousTimestamp = activePrayers[activeNextIndex - 1].timestamp;
      } else {
        previousTimestamp = activeNext.timestamp - 9 * 3600 * 1000;
      }

      const totalSeconds = Math.max(1, Math.floor((activeNext.timestamp - previousTimestamp) / 1000));

      setSecondsRemaining(differenceInSeconds);
      setTotalIntervalSeconds(totalSeconds);
    } else if (activePrayers.length > 0) {
      // All of today's prayers have passed (i.e. we're after Isha).
      // Next prayer is tomorrow's Fajr — approximate it as today's Fajr + 24h.
      const todayFajr = activePrayers[0];
      const todayIsha = activePrayers[activePrayers.length - 1];
      const nextFajrTimestamp = todayFajr.timestamp + 24 * 3600 * 1000;

      const differenceInSeconds = Math.max(0, Math.floor((nextFajrTimestamp - now) / 1000));
      const totalSeconds = Math.max(1, Math.floor((nextFajrTimestamp - todayIsha.timestamp) / 1000));

      setSecondsRemaining(differenceInSeconds);
      setTotalIntervalSeconds(totalSeconds);
    } else {
      setSecondsRemaining(3600);
      setTotalIntervalSeconds(3600);
    }
  }, []);
  // Synchronize human-readable date title based on user-selected timezone
  useEffect(() => {
    const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' };
    try {
      const dateStr = new Intl.DateTimeFormat('en-US', { ...options, timeZone: timezone }).format(new Date());
      setCurrentDateString(dateStr);
    } catch {
      const dateStr = new Intl.DateTimeFormat('en-US', options).format(new Date());
      setCurrentDateString(dateStr);
    }
  }, [timezone]);

  // Recalculate prayer schedule when state properties change
  useEffect(() => {
    const currentSetup = { locationInfo, madhab, method, offsets, timezone, regionalLocation, notificationSettings };
    const updatedPrayers = runEngineRecalculation(currentSetup);
    computeNextPrayerCountdown(updatedPrayers);
  }, [locationInfo, madhab, method, timezone, offsets, regionalLocation, runEngineRecalculation, computeNextPrayerCountdown, notificationSettings]);


  // Stable content-based key so the effect only re-runs when values actually change
  const scheduleKey = useMemo(() => {
    if (!prayers.length || !notificationSettings) return '';
    return JSON.stringify({
      // Prayer timestamps — unique per prayer
      p: prayers.map(p => `${p.name}:${p.timestamp}`).join('|'),
      // Notification settings that affect scheduling
      master: notificationSettings.masterEnabled,
      preAzan: notificationSettings.preAzanReminder.enabled,
      preAzanMin: notificationSettings.preAzanReminder.minutesBefore,
      vib: notificationSettings.vibrationEnabled,
      perPrayer: Object.entries(notificationSettings.perPrayer)
        .map(([k, v]) => `${k}:${v.enabled}:${v.mode}:${v.sound}`)
        .join('|'),
    });
  }, [prayers, notificationSettings]);

  useEffect(() => {
    if (!scheduleKey) return;   // don't run until both are ready
    scheduleAllPrayerNotifications(prayers, notificationSettings).catch((err) => {
      console.error('[Scheduler] failed:', err);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scheduleKey]);

  // ── Request OS permission once on first mount
  useEffect(() => {
    requestNotificationPermissions().catch(() => {});
  }, []);

  // Clock dynamic interval ticking down every second
  useEffect(() => {
    const timerInterval = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          const fresh = runEngineRecalculation();
          computeNextPrayerCountdown(fresh);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerInterval);
  }, [runEngineRecalculation, computeNextPrayerCountdown]);

  // Storage and State Update Actions
  const updateMadhab = (newMadhab: JuristicMethod) => {
    savePrayerMadhab(newMadhab);
    setMadhab(newMadhab);
  };

  const updateMethod = (newMethod: CalculationMethod) => {
    savePrayerMethod(newMethod);
    setMethod(newMethod);
  };

  const updateTimezone = (newTz: string) => {
    savePrayerTimezone(newTz);
    setTimezone(newTz);
  };

  const adjustSingleOffset = (prayerKey: keyof ManualOffsets, direction: 'inc' | 'dec') => {
    const currentVal = offsets[prayerKey];
    const updatedValue = direction === 'inc' ? currentVal + 1 : currentVal - 1;
    const newOffsets = { ...offsets, [prayerKey]: updatedValue };

    savePrayerOffsets(newOffsets);
    setOffsets(newOffsets);
  };

  const refreshLocationCoordinates = () => {
    setLocationInfo(getPrayerCoordinates());
  };

  const updateRegionalEnabled = (enabled: boolean) => {
    setRegionalLocation(prev => {
      const next = { ...prev, enabled };
      saveRegionalLocationSettings({
        enabled: next.enabled,
        country: next.country ?? '',
        state: next.state ?? '',
        district: next.district ?? '',
      });
      return next;
    });
  };

  const updateRegionalCountry = (country: string | null) => {
    setRegionalLocation(prev => {
      const next = { ...prev, country, state: null, district: null };
      saveRegionalLocationSettings({
        enabled: next.enabled,
        country: country ?? '',
        state: '',
        district: '',
      });
      return next;
    });
  };

  const updateRegionalState = (state: string | null) => {
    setRegionalLocation(prev => {
      const next = { ...prev, state, district: null };
      saveRegionalLocationSettings({
        enabled: next.enabled,
        country: next.country ?? '',
        state: state ?? '',
        district: '',
      });
      return next;
    });
  };

  const updateRegionalDistrict = (district: string | null) => {
    setRegionalLocation(prev => {
      const next = { ...prev, district };
      saveRegionalLocationSettings({
        enabled: next.enabled,
        country: next.country ?? '',
        state: next.state ?? '',
        district: district ?? '',
      });
      return next;
    });
  };

  const getDynamicLocationName = () => {
    if (!regionalLocation.enabled) {
      return locationInfo.cityName;
    }
    if (regionalLocation.district) {
      return regionalLocation.district;
    }
    if (regionalLocation.state) {
      return regionalLocation.state;
    }
    if (regionalLocation.country) {
      return regionalLocation.country;
    }
    return locationInfo.cityName;
  };

  return {
    prayers,
    secondsRemaining,
    totalIntervalSeconds,
    currentDateString,
    cityName: getDynamicLocationName(),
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
      updateNotificationSettings: (next: PrayerNotificationSettings) => {
         saveNotificationSettings(next);
         setNotificationSettingsState(next);
       },
    },
  };
};
