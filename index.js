/**
 * @format
 */
if (__DEV__) {
  require('./src/config/ReactotronConfig');
}
import { AppRegistry } from 'react-native';
import App from './App';
import TrackPlayer from 'react-native-track-player';
import { name as appName } from './app.json';
import { PlaybackService } from './src/services/audioService';
import notifee, { EventType } from '@notifee/react-native';
import { playAzan, stopAzan } from './src/services/azanPlayer';
import {
  ACTION_STOP_AZAN,
  ACTION_SNOOZE,
  snoozePrayerFromNotification,
} from './src/services/prayerNotificationService';

// Fires when a scheduled notification is DELIVERED (i.e. prayer time hits)
notifee.onBackgroundEvent(async ({ type, detail }) => {
  const data = detail.notification && detail.notification.data;
  const actionId = detail.pressAction && detail.pressAction.id;

  // ─── Notif delivered ───────────────────────────────
  if (type === EventType.DELIVERED) {
    if (data && data.playAzan === 'true' && data.sound) {
      try {
        await playAzan(data.sound);
      } catch (err) {
        console.error('[BG] Azan play failed:', err);
      }
    }
    return;
  }

  // ─── User tapped an action button ──────────────────
  if (type === EventType.ACTION_PRESS) {
    if (actionId === ACTION_STOP_AZAN) {
      try {
        await stopAzan();
      } catch (err) {
        console.error('[BG] Stop azan failed:', err);
      }
      // Dismiss the notification that hosted the action
      if (detail.notification?.id) {
        await notifee.cancelNotification(detail.notification.id);
      }
      return;
    }

    if (actionId === ACTION_SNOOZE && data) {
      try {
        await snoozePrayerFromNotification(data);
      } catch (err) {
        console.error('[BG] Snooze failed:', err);
      }
      if (detail.notification?.id) {
        await notifee.cancelNotification(detail.notification.id);
      }
      return;
    }
  }

  // ─── User tapped the notification body ─────────────
  if (type === EventType.PRESS) {
    // launchActivity: 'default' already handles opening the app.
    // Nothing else to do here.
  }
});

AppRegistry.registerComponent(appName, () => App);

TrackPlayer.registerPlaybackService(() => PlaybackService);
