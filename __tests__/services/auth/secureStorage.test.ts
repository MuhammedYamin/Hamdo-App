// __tests__/services/auth/secureStorage.test.ts

jest.mock('react-native-keychain', () => {
  const store: Record<string, string> = {};

  const setGenericPassword = jest.fn(
    async (_u: string, pw: string, opts: { service: string }) => {
      store[opts.service] = pw;
      return { service: opts.service, storage: 'test' };
    },
  );
  const getGenericPassword = jest.fn(async (opts: { service: string }) => {
    const pw = store[opts.service];
    return pw
      ? { username: 'hamdoo', password: pw, service: opts.service, storage: 'test' }
      : false;
  });
  const resetGenericPassword = jest.fn(async (opts: { service: string }) => {
    delete store[opts.service];
    return true;
  });

  return {
    __store: store,
    setGenericPassword,
    getGenericPassword,
    resetGenericPassword,
    ACCESSIBLE: {
      WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'AccessibleWhenUnlockedThisDeviceOnly',
    },
    SECURITY_LEVEL: {
      SECURE_HARDWARE: 'SECURE_HARDWARE',
      SECURE_SOFTWARE: 'SECURE_SOFTWARE',
      ANY: 'ANY',
    },
  };
});

import * as Keychain from 'react-native-keychain';
import { secureStorage } from '../../../src/services/auth/secureStorage';

const keychainMock = Keychain as unknown as {
  __store: Record<string, string>;
  setGenericPassword: jest.Mock;
  getGenericPassword: jest.Mock;
  resetGenericPassword: jest.Mock;
};

beforeEach(() => {
  for (const k of Object.keys(keychainMock.__store)) delete keychainMock.__store[k];
  jest.clearAllMocks();

  // Reinstall default implementations (clearAllMocks wipes call history only,
  // but tests below use mockRejectedValueOnce which needs a baseline).
  keychainMock.setGenericPassword.mockImplementation(
    async (_u: string, pw: string, opts: { service: string }) => {
      keychainMock.__store[opts.service] = pw;
      return { service: opts.service, storage: 'test' };
    },
  );
  keychainMock.getGenericPassword.mockImplementation(
    async (opts: { service: string }) => {
      const pw = keychainMock.__store[opts.service];
      return pw
        ? { username: 'hamdoo', password: pw, service: opts.service, storage: 'test' }
        : false;
    },
  );
  keychainMock.resetGenericPassword.mockImplementation(
    async (opts: { service: string }) => {
      delete keychainMock.__store[opts.service];
      return true;
    },
  );
});

// ─────────────────────────────────────────────────────────────
describe('secureStorage — round-trip', () => {
  it('saves with the correct service + accessibility', async () => {
    await secureStorage.saveRefreshToken('r-tok-1');

    expect(keychainMock.setGenericPassword).toHaveBeenCalledTimes(1);
    const [, pw, opts] = keychainMock.setGenericPassword.mock.calls[0];
    expect(pw).toBe('r-tok-1');
    expect(opts.service).toBe('com.hamdoo.auth.refresh');
    expect(opts.accessible).toBe('AccessibleWhenUnlockedThisDeviceOnly');
  });

  it('returns null when nothing is stored', async () => {
    expect(await secureStorage.getRefreshToken()).toBeNull();
  });

  it('round-trips the token', async () => {
    await secureStorage.saveRefreshToken('r-tok-2');
    expect(await secureStorage.getRefreshToken()).toBe('r-tok-2');
  });

  it('clears the token', async () => {
    await secureStorage.saveRefreshToken('r-tok-3');
    await secureStorage.clearRefreshToken();
    expect(await secureStorage.getRefreshToken()).toBeNull();
  });
});

