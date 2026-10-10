// services/prayerNotificationService.ts

import notifee, {
  AndroidCategory,
  AndroidImportance,
  AndroidVisibility,
  AuthorizationStatus,
  TimestampTrigger,
  TriggerType,
} from '@notifee/react-native';
import { Platform } from 'react-native';

import { CalculatedPrayer } from './prayerEngine';
import {
  AzanSoundKey,
  PrayerNotificationSettings,
  PrayerNotificationMode,
} from '../utils/storage';

//  CONSTANTS

const PREFIX = 'prayer_';
const REMINDER_PREFIX = 'pre_prayer_';

// Native sound file names (must match android/app/src/main/res/raw/*)
// On Android: no extension. On iOS: include .mp3.
const AZAN_FILE: Record<AzanSoundKey, string> = {
  makkah: 'azan_makkah_short',
  madinah: 'azan_madinah_short',
};
// ─────────────── ADD NEAR THE TOP ───────────────
export const SNOOZE_MINUTES = 5;
export const ACTION_STOP_AZAN = 'stop_azan';
export const ACTION_SNOOZE = 'snooze_prayer';

// CHANNEL MANAGEMENT (Android only)
// Android requires per-mode channels so the user can mute one without muting all.

export async function ensureNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;

  // 1. FULL AZAN — silent channel; audio is played by TrackPlayer, not the notification
  for (const key of Object.keys(AZAN_FILE) as AzanSoundKey[]) {
    await notifee.createChannel({
      id: `prayer_full_azan_${key}`,
      name: `Full Azan — ${key === 'makkah' ? 'Makkah' : 'Madinah'}`,
      importance: AndroidImportance.HIGH,
      sound: undefined,
      vibration: false,
      lights: true,
      lightColor: '#31A55A',
    });
  }

  // 2. SHORT AZAN — plays the file directly as notification sound (OS caps ~30s)
  for (const key of Object.keys(AZAN_FILE) as AzanSoundKey[]) {
    await notifee.createChannel({
      id: `prayer_short_azan_${key}`,
      name: `Short Azan — ${key === 'makkah' ? 'Makkah' : 'Madinah'}`,
      importance: AndroidImportance.HIGH,
      sound: AZAN_FILE[key],
      vibration: true,
    });
  }

  // 3. VIBRATE-WAKE
  await notifee.createChannel({
    id: 'prayer_vibrate_wake',
    name: 'Vibrate Only',
    importance: AndroidImportance.HIGH,
    sound: undefined,
    vibration: true,
    vibrationPattern: [400, 600, 400, 600, 400, 600],
  });

  // 4. SOUND-ONLY — uses the phone's default notification sound
  await notifee.createChannel({
    id: 'prayer_sound_only',
    name: 'Notification Sound',
    importance: AndroidImportance.HIGH,
    sound: 'default',
  });

  // 5. SILENT
  await notifee.createChannel({
    id: 'prayer_silent',
    name: 'Silent Banner',
    importance: AndroidImportance.LOW,
  });

  // 6. PRE-AZAN REMINDER
  await notifee.createChannel({
    id: 'prayer_reminder',
    name: 'Pre-Azan Reminder',
    importance: AndroidImportance.DEFAULT,
  });
}


// Opens the OS channel settings so the user can pick any system sound
// and customize vibration / importance for that channel.
export async function openChannelSettings(channelId?: string): Promise<void> {
  try {
    await notifee.openNotificationSettings(channelId);
  } catch (err) {
    console.error('[NotifService] Failed to open channel settings:', err);
  }
}

// Returns the channel id that would be used for a given mode/sound.
// Exposed so the UI can pass the right one to openChannelSettings().
export function getChannelIdForMode(
  mode: PrayerNotificationMode,
  sound: AzanSoundKey,
): string {
  return resolveChannelId(mode, sound);
}

//  PERMISSIONS

export async function requestNotificationPermissions(): Promise<boolean> {
  const settings = await notifee.requestPermission();
  return (
    settings.authorizationStatus === AuthorizationStatus.AUTHORIZED ||
    settings.authorizationStatus === AuthorizationStatus.PROVISIONAL
  );
}

//  SCHEDULING

