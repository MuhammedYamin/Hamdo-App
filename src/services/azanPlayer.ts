// services/azanPlayer.ts

import TrackPlayer, { Event, State } from 'react-native-track-player';
import { setupTrackPlayer } from './audioService'; // adjust path to your existing file
import { AzanSoundKey } from '../utils/storage';

// ─── AZAN ASSETS ──────────────────────────────────────────────
// These require() paths must point to files inside your JS bundle.
// Put azan_makkah.mp3 and azan_madinah.mp3 in  assets/audio/
const AZAN_ASSETS: Record<AzanSoundKey, any> = {
  makkah: require('../../assets/audio/azan_makkah.mp3'),
  madinah: require('../../assets/audio/azan_madinah.mp3'),
};

let isPlaying = false;
let completionListenerAttached = false;

// One-time listener: resets isPlaying when azan finishes naturally
function attachCompletionListener() {
  if (completionListenerAttached) return;
  completionListenerAttached = true;

  TrackPlayer.addEventListener(Event.PlaybackState, (evt) => {
    if (evt.state === State.Ended || evt.state === State.Stopped) {
      isPlaying = false;
    }
  });
}

// ─── PUBLIC API ───────────────────────────────────────────────

export async function playAzan(sound: AzanSoundKey): Promise<void> {
  if (isPlaying) {
    console.log('[AzanPlayer] Azan already playing, skipping');
    return;
  }

  try {
    // 1. Ensure TrackPlayer is up
    const ready = await setupTrackPlayer();
    if (!ready) {
      console.warn('[AzanPlayer] TrackPlayer not ready');
      return;
    }

    attachCompletionListener();

    // 2. Stop any currently-playing Quran/audio (this clears the queue)
    await TrackPlayer.reset();

    // 3. Add azan track and play
    await TrackPlayer.add({
      id: `azan_${sound}_${Date.now()}`,
      url: AZAN_ASSETS[sound],
      title: sound === 'makkah' ? 'Azan — Makkah' : 'Azan — Madinah',
      artist: 'Hamdoo',
      album: 'Prayer',
      isAzan: true, // custom field; useful if you filter tracks later
    });

    await TrackPlayer.setVolume(1.0);
    await TrackPlayer.play();

    isPlaying = true;
    console.log(`[AzanPlayer] Playing azan: ${sound}`);
  } catch (err) {
    console.error('[AzanPlayer] Failed to play azan:', err);
    isPlaying = false;
  }
}

export async function stopAzan(): Promise<void> {
  if (!isPlaying) return;
  try {
    await TrackPlayer.reset();
  } catch (err) {
    console.error('[AzanPlayer] Stop error:', err);
  } finally {
    isPlaying = false;
  }
}

export function isAzanPlaying(): boolean {
  return isPlaying;
}