// ─────────────────────────────────────────────────────────────
describe('secureStorage — security level fallback', () => {
  it('prefers SECURE_HARDWARE on first write', async () => {
    await secureStorage.saveRefreshToken('tok');

    expect(keychainMock.setGenericPassword).toHaveBeenCalledTimes(1);
    const [, , opts] = keychainMock.setGenericPassword.mock.calls[0];
    expect(opts.securityLevel).toBe('SECURE_HARDWARE');
  });

  it('does NOT fall back when SECURE_HARDWARE succeeds', async () => {
    await secureStorage.saveRefreshToken('tok');

    // Exactly one call — no second attempt when the first worked.
    expect(keychainMock.setGenericPassword).toHaveBeenCalledTimes(1);
    expect(keychainMock.__store['com.hamdoo.auth.refresh']).toBe('tok');
  });

  it('falls back to ANY when SECURE_HARDWARE throws', async () => {
    keychainMock.setGenericPassword.mockRejectedValueOnce(
      new Error('No hardware keystore available'),
    );

    await secureStorage.saveRefreshToken('tok-fallback');

    expect(keychainMock.setGenericPassword).toHaveBeenCalledTimes(2);

    const firstOpts = keychainMock.setGenericPassword.mock.calls[0][2];
    const secondOpts = keychainMock.setGenericPassword.mock.calls[1][2];

    expect(firstOpts.securityLevel).toBe('SECURE_HARDWARE');
    expect(secondOpts.securityLevel).toBe('ANY');
    expect(secondOpts.service).toBe(firstOpts.service);
    expect(secondOpts.accessible).toBe(firstOpts.accessible);

    // Token IS persisted after fallback — session remains durable.
    expect(keychainMock.__store['com.hamdoo.auth.refresh']).toBe('tok-fallback');
  });

  it('a fallback-stored token is still readable', async () => {
    keychainMock.setGenericPassword.mockRejectedValueOnce(
      new Error('no hardware'),
    );

    await secureStorage.saveRefreshToken('tok-fb');
    expect(await secureStorage.getRefreshToken()).toBe('tok-fb');
  });

  it('read passes only the service option', async () => {
    keychainMock.__store['com.hamdoo.auth.refresh'] = 'tok';

    await secureStorage.getRefreshToken();

    expect(keychainMock.getGenericPassword).toHaveBeenCalledTimes(1);
    expect(keychainMock.getGenericPassword).toHaveBeenCalledWith({
      service: 'com.hamdoo.auth.refresh',
    });
  });

  it('throws if BOTH levels fail — durability cannot be guaranteed', async () => {
    keychainMock.setGenericPassword
      .mockRejectedValueOnce(new Error('no hardware'))
      .mockRejectedValueOnce(new Error('keystore broken'));

    await expect(secureStorage.saveRefreshToken('tok')).rejects.toThrow(
      'keystore broken',
    );

    expect(keychainMock.setGenericPassword).toHaveBeenCalledTimes(2);
    expect(keychainMock.__store['com.hamdoo.auth.refresh']).toBeUndefined();
  });
});

// ─────────────────────────────────────────────────────────────
describe('secureStorage — error handling', () => {
  it('returns null when Keychain read throws, and warns', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    keychainMock.getGenericPassword.mockRejectedValueOnce(new Error('boom'));

    expect(await secureStorage.getRefreshToken()).toBeNull();

    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(warnSpy).toHaveBeenCalledWith(
      '[secureStorage] read failed:',
      expect.any(Error),
    );
    warnSpy.mockRestore();
  });

  it('clear is idempotent', async () => {
    await expect(secureStorage.clearRefreshToken()).resolves.toBeUndefined();
    await expect(secureStorage.clearRefreshToken()).resolves.toBeUndefined();
  });

  it('clear swallows Keychain errors, and warns', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    keychainMock.resetGenericPassword.mockRejectedValueOnce(new Error('nope'));

    await expect(secureStorage.clearRefreshToken()).resolves.toBeUndefined();

    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(warnSpy).toHaveBeenCalledWith(
      '[secureStorage] clear failed:',
      expect.any(Error),
    );
    warnSpy.mockRestore();
  });
});