export async function scheduleAllPrayerNotifications(
  prayers: CalculatedPrayer[],
  settings: PrayerNotificationSettings,
): Promise<void> {
  await cancelAllPrayerNotifications();
  if (!settings.masterEnabled) return;

  await ensureNotificationChannels();

  const now = Date.now();

  for (const prayer of prayers) {
    // Skip already-passed prayers
    if (prayer.timestamp <= now) continue;

    const key = prayer.name.toLowerCase() as keyof typeof settings.perPrayer;
    const cfg = settings.perPrayer[key];
    if (!cfg || !cfg.enabled || cfg.mode === 'off') continue;

    // 1. Main prayer notification
    await scheduleSingleNotification({
      id: `${PREFIX}${prayer.name}_${prayer.timestamp}`,
      prayerName: prayer.name,
      arabic: prayer.Arabic,
      timeLabel: prayer.time,
      timestamp: prayer.timestamp,
      mode: cfg.mode,
      sound: cfg.sound,
      settings,
    });

    // 2. Pre-azan reminder
    if (settings.preAzanReminder.enabled) {
      const minutes = settings.preAzanReminder.minutesBefore;
      const reminderTs = prayer.timestamp - minutes * 60_000;
      if (reminderTs > now) {
        await scheduleReminderNotification(prayer, reminderTs, minutes);
      }
    }
  }
}

interface SingleNotifArgs {
  id: string;
  prayerName: string;
  arabic: string;
  timeLabel: string;
  timestamp: number;
  mode: PrayerNotificationMode;
  sound: AzanSoundKey;
  settings: PrayerNotificationSettings;
}

async function scheduleSingleNotification(args: SingleNotifArgs): Promise<void> {
  const { id, prayerName, arabic, timeLabel, timestamp, mode, sound, settings } = args;

  const channelId = resolveChannelId(mode, sound);

  const trigger: TimestampTrigger = {
    type: TriggerType.TIMESTAMP,
    timestamp,
    alarmManager: {
      allowWhileIdle: true,
    },
  };

  // iOS custom sounds need the extension; Android uses the channel's sound
  const iosSound =
    mode === 'short_azan'
      ? `${AZAN_FILE[sound]}.mp3`
      : mode === 'sound_only'
      ? 'default'
      : undefined;

  await notifee.createTriggerNotification(
    {
      id,
      title: `It's time for ${prayerName}`,
      body: `${arabic}  •  ${timeLabel}`,
      data: {
        prayerName,
        arabic,
        mode,
        sound,
        timestamp: String(timestamp),
        // This flag is what our background handler uses to fire full azan:
        playAzan: mode === 'full_azan' ? 'true' : 'false',
      },
      android: {
        channelId,
        category: AndroidCategory.ALARM,
        visibility: AndroidVisibility.PUBLIC,
        pressAction: { id: 'default', launchActivity: 'default' },
        autoCancel: true,
        ongoing: false,
        smallIcon: 'ic_notification',
        largeIcon: 'ic_launcher',
        color: '#31A55A',
        timestamp: timestamp,
        showTimestamp: true,
        vibrationPattern:
          settings.vibrationEnabled && mode !== 'silent'
            ? getVibrationPattern(settings.vibrationPattern)
            : undefined,
        actions: [
          // Stop only makes sense when audio is actively playing (full_azan)
          ...(mode === 'full_azan'
            ? [
                {
                  title: 'Stop Azan',
                  pressAction: { id: ACTION_STOP_AZAN },
                },
              ]
            : []),
          {
            title: `Snooze ${SNOOZE_MINUTES} min`,
            pressAction: { id: ACTION_SNOOZE },
          },
        ],
      },
      ios: {
        sound: iosSound,
        foregroundPresentationOptions: {
          alert: true,
          sound: mode !== 'silent' && mode !== 'vibrate_wake',
          badge: false,
        },
      },
    },
    trigger,
  );
}

async function scheduleReminderNotification(
  prayer: CalculatedPrayer,
  timestamp: number,
  minutesBefore: number,
): Promise<void> {
  await notifee.createTriggerNotification(
    {
      id: `${REMINDER_PREFIX}${prayer.name}_${timestamp}`,
      title: `${prayer.name} in ${minutesBefore} min`,
      body: `Get ready — ${prayer.Arabic} at ${prayer.time}`,
      data: { prayerName: prayer.name, isReminder: 'true' },
      android: {
        channelId: 'prayer_reminder',
        importance: AndroidImportance.DEFAULT,
        pressAction: { id: 'default', launchActivity: 'default' },
        smallIcon: 'ic_notification',
      },
      ios: { sound: 'default' },
    },
    { type: TriggerType.TIMESTAMP, timestamp },
  );
}

