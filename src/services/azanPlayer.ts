// services/azanPlayer.ts

import TrackPlayer, { Event, State } from 'react-native-track-player';
import { setupTrackPlayer } from './audioService';
import { AzanSoundKey } from '../utils/storage';

// ─── AZAN ASSETS ─────────────────────────────────────────────
const AZAN_ASSETS: Record<AzanSoundKey, any> = {
  makkah: require('../../assets/audio/azan_makkah.mp3'),
  madinah: require('../../assets/audio/azan_madinah.mp3'),
};

// Debounce guard — prevents duplicate triggers from
// (a) Notifee's DELIVERED + PRESS firing together
// (b) Cold-start + warm-start handlers both running
let azanRequestLocked = false;
let completionAttached = false;

function attachCompletionListener() {
  if (completionAttached) return;
  completionAttached = true;

  TrackPlayer.addEventListener(Event.PlaybackState, (evt) => {
    if (
      evt.state === State.Ended ||
      evt.state === State.Stopped ||
      evt.state === State.None
    ) {
      azanRequestLocked = false;
      console.log('[AzanPlayer] playback ended — lock released');
    }
  });
}

// ─── PUBLIC API ──────────────────────────────────────────────

export async function playAzan(sound: AzanSoundKey): Promise<void> {
  // Debounce: ignore duplicates within a 3-second window
  if (azanRequestLocked) {
    console.log('[AzanPlayer] duplicate request within debounce — ignoring');
    return;
  }
  azanRequestLocked = true;
  setTimeout(() => {
    // Auto-release the debounce after 3s even if playback never started.
    // This keeps the lock from getting stuck on failure.
    if (azanRequestLocked) {
      console.log('[AzanPlayer] debounce auto-released after 3s');
      azanRequestLocked = false;
    }
  }, 3000);

  try {
    // Ensure player is warmed up
    const ready = await setupTrackPlayer();
    if (!ready) {
      console.warn('[AzanPlayer] TrackPlayer not ready — bailing');
      azanRequestLocked = false;
      return;
    }

    attachCompletionListener();

    // ── 1. Hard reset the queue (clears position, state, stale tracks)
    await TrackPlayer.reset();

    // ── 2. Set volume explicitly (some Android builds reset it on reset)
    await TrackPlayer.setVolume(1.0);

    // ── 3. Queue the azan
    await TrackPlayer.add({
      id: `azan_${sound}_${Date.now()}`,
      url: AZAN_ASSETS[sound],
      title: sound === 'makkah' ? 'Azan — Makkah' : 'Azan — Madinah',
      artist: 'Hamdoo',
      album: 'Prayer',
      isAzan: true,
    });

    // ── 4. Force position to 0 — protects against any cached position
    await TrackPlayer.seekTo(0);

    // ── 5. Start playback
    await TrackPlayer.play();

    console.log(`[AzanPlayer] ▶ playing azan: ${sound}`);
  } catch (err) {
    console.error('[AzanPlayer] play failed:', err);
    azanRequestLocked = false;
  }
}

export async function stopAzan(): Promise<void> {
  try {
    await TrackPlayer.reset();
    console.log('[AzanPlayer]  stopped');
  } catch (err) {
    console.error('[AzanPlayer] stop error:', err);
  } finally {
    azanRequestLocked = false;
  }
}

export async function pauseAzan(): Promise<void> {
  try {
    await TrackPlayer.pause();
  } catch (err) {
    console.error('[AzanPlayer] pause error:', err);
  }
}

export function isAzanPlaying(): boolean {
  return azanRequestLocked;
}
