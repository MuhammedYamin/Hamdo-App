import TrackPlayer, {
  Capability,
  Event,
  AppKilledPlaybackBehavior,
} from 'react-native-track-player';
import { getSurahByNumber } from '../services/surahPageMapping';
import { getSurahAudioUrl } from '../utils/quranAudio';
import { isNetworkConnected, showOfflineToast } from '../utils/network';

export const PlaybackService = async function () {
  TrackPlayer.addEventListener(Event.RemotePlay, () => TrackPlayer.play());
  TrackPlayer.addEventListener(Event.RemotePause, () => TrackPlayer.pause());
  TrackPlayer.addEventListener(Event.RemoteStop, () => TrackPlayer.reset());

  TrackPlayer.addEventListener(Event.RemoteNext, async () => {
    try {
      const connected = await isNetworkConnected();
      if (!connected) {
        showOfflineToast('No internet connection.');
        return;
      }

      const activeTrack = await TrackPlayer.getActiveTrack();
      if (!activeTrack?.surah?.number || !activeTrack?.reciter) return;

      const currentSurahNumber = activeTrack.surah.number;
      if (currentSurahNumber >= 114) return;

      const nextSurah = getSurahByNumber(currentSurahNumber + 1);
      if (!nextSurah) return;

      const reciter = activeTrack.reciter;
      const url = getSurahAudioUrl(nextSurah.number, reciter.serverUrl);

      await TrackPlayer.reset();
      await TrackPlayer.add({
        id: `surah-${nextSurah.number}-${reciter.id}`,
        url,
        title: nextSurah.nameTransliterated,
        artist: reciter.name,
        album: `Surah ${nextSurah.number}`,
        surah: nextSurah,
        reciter,
      });
      await TrackPlayer.play();
    } catch (error) {
      console.error('[PlaybackService] Error handling RemoteNext:', error);
    }
  });

  TrackPlayer.addEventListener(Event.RemotePrevious, async () => {
    try {
      const connected = await isNetworkConnected();
      if (!connected) {
        showOfflineToast('No internet connection.');
        return;
      }

      const activeTrack = await TrackPlayer.getActiveTrack();
      if (!activeTrack?.surah?.number || !activeTrack?.reciter) return;

      const currentSurahNumber = activeTrack.surah.number;
      if (currentSurahNumber <= 1) return;

      const prevSurah = getSurahByNumber(currentSurahNumber - 1);
      if (!prevSurah) return;

      const reciter = activeTrack.reciter;
      const url = getSurahAudioUrl(prevSurah.number, reciter.serverUrl);

      await TrackPlayer.reset();
      await TrackPlayer.add({
        id: `surah-${prevSurah.number}-${reciter.id}`,
        url,
        title: prevSurah.nameTransliterated,
        artist: reciter.name,
        album: `Surah ${prevSurah.number}`,
        surah: prevSurah,
        reciter,
      });
      await TrackPlayer.play();
    } catch (error) {
      console.error('[PlaybackService] Error handling RemotePrevious:', error);
    }
  });

  TrackPlayer.addEventListener(Event.RemoteDuck, () => {});
};

let isInitialized = false;

export const setupTrackPlayer = async (): Promise<boolean> => {
  if (isInitialized) {
    return true;
  }

  try {
    await TrackPlayer.setupPlayer({});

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
    return true;
  } catch (error: any) {
    if (
      error?.message &&
      (error.message.includes('already been initialized') ||
        error.message.includes('already initialized'))
    ) {
      isInitialized = true;
      return true;
    }

    console.error('[TrackPlayer] Setup error:', error);
    return false;
  }
};