//  CANCEL

export async function cancelAllPrayerNotifications(): Promise<void> {
  const ids = await notifee.getTriggerNotificationIds();
  const targets = ids.filter(
    (id) => id.startsWith(PREFIX) || id.startsWith(REMINDER_PREFIX),
  );
  if (targets.length > 0) {
    await notifee.cancelTriggerNotifications(targets);
  }
}

//  HELPERS

function resolveChannelId(mode: PrayerNotificationMode, sound: AzanSoundKey): string {
  switch (mode) {
    case 'full_azan':    return `prayer_full_azan_${sound}`;
    case 'short_azan':   return `prayer_short_azan_${sound}`;
    case 'vibrate_wake': return 'prayer_vibrate_wake';
    case 'sound_only':   return 'prayer_sound_only';
    case 'silent':       return 'prayer_silent';
    default:             return 'prayer_silent';
  }
}

function getVibrationPattern(
  pattern: PrayerNotificationSettings['vibrationPattern'],
): number[] {
  switch (pattern) {
      case 'strong': return [500, 700, 500, 700, 500, 700];
      case 'long':   return [500, 1000, 500, 1000];
      default:       return [300, 500, 300, 500, 300, 500];
  }
}

// ─────────────────────────────────────────────────────────
// DEV ONLY — fire a single notification N seconds from now
// ─────────────────────────────────────────────────────────
export async function scheduleTestNotification(opts: {
  mode: PrayerNotificationMode;
  sound: AzanSoundKey;
  delaySeconds?: number;
  prayerName?: string;
  vibrationPattern?: PrayerNotificationSettings['vibrationPattern'];
}): Promise<string> {
  const {
    mode,
    sound,
    delaySeconds = 5,
    prayerName = 'Test',
    vibrationPattern = 'default',
  } = opts;

  await ensureNotificationChannels();

  const timestamp = Date.now() + delaySeconds * 1000;

  const settings: PrayerNotificationSettings = {
    masterEnabled: true,
    vibrationEnabled: true,
    vibrationPattern,
    preAzanReminder: { enabled: false, minutesBefore: 5 },
    perPrayer: {
      fajr:    { enabled: true, mode, sound },
      sunrise: { enabled: false, mode: 'off', sound },
      dhuhr:   { enabled: true, mode, sound },
      asr:     { enabled: true, mode, sound },
      maghrib: { enabled: true, mode, sound },
      isha:    { enabled: true, mode, sound },
    },
  };

  const id = `${PREFIX}TEST_${mode}_${timestamp}`;

  await scheduleSingleNotification({
    id,
    prayerName,
    arabic: 'الصلاة',
    timeLabel: new Date(timestamp).toLocaleTimeString(),
    timestamp,
    mode,
    sound,
    settings,
  });

  return id;
}

// ─────────────── SNOOZE HELPER ───────────────
export async function snoozePrayerFromNotification(
  data: Record<string, any>,
): Promise<void> {
  const prayerName = data?.prayerName;
  const mode = data?.mode as PrayerNotificationMode | undefined;
  const sound = data?.sound as AzanSoundKey | undefined;
  if (!prayerName || !mode || !sound) return;

  const timestamp = Date.now() + SNOOZE_MINUTES * 60_000;

  const settings: PrayerNotificationSettings = {
    masterEnabled: true,
    vibrationEnabled: true,
    vibrationPattern: 'default',
    preAzanReminder: { enabled: false, minutesBefore: 5 },
    perPrayer: {
      fajr:    { enabled: true, mode, sound },
      sunrise: { enabled: false, mode: 'off', sound },
      dhuhr:   { enabled: true, mode, sound },
      asr:     { enabled: true, mode, sound },
      maghrib: { enabled: true, mode, sound },
      isha:    { enabled: true, mode, sound },
    },
  };

  await scheduleSingleNotification({
    id: `${PREFIX}SNOOZE_${prayerName}_${timestamp}`,
    prayerName,
    arabic: data?.arabic || 'الصلاة',
    timeLabel: new Date(timestamp).toLocaleTimeString(),
    timestamp,
    mode,
    sound,
    settings,
  });
}
