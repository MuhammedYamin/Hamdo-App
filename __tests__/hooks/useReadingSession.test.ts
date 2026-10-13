// __tests__/hooks/useReadingSession.test.ts

// Mock the reading-session service so the hook's start/end calls are
// observable without touching MMKV.
const mockStart = jest.fn();
const mockEnd = jest.fn();

jest.mock('../../src/services/profile/readingSession', () => ({
  startSession: (...args: unknown[]) => mockStart(...args),
  endSession: (...args: unknown[]) => mockEnd(...args),
}));

import { AppState, type AppStateStatus } from 'react-native';
import { renderHook, act } from '@testing-library/react-native';
import { useReadingSession } from '../../src/hooks/useReadingSession';

// ─── AppState test harness ───
// We capture the real listener registered by the hook, then drive
// transitions manually. No mocking of the react-native package — that
// would pull in native TurboModules we can't resolve in Jest.
type Listener = (state: AppStateStatus) => void;

let capturedListeners: Listener[] = [];
let currentStateRef: AppStateStatus = 'active';

beforeEach(() => {
  mockStart.mockReset();
  mockEnd.mockReset();
  capturedListeners = [];
  currentStateRef = 'active';

  // `currentState` is a getter on the real AppState — replace it so the
  // hook reads our value at mount.
  Object.defineProperty(AppState, 'currentState', {
    configurable: true,
    get: () => currentStateRef,
  });

  jest
    .spyOn(AppState, 'addEventListener')
    .mockImplementation(
      (_event: string, cb: (state: AppStateStatus) => void) => {
        capturedListeners.push(cb);
        return {
          remove: () => {
            capturedListeners = capturedListeners.filter((l) => l !== cb);
          },
        } as unknown as ReturnType<typeof AppState.addEventListener>;
      },
    );
});

const transitionTo = (state: AppStateStatus) => {
  currentStateRef = state;
  capturedListeners.forEach((l) => l(state));
};

// ─────────────────────────────────────────────────────────────
describe('useReadingSession', () => {
  it('starts a session on mount when the app is active', async () => {
    await renderHook(() => useReadingSession('quran'));

    expect(mockStart).toHaveBeenCalledTimes(1);
    expect(mockStart).toHaveBeenCalledWith('quran');
    expect(mockEnd).not.toHaveBeenCalled();
  });

  it('passes the correct type through to the service', async () => {
    await renderHook(() => useReadingSession('kitab'));
    expect(mockStart).toHaveBeenCalledWith('kitab');
  });

  it('ends the session on unmount', async () => {
    const { unmount } = await renderHook(() => useReadingSession('quran'));
    expect(mockStart).toHaveBeenCalledTimes(1);

    await act(async () => {
      unmount();
    });

    expect(mockEnd).toHaveBeenCalledTimes(1);
  });

  it('ends the session when the app goes to background', async () => {
    await renderHook(() => useReadingSession('quran'));

    await act(async () => {
      transitionTo('background');
    });

    expect(mockEnd).toHaveBeenCalledTimes(1);
    expect(mockStart).toHaveBeenCalledTimes(1);
  });

  it('starts a fresh session when the app returns to foreground', async () => {
    await renderHook(() => useReadingSession('quran'));

    await act(async () => {
      transitionTo('background');
    });
    await act(async () => {
      transitionTo('active');
    });

    expect(mockStart).toHaveBeenCalledTimes(2);
    expect(mockEnd).toHaveBeenCalledTimes(1);
  });

  it('does not double-end when the app transitions inactive → background', async () => {
    // iOS path: active → inactive → background on the way out.
    await renderHook(() => useReadingSession('quran'));

    await act(async () => {
      transitionTo('inactive');
    });
    expect(mockEnd).toHaveBeenCalledTimes(1);

    await act(async () => {
      transitionTo('background');
    });
    // Session already ended at 'inactive'; the background hop is a no-op.
    expect(mockEnd).toHaveBeenCalledTimes(1);
  });

  it('handles a full background/return cycle without leaking sessions', async () => {
    const { unmount } = await renderHook(() => useReadingSession('kitab'));

    await act(async () => {
      transitionTo('background');
    });
    await act(async () => {
      transitionTo('active');
    });
    await act(async () => {
      transitionTo('background');
    });
    await act(async () => {
      transitionTo('active');
    });

    await act(async () => {
      unmount();
    });

    // Three sessions started, three ended.
    expect(mockStart).toHaveBeenCalledTimes(3);
    expect(mockEnd).toHaveBeenCalledTimes(3);
  });
});
