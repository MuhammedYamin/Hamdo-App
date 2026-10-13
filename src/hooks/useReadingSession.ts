import { useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import {
  startSession,
  endSession,
  type ReadingSessionType,
} from '../services/profile/readingSession';

/**
 * Tracks a reading session for the duration the reader is open AND the
 * app is in the foreground.
 *
 * Lifecycle:
 *   mount + app-active       → startSession
 *   app → background/inactive → endSession
 *   app → active             → startSession
 *   unmount                  → endSession
 *
 * Why AppState matters: a user who reads for 10 minutes, backgrounds the
 * app, and returns 2 hours later must NOT be credited with 2h10m. The
 * session ends the moment the app leaves the foreground and a fresh one
 * starts when they come back. The underlying service caps each session
 * at 4 hours as a safety net for the rare missed event.
 *
 * idempotent — startSession/endSession are safe to call repeatedly.
 */
export const useReadingSession = (type: ReadingSessionType): void => {
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);
  const isActiveRef = useRef(false);

  useEffect(() => {
    // Session begins only if we're actually in the foreground.
    if (appStateRef.current === 'active') {
      startSession(type);
      isActiveRef.current = true;
    }

    const sub = AppState.addEventListener('change', (next) => {
      const prev = appStateRef.current;
      appStateRef.current = next;

      if (prev === 'active' && next !== 'active') {
        // Left the foreground — stop the clock.
        if (isActiveRef.current) {
          endSession();
          isActiveRef.current = false;
        }
      } else if (prev !== 'active' && next === 'active') {
        // Returned — begin a new session.
        startSession(type);
        isActiveRef.current = true;
      }
      // Transitions between non-active states (inactive→background) are
      // no-ops — the session is already stopped.
    });

    return () => {
      sub.remove();
      if (isActiveRef.current) {
        endSession();
        isActiveRef.current = false;
      }
    };
  }, [type]);
};
