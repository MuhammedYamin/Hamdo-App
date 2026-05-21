import { useState, useEffect, useCallback, useRef } from 'react';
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
  saveRegionalLocationSettings
} from '../utils/storage';
import { calculatePrayerTimes, CalculatedPrayer } from '../services/prayerEngine';

export interface RegionalLocationState {
  enabled: boolean;
  country: string | null;
  state: string | null;
  district: string | null;
}

export const usePrayerEngine = () => {
  //  Core State Hooks loaded  from MMKV
  const [madhab, setMadhab] = useState<JuristicMethod>(getPrayerMadhab());
  const [method, setMethod] = useState<CalculationMethod>(getPrayerMethod());
  const [timezone, setTimezone] = useState<string>(getPrayerTimezone());
  const [offsets, setOffsets] = useState<ManualOffsets>(getPrayerOffsets());
  const [prayers, setPrayers] = useState<CalculatedPrayer[]>([]);
  const [regionalLocation, setRegionalLocation] = useState<RegionalLocationState>(() => {
    const saved = getRegionalLocationSettings();
    return saved || { enabled: false, country: null, state: null, district: null };
  });
  const [secondsRemaining, setSecondsRemaining] = useState<number>(0);
  const [currentDateString, setCurrentDateString] = useState<string>('');
  const locationInfo = getPrayerCoordinates();

  const stateRef = useRef({ locationInfo, madhab, method, offsets, timezone, regionalLocation });
  useEffect(() => {
    stateRef.current = { locationInfo, madhab, method, offsets, timezone, regionalLocation };
  }, [locationInfo, madhab, method, offsets, timezone, regionalLocation]);

  // Wrapped in useCallback to prevent recursive re-runs across useEffect dependencies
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

  const computeNextPrayerCountdown = useCallback((activePrayers: CalculatedPrayer[]) => {
    const now = Date.now();
    const activeNext = activePrayers.find(p => p.isNext);

    if (activeNext) {
      const differenceInSeconds = Math.max(0, Math.floor((activeNext.timestamp - now) / 1000));
      setSecondsRemaining(differenceInSeconds);
    } else {
      setSecondsRemaining(3600);
    }
  }, []);

  // Synchronize human readable date title based on user-selected timezone
  useEffect(() => {
    const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' };
    const dateStr = new Intl.DateTimeFormat('en-US', { ...options, timeZone: timezone }).format(new Date());
    setCurrentDateString(dateStr);
  }, [timezone]);

  // Recalculate anytime a configuration state parameter or regional override updates
  useEffect(() => {
    const currentSetup = { locationInfo, madhab, method, offsets, timezone, regionalLocation };
    const updatedPrayers = runEngineRecalculation(currentSetup);
    computeNextPrayerCountdown(updatedPrayers);
  }, [madhab, method, timezone, offsets, regionalLocation, runEngineRecalculation, computeNextPrayerCountdown]);

  // Clock dynamic interval loop ticking down every second safely using the Ref layout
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

  // Core Mutator Setters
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

  // FIX 3: Push changes cleanly to MMKV storage when actions run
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

  // Utility to determine the most specific location name to display based on current regional settings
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
    currentDateString,
    cityName: getDynamicLocationName(),
    settings: {
      madhab,
      method,
      timezone,
      offsets,
      regionalLocation,
    },
    actions: {
      updateMadhab,
      updateMethod,
      updateTimezone,
      adjustSingleOffset,
      updateRegionalEnabled,
      updateRegionalCountry,
      updateRegionalState,
      updateRegionalDistrict
    }
  };
};