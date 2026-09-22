import { useEffect, useCallback, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import notifee, { AuthorizationStatus } from '@notifee/react-native';

import {
  getPrayerCoordinates,
  getPrayerMadhab,
  getPrayerMethod,
  getPrayerOffsets,
  getPrayerTimezone,
  getRegionalLocationSettings,
  getNotificationSettings,
} from '../utils/storage';
import {
  calculatePrayerTimes,
  CalculatedPrayer,
} from '../services/prayerEngine';
import {
  scheduleAllPrayerNotifications,
  requestNotificationPermissions,
} from '../services/prayerNotificationService';

const ROLLING_DAYS = 7;
const MIN_RUN_INTERVAL_MS = 5_000;   // debounce window

let lastRunAt = 0;

export function usePrayerNotificationScheduler() {
  const isRunningRef = useRef(false);

  const run = useCallback(async (reason: string) => {
    // ── Debounce: skip if ran within the last N seconds
    const nowMs = Date.now();
    const sinceLast = nowMs - lastRunAt;
    if (sinceLast < MIN_RUN_INTERVAL_MS) {
      console.log(`[Scheduler] (${reason}) skipped — ran ${sinceLast}ms ago`);
      return;
    }

    // ── Single-flight: don't let two runs overlap
    if (isRunningRef.current) {
      console.log(`[Scheduler] (${reason}) skipped — already running`);
      return;
    }

    isRunningRef.current = true;
    lastRunAt = nowMs;

    try {
      const settings = getNotificationSettings();
      if (!settings.masterEnabled) {
        console.log(`[Scheduler] (${reason}) master disabled — skipping`);
        return;
      }

      const auth = await notifee.getNotificationSettings();
      if (auth.authorizationStatus !== AuthorizationStatus.AUTHORIZED) {
        console.log(`[Scheduler] (${reason}) requesting permission`);
        const granted = await requestNotificationPermissions();
        if (!granted) {
          console.log(`[Scheduler] (${reason}) permission denied — aborting`);
          return;
        }
      }

      const coords = getPrayerCoordinates();
      const madhab = getPrayerMadhab();
      const method = getPrayerMethod();
      const offsets = getPrayerOffsets();
      const timezone = getPrayerTimezone();
      const regional = getRegionalLocationSettings();

      const regionalSettings = {
        enabled: regional.enabled,
        country: regional.country ?? '',
        state: regional.state ?? '',
        district: regional.district ?? '',
      };

      const now = Date.now();
      const seen = new Set<string>();
      const allPrayers: CalculatedPrayer[] = [];

      for (let d = 0; d < ROLLING_DAYS; d++) {
        const targetDate = new Date();
        targetDate.setDate(targetDate.getDate() + d);

        const dayPrayers = calculatePrayerTimes(
          coords.latitude,
          coords.longitude,
          madhab,
          method,
          offsets,
          timezone,
          regionalSettings,
          targetDate,
        );

        for (const p of dayPrayers) {
          if (p.timestamp <= now) continue;
          const key = `${p.name}|${p.timestamp}`;
          if (seen.has(key)) continue;
          seen.add(key);
          allPrayers.push(p);
        }
      }

      console.log(
        `[Scheduler] (${reason}) scheduling ${allPrayers.length} prayers across ${ROLLING_DAYS} days`,
      );

      await scheduleAllPrayerNotifications(allPrayers, settings);
      console.log(`[Scheduler] (${reason}) done`);
    } catch (err) {
      console.error(`[Scheduler] (${reason}) failed:`, err);
    } finally {
      isRunningRef.current = false;
    }
  }, []);

  useEffect(() => {
    // Initial run after splash/init settles
    const initialTimer = setTimeout(() => run('mount'), 1500);

    // Only fire when coming FROM background/inactive TO active
    let prevState: AppStateStatus = AppState.currentState;
    const sub = AppState.addEventListener('change', (nextState) => {
      const wasBackground = prevState === 'background' || prevState === 'inactive';
      prevState = nextState;

      if (wasBackground && nextState === 'active') {
        run('foreground');
      }
    });

    return () => {
      clearTimeout(initialTimer);
      sub.remove();
    };
  }, [run]);
}
