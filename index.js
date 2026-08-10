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

AppRegistry.registerComponent(appName, () => App);

TrackPlayer.registerPlaybackService(() => PlaybackService);
