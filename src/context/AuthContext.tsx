import React, {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
} from 'react';
import { setAuthHooks } from '../api/client';
import * as authApi from '../api/auth';
import { secureStorage } from '../services/auth/secureStorage';
import {
  tokenManager,
  configureTokenManager,
} from '../services/auth/tokenManager';
import type { ApiErrorCode } from '../types/api.types';
import type {
  LoginRequest,
  RegisterRequest,
  UpdateMeRequest,
  User,
} from '../types/auth.types';
import { Keyboard } from 'react-native';

// ─────────────────────────────────────────────────────────────
// State machine
//   booting        → we're checking Keychain on app launch
//   unauthenticated→ no session; login/register screens should show
//   authenticated  → we have a user + valid tokens
// ─────────────────────────────────────────────────────────────
type AuthState =
  | { status: 'booting'; user: null }
  | { status: 'unauthenticated'; user: null }
  | { status: 'authenticated'; user: User };

type AuthAction =
  | { type: 'BOOTSTRAP_COMPLETE'; user: User | null }
  | { type: 'AUTHENTICATED'; user: User }
  | { type: 'UPDATE_USER'; user: User }
  | { type: 'UNAUTHENTICATED' };

const authReducer = (state: AuthState, action: AuthAction): AuthState => {
  switch (action.type) {
    case 'BOOTSTRAP_COMPLETE':
      return action.user
        ? { status: 'authenticated', user: action.user }
        : { status: 'unauthenticated', user: null };
    case 'AUTHENTICATED':
      return { status: 'authenticated', user: action.user };
    case 'UPDATE_USER':
      // Ignore if we're not authenticated — prevents stale refreshes
      // (e.g. an in-flight getMe landing after logout) from resurrecting state.
      return state.status === 'authenticated'
        ? { status: 'authenticated', user: action.user }
        : state;
    case 'UNAUTHENTICATED':
      return { status: 'unauthenticated', user: null };
  }
};

// ─────────────────────────────────────────────────────────────
// Context value
// ─────────────────────────────────────────────────────────────
export type AuthContextValue = {
  status: AuthState['status'];
  user: User | null;
  // Derived flags — screen code reads these instead of poking at `user`.
  isAuthenticated: boolean;
  isEmailVerified: boolean;
  isScholar: boolean;
  // Actions — all async, all may throw ApiError
  signUp: (req: RegisterRequest) => Promise<void>;
  signIn: (req: LoginRequest) => Promise<void>;
  signOut: () => Promise<void>;
  verifyEmailOtp: (otp: string) => Promise<void>;
  resendVerificationOtp: () => Promise<void>;
  updateProfile: (patch: UpdateMeRequest) => Promise<void>;
  logoutAllDevices: () => Promise<void>;
  refreshUser: () => Promise<void>;
};

export const AuthContext = createContext<AuthContextValue | null>(null);

// ─────────────────────────────────────────────────────────────
// Provider
// ─────────────────────────────────────────────────────────────
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, dispatch] = useReducer(authReducer, {
    status: 'booting',
    user: null,
  });

  // Guard against double-bootstrap (React Strict Mode / HMR).
  const didBootstrap = useRef(false);

  // ── Session-death handler ──────────────────────────────────
  // Stable across renders. Wipes Keychain + memory, resets state.
  // Wired into both `client` (for TOKEN_EXPIRED's fatal cousins) and
  // `tokenManager` (for fatal refresh failures).
  const handleSessionDeath = useCallback(async (_code: ApiErrorCode) => {
    await tokenManager.clearTokens();
    dispatch({ type: 'UNAUTHENTICATED' });
  }, []);

  useEffect(() => {
    setAuthHooks({
      getAccessToken: () => tokenManager.getAccessToken(),
      refresh: () => tokenManager.refresh().then(() => undefined),
      onSessionDeath: handleSessionDeath,
    });
    configureTokenManager({ onSessionDeath: handleSessionDeath });
  }, [handleSessionDeath]);

  // ── Bootstrap on mount ─────────────────────────────────────
  useEffect(() => {
    if (didBootstrap.current) return;
    didBootstrap.current = true;

    let cancelled = false;
    (async () => {
      const session = await tokenManager.bootstrap();
      if (cancelled) return;
      dispatch({ type: 'BOOTSTRAP_COMPLETE', user: session?.user ?? null });
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // ── Actions ────────────────────────────────────────────────
  const signIn = useCallback(async (req: LoginRequest) => {
    const session = await authApi.login(req);
    Keyboard.dismiss();              // ← add
    await tokenManager.setSession(session);
    dispatch({ type: 'AUTHENTICATED', user: session.user });
  }, []);

  const signUp = useCallback(async (req: RegisterRequest) => {
    const session = await authApi.register(req);
    Keyboard.dismiss();              // ← add
    await tokenManager.setSession(session);
    dispatch({ type: 'AUTHENTICATED', user: session.user });
  }, []);

  /**
   * Best-effort server-side logout; local wipe always happens.
   * Idempotent — safe to call when already unauthenticated.
   */
  const signOut = useCallback(async () => {
    try {
      const rt = await secureStorage.getRefreshToken();
      if (rt) await authApi.logout({ refreshToken: rt });
    } catch (err) {
      // Network failure must NOT block the user from signing out locally.
      if (__DEV__) console.warn('[Auth] server logout failed:', err);
    } finally {
      await tokenManager.clearTokens();
      dispatch({ type: 'UNAUTHENTICATED' });
    }
  }, []);

  const verifyEmailOtp = useCallback(async (otp: string) => {
    const res = await authApi.verifyEmail({ otp });
    // Response carries a fresh access token but the SAME refresh token —
    // replace in memory only.
    tokenManager.setAccessToken(res.accessToken);
    dispatch({ type: 'UPDATE_USER', user: res.user });
  }, []);

  const resendVerificationOtp = useCallback(async () => {
    await authApi.resendVerification();
  }, []);

  const updateProfile = useCallback(async (patch: UpdateMeRequest) => {
    const user = await authApi.updateMe(patch);
    dispatch({ type: 'UPDATE_USER', user });
  }, []);

  const logoutAllDevices = useCallback(async () => {
    try {
      await authApi.logoutAll();
    } catch (err) {
      if (__DEV__) console.warn('[Auth] logout-all server call failed:', err);
    } finally {
      await tokenManager.clearTokens();
      dispatch({ type: 'UNAUTHENTICATED' });
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const user = await authApi.getMe();
    dispatch({ type: 'UPDATE_USER', user });
  }, []);

  // ── Memoised context value ─────────────────────────────────
  const value = useMemo<AuthContextValue>(
    () => ({
      status: state.status,
      user: state.user,
      isAuthenticated: state.status === 'authenticated',
      isEmailVerified: state.user?.emailVerified === true,
      isScholar: state.user?.role === 'SCHOLAR',
      signUp,
      signIn,
      signOut,
      verifyEmailOtp,
      resendVerificationOtp,
      updateProfile,
      logoutAllDevices,
      refreshUser,
    }),
    [
      state.status,
      state.user,
      signUp,
      signIn,
      signOut,
      verifyEmailOtp,
      resendVerificationOtp,
      updateProfile,
      logoutAllDevices,
      refreshUser,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
