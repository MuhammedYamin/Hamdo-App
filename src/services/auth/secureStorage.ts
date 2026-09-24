import * as Keychain from 'react-native-keychain';

/**
 * Refresh-token storage. Backed by iOS Keychain / Android Keystore via
 * react-native-keychain. Never touches MMKV / AsyncStorage.
 */
const SERVICE = 'com.hamdoo.auth.refresh';
const USERNAME = 'hamdoo'; // Keychain requires a username slot; unused.

const baseOpts = {
  service: SERVICE,
  accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
} as const;

export const secureStorage = {
  /**
   * Persist the refresh token.
   *
   */
  async saveRefreshToken(token: string): Promise<void> {
    try {
      await Keychain.setGenericPassword(USERNAME, token, {
        ...baseOpts,
        securityLevel: Keychain.SECURITY_LEVEL.SECURE_HARDWARE,
      });
    } catch {
      // Device lacks hardware-backed keystore. Fall back. The stored item
      // remains app-scoped (Android UID / iOS Keychain access group) and
      await Keychain.setGenericPassword(USERNAME, token, {
        ...baseOpts,
        securityLevel: Keychain.SECURITY_LEVEL.ANY,
      });
    }
  },

  /**
   * Read the stored refresh token, or null if none.
   * Never throws — a broken Keychain must not brick app boot.
   */
  async getRefreshToken(): Promise<string | null> {
    try {
      const creds = await Keychain.getGenericPassword({ service: SERVICE });
      if (!creds || typeof creds === 'string') return null;
      return creds.password || null;
    } catch (err) {
      if (__DEV__) console.warn('[secureStorage] read failed:', err);
      return null;
    }
  },

  /** Best-effort wipe. Idempotent, swallows errors. */
  async clearRefreshToken(): Promise<void> {
    try {
      await Keychain.resetGenericPassword({ service: SERVICE });
    } catch (err) {
      if (__DEV__) console.warn('[secureStorage] clear failed:', err);
    }
  },
} as const;
