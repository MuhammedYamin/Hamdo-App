// __tests__/services/auth/turnstile.test.ts

jest.mock('react-native-config', () => ({
  BASE_URL: 'http://test.local',
  TURNSTILE_SITE_KEY: 'test-site-key',
}));

import {
  turnstileService,
  registerTurnstileHost,
  unregisterTurnstileHost,
  type TurnstileMintFn,
} from '../../../src/services/auth/turnstile';
import { ApiError } from '../../../src/types/api.types';

beforeEach(() => {
  turnstileService._reset();
});

// ─────────────────────────────────────────────────────────────
describe('turnstileService.mint — happy path', () => {
  it('calls the host with the env site key + a 30s timeout', async () => {
    const host: TurnstileMintFn = jest.fn(async () => 'tok-1');
    registerTurnstileHost(host);

    const out = await turnstileService.mint();

    expect(out).toBe('tok-1');
    expect(host).toHaveBeenCalledTimes(1);
    expect(host).toHaveBeenCalledWith({
      siteKey: 'test-site-key',
      timeoutMs: 30_000,
    });
  });

  it('propagates an ApiError thrown by the host unchanged', async () => {
    const apiErr = new ApiError({
      code: 'BOT_CHECK_FAILED',
      message: 'widget says no',
      status: 0,
    });
    registerTurnstileHost(async () => {
      throw apiErr;
    });

    await expect(turnstileService.mint()).rejects.toBe(apiErr);
  });

  it('wraps a plain Error from the host into BOT_CHECK_FAILED', async () => {
    registerTurnstileHost(async () => {
      throw new Error('widget crashed');
    });

    try {
      await turnstileService.mint();
      throw new Error('should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError);
      const apiErr = err as ApiError;
      expect(apiErr.code).toBe('BOT_CHECK_FAILED');
      expect(apiErr.message).toBe('widget crashed');
      expect(apiErr.status).toBe(0);
    }
  });

  it('wraps a host that throws synchronously into BOT_CHECK_FAILED', async () => {
    const host: TurnstileMintFn = jest.fn(() => {
      throw new Error('sync boom');
    });
    registerTurnstileHost(host);

    await expect(turnstileService.mint()).rejects.toMatchObject({
      name: 'ApiError',
      code: 'BOT_CHECK_FAILED',
      message: 'sync boom',
    });
  });
});

// ─────────────────────────────────────────────────────────────
describe('turnstileService.mint — preconditions', () => {
  it('throws BOT_CHECK_FAILED when no host is registered', async () => {
    await expect(turnstileService.mint()).rejects.toMatchObject({
      name: 'ApiError',
      code: 'BOT_CHECK_FAILED',
      message: 'Turnstile host is not mounted.',
    });
  });

  it('throws BOT_CHECK_FAILED when site key is empty', async () => {
    // Temporarily override env for this test.
    const envModule = require('../../../src/config/env');
    const original = envModule.env.turnstileSiteKey;
    // env is `as const` — patch the object directly.
    (envModule.env as { turnstileSiteKey: string }).turnstileSiteKey = '';

    registerTurnstileHost(async () => 'tok');

    try {
      await expect(turnstileService.mint()).rejects.toMatchObject({
        code: 'BOT_CHECK_FAILED',
        message: 'TURNSTILE_SITE_KEY is missing from env.',
      });
    } finally {
      (envModule.env as { turnstileSiteKey: string }).turnstileSiteKey = original;
    }
  });
});

// ─────────────────────────────────────────────────────────────
describe('turnstileService.mint — single flight', () => {
  it('3 concurrent calls trigger exactly 1 host invocation', async () => {
    let calls = 0;
    let resolveHost!: (t: string) => void;
    const hostPromise = new Promise<string>((r) => {
      resolveHost = r;
    });

    const host: TurnstileMintFn = jest.fn(() => {
      calls++;
      return hostPromise;
    });
    registerTurnstileHost(host);

    const p1 = turnstileService.mint();
    const p2 = turnstileService.mint();
    const p3 = turnstileService.mint();

    // Give microtasks a beat to converge on the single flight.
    await Promise.resolve();

    expect(calls).toBe(1);

    resolveHost('shared-token');

    await expect(p1).resolves.toBe('shared-token');
    await expect(p2).resolves.toBe('shared-token');
    await expect(p3).resolves.toBe('shared-token');
    expect(calls).toBe(1);
  });

  it('a later call after settle triggers a fresh host invocation', async () => {
    const host: TurnstileMintFn = jest.fn(async () => `tok-${Date.now()}`);
    registerTurnstileHost(host);

    await turnstileService.mint();
    await turnstileService.mint();

    expect(host).toHaveBeenCalledTimes(2);
  });

  it('a rejected inflight is cleared so the next call retries', async () => {
    const host = jest
      .fn()
      .mockRejectedValueOnce(new Error('first failed'))
      .mockResolvedValueOnce('second succeeded');

    registerTurnstileHost(host);

    await expect(turnstileService.mint()).rejects.toMatchObject({
      code: 'BOT_CHECK_FAILED',
    });
    await expect(turnstileService.mint()).resolves.toBe('second succeeded');

    expect(host).toHaveBeenCalledTimes(2);
  });

  it('concurrent callers share the same rejection when the host fails', async () => {
    let rejectHost!: (e: Error) => void;
    const hostPromise = new Promise<string>((_, r) => {
      rejectHost = r;
    });
    const host: TurnstileMintFn = jest.fn(() => hostPromise);
    registerTurnstileHost(host);

    const p1 = turnstileService.mint();
    const p2 = turnstileService.mint();
    const p3 = turnstileService.mint();

    await Promise.resolve(); // let them converge on the single flight

    rejectHost(new Error('widget exploded'));

    await expect(p1).rejects.toMatchObject({ code: 'BOT_CHECK_FAILED' });
    await expect(p2).rejects.toMatchObject({ code: 'BOT_CHECK_FAILED' });
    await expect(p3).rejects.toMatchObject({ code: 'BOT_CHECK_FAILED' });

    expect(host).toHaveBeenCalledTimes(1);
  });
});

// ─────────────────────────────────────────────────────────────
describe('turnstileService — host lifecycle', () => {
  it('unregisterTurnstileHost makes subsequent mints fail', async () => {
    registerTurnstileHost(async () => 'tok');
    await expect(turnstileService.mint()).resolves.toBe('tok');

    unregisterTurnstileHost();

    await expect(turnstileService.mint()).rejects.toMatchObject({
      code: 'BOT_CHECK_FAILED',
      message: 'Turnstile host is not mounted.',
    });
  });

  it('re-registering replaces the previous host', async () => {
    const host1: TurnstileMintFn = jest.fn(async () => 'from-1');
    const host2: TurnstileMintFn = jest.fn(async () => 'from-2');

    registerTurnstileHost(host1);
    registerTurnstileHost(host2);

    await expect(turnstileService.mint()).resolves.toBe('from-2');
    expect(host1).not.toHaveBeenCalled();
    expect(host2).toHaveBeenCalledTimes(1);
  });
});

// ─────────────────────────────────────────────────────────────
describe('turnstileService.consume — cache behavior', () => {
  it('with empty cache, mints fresh and returns the token', async () => {
    const host: TurnstileMintFn = jest.fn(async () => 'fresh-tok');
    registerTurnstileHost(host);

    const t = await turnstileService.consume();
    expect(t).toBe('fresh-tok');
    expect(host).toHaveBeenCalledTimes(1);
  });

  it('after prewarm, consume returns the cached token without minting again', async () => {
    const host: TurnstileMintFn = jest.fn(async () => 'prewarmed');
    registerTurnstileHost(host);

    await turnstileService.prewarm();
    expect(host).toHaveBeenCalledTimes(1);

    const t = await turnstileService.consume();
    expect(t).toBe('prewarmed');
    // No second host call — cache was used.
    expect(host).toHaveBeenCalledTimes(1);
  });

  it('cache is consumed — second consume mints fresh', async () => {
    let n = 0;
    const host: TurnstileMintFn = jest.fn(async () => `tok-${++n}`);
    registerTurnstileHost(host);

    await turnstileService.prewarm();

    const first = await turnstileService.consume();
    const second = await turnstileService.consume();

    expect(first).toBe('tok-1');
    expect(second).toBe('tok-2');
    expect(host).toHaveBeenCalledTimes(2);
  });

  it('invalidate() clears the cache so the next consume mints fresh', async () => {
    let n = 0;
    const host: TurnstileMintFn = jest.fn(async () => `tok-${++n}`);
    registerTurnstileHost(host);

    await turnstileService.prewarm();
    turnstileService.invalidate();

    const t = await turnstileService.consume();
    expect(t).toBe('tok-2'); // fresh, not the prewarmed 'tok-1'
  });

  it('a failed prewarm leaves the cache empty', async () => {
    const host: TurnstileMintFn = jest
      .fn()
      .mockRejectedValueOnce(new Error('warm failed'))
      .mockResolvedValueOnce('fresh');
    registerTurnstileHost(host);

    await turnstileService.prewarm(); // swallow
    const t = await turnstileService.consume();
    expect(t).toBe('fresh');
    expect(host).toHaveBeenCalledTimes(2);
  });
});
