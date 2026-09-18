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
  makkah: 'azan_makkah',
  madinah: 'azan_madinah',
};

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
    importance: AndroidImportance.DEFAULT,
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
        mode,
        sound,
        timestamp: String(timestamp),
        // This flag is what our background handler uses to fire full azan:
        playAzan: mode === 'full_azan' ? 'true' : 'false',
      },
      android: {
        channelId,
        category: AndroidCategory.ALARM,
        importance: AndroidImportance.HIGH,
        visibility: AndroidVisibility.PUBLIC,
        pressAction: { id: 'default', launchActivity: 'default' },
        autoCancel: true,
        ongoing: false,
        // ⚠️ Must exist as a drawable in android/app/src/main/res/drawable/
        // If missing, Android shows a plain white square. Create a simple
        // monochrome bell icon named ic_notification.png (white, transparent bg).
        smallIcon: 'ic_notification',
        vibrationPattern:
          settings.vibrationEnabled && mode !== 'silent'
            ? getVibrationPattern(settings.vibrationPattern)
            : undefined,
        // NOTE: no `sound` here — the channel already defines it for short azan,
        // and for full azan the audio comes from TrackPlayer.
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
