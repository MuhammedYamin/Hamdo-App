jest.mock('react-native-config', () => ({
  BASE_URL: 'http://test.local',
  TURNSTILE_SITE_KEY: 'test-site-key',
}));

import MockAdapter from 'axios-mock-adapter';
import { client, setAuthHooks } from '../../src/api/client';
import { ApiError } from '../../src/types/api.types';
import {
  getActiveKhatam,
  startKhatam,
  updateKhatamProgress,
  completeKhatam,
} from '../../src/api/khatam';
import type { Khatam } from '../../src/types/khatam.types';

const mockKhatam: Khatam = {
  id: 'k1',
  targetJuz: 30,
  targetDays: 30,
  startedAt: '2026-09-24T10:00:00.000Z',
  completedAt: null,
  completedJuz: 4,
  currentJuz: 5,
  lastPage: 82,
  createdAt: '2026-09-24T10:00:00.000Z',
  updatedAt: '2026-09-24T10:00:00.000Z',
};

let mock: MockAdapter;

beforeEach(() => {
  mock = new MockAdapter(client);

  const retryDefaults = (client.defaults as any)['axios-retry'] ?? {};
  (client.defaults as any)['axios-retry'] = {
    ...retryDefaults,
    retryDelay: () => 0,
  };

  setAuthHooks({
    getAccessToken: () => 'tok-abc',
    refresh: async () => {},
    onSessionDeath: () => {},
  });
});

afterEach(() => {
  mock.restore();
  jest.clearAllMocks();
});

// ─────────────────────────────────────────────────────────────
describe('getActiveKhatam', () => {
  it('GETs /api/khatam/active and returns the unwrapped Khatam', async () => {
    let seenUrl = '';
    let seenMethod = '';

    mock.onGet('/api/khatam/active').reply((cfg) => {
      seenUrl = cfg.url ?? '';
      seenMethod = cfg.method ?? '';
      return [200, { data: mockKhatam }];
    });

    const out = await getActiveKhatam();

    expect(seenUrl).toBe('/api/khatam/active');
    expect(seenMethod).toBe('get');
    expect(out).toEqual(mockKhatam);
  });

  it('returns null when backend responds with { data: null }', async () => {
    mock.onGet('/api/khatam/active').reply(200, { data: null });

    const out = await getActiveKhatam();

    expect(out).toBeNull();
  });

  it('attaches bearer token', async () => {
    let seenAuth: unknown;
    mock.onGet('/api/khatam/active').reply((cfg) => {
      seenAuth = cfg.headers?.Authorization;
      return [200, { data: mockKhatam }];
    });

    await getActiveKhatam();

    expect(seenAuth).toBe('Bearer tok-abc');
  });
});

// ─────────────────────────────────────────────────────────────
describe('startKhatam', () => {
  it('POSTs the exact body and returns the created Khatam', async () => {
    let seenBody: unknown;
    mock.onPost('/api/khatam/start').reply((cfg) => {
      seenBody = JSON.parse(cfg.data);
      return [201, { data: mockKhatam }];
    });

    const out = await startKhatam({ targetJuz: 30, targetDays: 30 });

    expect(seenBody).toEqual({ targetJuz: 30, targetDays: 30 });
    expect(out).toEqual(mockKhatam);
  });

  it('accepts targetJuz: 60 and targetDays: 90', async () => {
    let seenBody: unknown;
    mock.onPost('/api/khatam/start').reply((cfg) => {
      seenBody = JSON.parse(cfg.data);
      return [201, { data: { ...mockKhatam, targetJuz: 60, targetDays: 90 } }];
    });

    await startKhatam({ targetJuz: 60, targetDays: 90 });

    expect(seenBody).toEqual({ targetJuz: 60, targetDays: 90 });
  });

  it('propagates KHATAM_ALREADY_ACTIVE (409)', async () => {
    mock.onPost('/api/khatam/start').reply(409, {
      error: 'You already have an active khatam',
      code: 'KHATAM_ALREADY_ACTIVE',
    });

    await expect(
      startKhatam({ targetJuz: 30, targetDays: 30 }),
    ).rejects.toMatchObject({
      code: 'KHATAM_ALREADY_ACTIVE',
      status: 409,
    });
  });

  it('propagates VALIDATION_ERROR with issues', async () => {
    const issues = [{ path: 'targetJuz', message: 'Must be 30, 60 or 90' }];
    mock.onPost('/api/khatam/start').reply(400, {
      error: 'Validation failed',
      code: 'VALIDATION_ERROR',
      issues,
    });

    try {
      await startKhatam({ targetJuz: 30, targetDays: 30 });
      throw new Error('should have thrown');
    } catch (e) {
      expect(e).toBeInstanceOf(ApiError);
      const err = e as ApiError;
      expect(err.code).toBe('VALIDATION_ERROR');
      expect(err.issues).toEqual(issues);
    }
  });
});

