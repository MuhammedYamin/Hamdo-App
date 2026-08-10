import TrackPlayer, {
  Capability,
  Event,
  AppKilledPlaybackBehavior,
} from 'react-native-track-player';
import { navigate } from '../utils/navigationService';

// Registered for background remote events from Notification Bar & Lock Screen
export const PlaybackService = async function () {
  TrackPlayer.addEventListener(Event.RemotePlay, () => TrackPlayer.play());
  TrackPlayer.addEventListener(Event.RemotePause, () => TrackPlayer.pause());
  TrackPlayer.addEventListener(Event.RemoteNext, () => {});
  TrackPlayer.addEventListener(Event.RemotePrevious, () => {});
  TrackPlayer.addEventListener(Event.RemoteStop, () => TrackPlayer.reset());

  // 🟢 Handles notification click if supported by event listener
  TrackPlayer.addEventListener(Event.RemoteDuck, () => {});
};

// Module-level flag to track setup state across screen renders
let isInitialized = false;

// Setup player configuration safely
export const setupTrackPlayer = async (): Promise<boolean> => {
  if (isInitialized) {
    return true;
  }

  try {
    // 1. Setup player instance
    await TrackPlayer.setupPlayer({});

    // 2. Configure Native Notification Player UI Options
    await TrackPlayer.updateOptions({
      android: {
        appKilledPlaybackBehavior:
          AppKilledPlaybackBehavior.StopPlaybackAndRemoveNotification,
      },
      capabilities: [
        Capability.Play,
        Capability.Pause,
        Capability.SkipToNext,
        Capability.SkipToPrevious,
        Capability.Stop,
      ],
      notificationCapabilities: [
        Capability.Play,
        Capability.Pause,
        Capability.SkipToNext,
        Capability.SkipToPrevious,
      ],
    });

    isInitialized = true;
    console.log('[TrackPlayer] Setup completed successfully');
    return true;
  } catch (error: any) {
    // If player is already initialized, treat it as success
    if (
      error?.message &&
      error.message.includes('already been initialized')
    ) {
      isInitialized = true;
      return true;
    }

    console.error('[TrackPlayer] Setup error:', error);
    return false;
  }
};
