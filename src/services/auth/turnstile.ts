import { env } from '../../config/env';
import { ApiError } from '../../types/api.types';

/**
 * Turnstile host contract — implemented by <TurnstileHost />.
 * Given a site key + timeout, resolves with a single-use token string.
 * Rejects with any Error on failure.
 */
export type TurnstileMintFn = (opts: {
  siteKey: string;
  timeoutMs: number;
}) => Promise<string>;

const DEFAULT_TIMEOUT_MS = 30_000;
// Cloudflare tokens are valid for 5 minutes. Cache for 4 to leave headroom.
const CACHE_TTL_MS = 4 * 60 * 1000;

// ─────────────────────────────────────────────────────────────
// Token cache
// Cloudflare tokens are single-use. `prewarm()` stashes one so the user
// doesn't eat widget latency on submit; `consume()` hands it out and
// empties the cache. `invalidate()` forces a fresh mint on the next call.
// ─────────────────────────────────────────────────────────────
let cachedToken: string | null = null;
let cachedAt = 0;
// Bumped whenever cache state changes. Prewarm captures the value before
// awaiting; if it changed meanwhile, we don't overwrite a claimed token.
let cacheVersion = 0;

const clearCache = (): void => {
  cachedToken = null;
  cachedAt = 0;
  cacheVersion++;
};

const isCacheFresh = (): boolean =>
  cachedToken !== null && Date.now() - cachedAt < CACHE_TTL_MS;

// ─────────────────────────────────────────────────────────────
// Host registration + single-flight
// ─────────────────────────────────────────────────────────────
let hostMint: TurnstileMintFn | null = null;
let inflight: Promise<string> | null = null;

export const registerTurnstileHost = (fn: TurnstileMintFn): void => {
  hostMint = fn;
};

export const unregisterTurnstileHost = (): void => {
  hostMint = null;
};

// ─────────────────────────────────────────────────────────────
// Mint implementation (private)
// ─────────────────────────────────────────────────────────────
const mintImpl = async (): Promise<string> => {
  if (!env.turnstileSiteKey) {
    throw new ApiError({
      code: 'BOT_CHECK_FAILED',
      message: 'TURNSTILE_SITE_KEY is missing from env.',
      status: 0,
    });
  }
  if (!hostMint) {
    throw new ApiError({
      code: 'BOT_CHECK_FAILED',
      message: 'Turnstile host is not mounted.',
      status: 0,
    });
  }

  if (inflight) return inflight;

  const p = (async () => {
    try {
            console.log('[Turnstile] calling host mint');
      return await hostMint!({
        siteKey: env.turnstileSiteKey,
        timeoutMs: DEFAULT_TIMEOUT_MS,
      });

    } catch (err) {
      // Host may throw its own ApiError (rare) or a plain Error. Wrap
      // anything that isn't already an ApiError into BOT_CHECK_FAILED.
      if (err instanceof ApiError) throw err;
      throw new ApiError({
        code: 'BOT_CHECK_FAILED',
        message: err instanceof Error ? err.message : 'Turnstile failed',
        status: 0,
      });
    }
  })();

  inflight = p;
  try {
    return await p;
  } finally {
    if (inflight === p) inflight = null;
  }
};

// ─────────────────────────────────────────────────────────────
// Public API
// ─────────────────────────────────────────────────────────────
export const turnstileService = {
  /** Always mints fresh. Single-flight among concurrent callers. */
  mint: mintImpl,

  /**
   * Get a token for a submit.
   * Uses the cached (prewarmed) token if fresh; otherwise mints fresh.
   * The returned token is consumed — the cache is emptied either way.
   */
  async consume(): Promise<string> {
    if (isCacheFresh()) {
      const t = cachedToken!;
      clearCache();
      return t;
    }
    clearCache();
    return mintImpl();
  },

  /**
   * Call after any API failure that consumed a token. Idempotent —
   * guarantees the next consume() mints fresh.
   */
  invalidate(): void {
    clearCache();
  },

  /**
   * Fire-and-forget warm-up. Call on screen mount so the token is ready
   * by the time the user taps submit. Failures are swallowed.
   */
  async prewarm(): Promise<void> {
    const v = cacheVersion;
    try {
      const token = await mintImpl();
      // Only cache if nothing consumed/invalidated while we were minting.
      if (cacheVersion === v && cachedToken === null) {
        cachedToken = token;
        cachedAt = Date.now();
      }
    } catch {
      // best-effort — submit will mint fresh if this failed
    }
  },

  /** Test-only. Resets all module state, including the cache. */
  _reset(): void {
    hostMint = null;
    inflight = null;
    clearCache();
  },
} as const;