// ─────────────────────────────────────────────────────────────
describe('updateKhatamProgress', () => {
  it('PATCHes a single field and returns the updated Khatam', async () => {
    let seenBody: unknown;
    mock.onPatch('/api/khatam/progress').reply((cfg) => {
      seenBody = JSON.parse(cfg.data);
      return [200, { data: { ...mockKhatam, currentJuz: 6 } }];
    });

    const out = await updateKhatamProgress({ currentJuz: 6 });

    expect(seenBody).toEqual({ currentJuz: 6 });
    expect(out.currentJuz).toBe(6);
  });

  it('PATCHes multiple fields at once', async () => {
    let seenBody: unknown;
    mock.onPatch('/api/khatam/progress').reply((cfg) => {
      seenBody = JSON.parse(cfg.data);
      return [200, { data: mockKhatam }];
    });

    await updateKhatamProgress({
      completedJuz: 5,
      currentJuz: 6,
      lastPage: 82,
    });

    expect(seenBody).toEqual({
      completedJuz: 5,
      currentJuz: 6,
      lastPage: 82,
    });
  });

  it('propagates KHATAM_NOT_FOUND (404)', async () => {
    mock.onPatch('/api/khatam/progress').reply(404, {
      error: 'No active khatam',
      code: 'KHATAM_NOT_FOUND',
    });

    await expect(
      updateKhatamProgress({ currentJuz: 5 }),
    ).rejects.toMatchObject({
      code: 'KHATAM_NOT_FOUND',
      status: 404,
    });
  });

  it('propagates INVALID_PROGRESS (400)', async () => {
    mock.onPatch('/api/khatam/progress').reply(400, {
      error: 'completedJuz exceeds targetJuz',
      code: 'INVALID_PROGRESS',
    });

    await expect(
      updateKhatamProgress({ completedJuz: 31 }),
    ).rejects.toMatchObject({
      code: 'INVALID_PROGRESS',
      status: 400,
    });
  });
});

// ─────────────────────────────────────────────────────────────
describe('completeKhatam', () => {
  it('POSTs with no body and returns the completed Khatam', async () => {
    let seenBody: unknown = 'unset';
    let seenMethod = '';

    mock.onPost('/api/khatam/complete').reply((cfg) => {
      seenBody = cfg.data;
      seenMethod = cfg.method ?? '';
      return [
        200,
        {
          data: {
            ...mockKhatam,
            completedJuz: 30,
            completedAt: '2026-11-01T00:00:00.000Z',
          },
        },
      ];
    });

    const out = await completeKhatam();

    expect(seenBody).toBeUndefined();
    expect(seenMethod).toBe('post');
    expect(out.completedAt).toBe('2026-11-01T00:00:00.000Z');
  });

  it('is idempotent — second call returns same khatam', async () => {
    const completed = {
      ...mockKhatam,
      completedJuz: 30,
      completedAt: '2026-11-01T00:00:00.000Z',
    };
    mock.onPost('/api/khatam/complete').reply(200, { data: completed });

    const first = await completeKhatam();
    const second = await completeKhatam();

    expect(first.completedAt).toBe(second.completedAt);
  });

  it('propagates KHATAM_NOT_FOUND (404) if never started', async () => {
    mock.onPost('/api/khatam/complete').reply(404, {
      error: 'No khatam found',
      code: 'KHATAM_NOT_FOUND',
    });

    await expect(completeKhatam()).rejects.toMatchObject({
      code: 'KHATAM_NOT_FOUND',
      status: 404,
    });
  });
});
