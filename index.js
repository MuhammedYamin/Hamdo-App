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
import { playAzan } from './src/services/azanPlayer';

// Fires when a scheduled notification is DELIVERED (i.e. prayer time hits)
notifee.onBackgroundEvent(async ({ type, detail }) => {
  const data = detail.notification?.data;

  // Handle delivery of a full-azan prayer notification
  if (type === EventType.DELIVERED && data?.playAzan === 'true' && data?.sound) {
    try {
      await playAzan(data.sound);
    } catch (err) {
      console.error('[BG] Azan play failed:', err);
    }
  }

  // Handle user tapping the notification → app opens, no extra action needed
  if (type === EventType.PRESS) {
    console.log('[BG] Notification pressed:', data?.prayerName);
  }
});
AppRegistry.registerComponent(appName, () => App);

TrackPlayer.registerPlaybackService(() => PlaybackService);
