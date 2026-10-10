jest.mock('react-native-config', () => ({
  BASE_URL: 'http://test.local',
  TURNSTILE_SITE_KEY: 'test-site-key',
}));

import MockAdapter from 'axios-mock-adapter';
import { client, setAuthHooks } from '../../src/api/client';
import {
  listScholars,
  getScholar,
  followScholar,
  unfollowScholar,
} from '../../src/api/scholars';
import type {
  PaginatedScholars,
  ScholarDetail,
} from '../../src/types/scholar.types';

const mockListItem = {
  id: 's1',
  name: 'Ibn Kathir',
  avatarUrl: null,
  bio: 'Hafiz Ibn Kathir was a renowned muhaddith.',
  articleCount: 12,
  isVerifiedScholar: true as const,
};

const mockDetail: ScholarDetail = {
  id: 's1',
  name: 'Ibn Kathir',
  avatarUrl: null,
  bio: 'Hafiz Ibn Kathir was a renowned muhaddith.',
  isVerifiedScholar: true,
  joinedAt: '2026-09-20T10:00:00.000Z',
  articleCount: 12,
  totalLikes: 340,
  totalViews: 4521,
  followerCount: 42,
  isFollowing: false,
  badges: [
    {
      id: 'prolific_writer',
      label: 'Prolific Writer',
      description: 'Published 10 or more articles.',
    },
  ],
  recentArticles: [
    {
      id: 'a1',
      slug: 'the-migration-to-madinah',
      title: 'The Migration to Madinah',
      publishedAt: '2026-09-15T10:00:00.000Z',
      readingMinutes: 5,
      coverImageUrl: null,
      likeCount: 12,
      viewCount: 340,
    },
  ],
  trendingArticle: null,
  askMoulana: {
    answered: 0,
    averageResponseHours: null,
  },
};

const mockList: PaginatedScholars = {
  items: [mockListItem],
  pagination: {
    page: 1,
    limit: 20,
    total: 5,
    totalPages: 1,
    hasMore: false,
  },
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
    getAccessToken: () => null,
    refresh: async () => {},
    onSessionDeath: () => {},
  });
});

afterEach(() => {
  mock.restore();
  jest.clearAllMocks();
});

// ─────────────────────────────────────────────────────────────
describe('listScholars', () => {
  it('GETs /api/scholars with no params and returns the paginated shape', async () => {
    let seenUrl = '';
    mock.onGet('/api/scholars').reply((cfg) => {
      seenUrl = cfg.url ?? '';
      return [200, { data: mockList }];
    });

    const out = await listScholars();

    expect(seenUrl).toBe('/api/scholars');
    expect(out.items).toHaveLength(1);
    expect(out.pagination.hasMore).toBe(false);
  });

  it('passes page, limit and q as query params', async () => {
    let seenParams: unknown;
    mock.onGet('/api/scholars').reply((cfg) => {
      seenParams = cfg.params;
      return [200, { data: mockList }];
    });

    await listScholars({ page: 2, limit: 10, q: 'ibn' });

    expect(seenParams).toEqual({ page: 2, limit: 10, q: 'ibn' });
  });

  it('sends no bearer when no token is present (guest view)', async () => {
    let seenAuth: unknown = 'unset';
    mock.onGet('/api/scholars').reply((cfg) => {
      seenAuth = cfg.headers?.Authorization;
      return [200, { data: mockList }];
    });

    await listScholars();

    expect(seenAuth).toBeUndefined();
  });

  it('sends bearer when a token is present', async () => {
    setAuthHooks({ getAccessToken: () => 'tok-viewer' });

    let seenAuth: unknown;
    mock.onGet('/api/scholars').reply((cfg) => {
      seenAuth = cfg.headers?.Authorization;
      return [200, { data: mockList }];
    });

    await listScholars();

    expect(seenAuth).toBe('Bearer tok-viewer');
  });
});

// ─────────────────────────────────────────────────────────────
describe('getScholar', () => {
  it('GETs /api/scholars/:id and returns the detail shape', async () => {
    let seenUrl = '';
    mock.onGet('/api/scholars/s1').reply((cfg) => {
      seenUrl = cfg.url ?? '';
      return [200, { data: mockDetail }];
    });

    const out = await getScholar('s1');

    expect(seenUrl).toBe('/api/scholars/s1');
    expect(out.name).toBe('Ibn Kathir');
    expect(out.badges).toHaveLength(1);
    expect(out.recentArticles).toHaveLength(1);
    expect(out.isFollowing).toBe(false);
  });

  it('URL-encodes the id', async () => {
    let seenUrl = '';
    mock.onGet('/api/scholars/some%2Fid').reply((cfg) => {
      seenUrl = cfg.url ?? '';
      return [200, { data: mockDetail }];
    });

    await getScholar('some/id');

    expect(seenUrl).toBe('/api/scholars/some%2Fid');
  });

  it('propagates SCHOLAR_NOT_FOUND (404)', async () => {
    mock.onGet('/api/scholars/missing').reply(404, {
      error: 'Scholar not found',
      code: 'SCHOLAR_NOT_FOUND',
    });

    await expect(getScholar('missing')).rejects.toMatchObject({
      code: 'SCHOLAR_NOT_FOUND',
      status: 404,
    });
  });

  it('attaches bearer when the viewer is signed in (for isFollowing)', async () => {
    setAuthHooks({ getAccessToken: () => 'tok-viewer' });

    let seenAuth: unknown;
    mock.onGet('/api/scholars/s1').reply((cfg) => {
      seenAuth = cfg.headers?.Authorization;
      return [200, { data: { ...mockDetail, isFollowing: true } }];
    });

    const out = await getScholar('s1');

    expect(seenAuth).toBe('Bearer tok-viewer');
    expect(out.isFollowing).toBe(true);
  });
});

// ─────────────────────────────────────────────────────────────
describe('followScholar', () => {
  beforeEach(() => {
    setAuthHooks({ getAccessToken: () => 'tok-viewer' });
  });

  it('POSTs /api/scholars/:id/follow and returns the new state', async () => {
    let seenUrl = '';
    let seenMethod = '';
    mock.onPost('/api/scholars/s1/follow').reply((cfg) => {
      seenUrl = cfg.url ?? '';
      seenMethod = cfg.method ?? '';
      return [200, { data: { isFollowing: true, followerCount: 43 } }];
    });

    const out = await followScholar('s1');

    expect(seenUrl).toBe('/api/scholars/s1/follow');
    expect(seenMethod).toBe('post');
    expect(out).toEqual({ isFollowing: true, followerCount: 43 });
  });

  it('propagates EMAIL_NOT_VERIFIED (403)', async () => {
    mock.onPost('/api/scholars/s1/follow').reply(403, {
      error: 'Verify your email first',
      code: 'EMAIL_NOT_VERIFIED',
    });

    await expect(followScholar('s1')).rejects.toMatchObject({
      code: 'EMAIL_NOT_VERIFIED',
      status: 403,
    });
  });

  it('propagates ALREADY_FOLLOWING (409)', async () => {
    mock.onPost('/api/scholars/s1/follow').reply(409, {
      error: 'Already following',
      code: 'ALREADY_FOLLOWING',
    });

    await expect(followScholar('s1')).rejects.toMatchObject({
      code: 'ALREADY_FOLLOWING',
      status: 409,
    });
  });

  it('propagates CANNOT_FOLLOW_SELF (400)', async () => {
    mock.onPost('/api/scholars/s1/follow').reply(400, {
      error: 'You cannot follow yourself',
      code: 'CANNOT_FOLLOW_SELF',
    });

    await expect(followScholar('s1')).rejects.toMatchObject({
      code: 'CANNOT_FOLLOW_SELF',
      status: 400,
    });
  });
});

// ─────────────────────────────────────────────────────────────
describe('unfollowScholar', () => {
  beforeEach(() => {
    setAuthHooks({ getAccessToken: () => 'tok-viewer' });
  });

  it('DELETEs /api/scholars/:id/follow and returns the new state', async () => {
    let seenMethod = '';
    mock.onDelete('/api/scholars/s1/follow').reply((cfg) => {
      seenMethod = cfg.method ?? '';
      return [200, { data: { isFollowing: false, followerCount: 42 } }];
    });

    const out = await unfollowScholar('s1');

    expect(seenMethod).toBe('delete');
    expect(out).toEqual({ isFollowing: false, followerCount: 42 });
  });

  it('propagates NOT_FOLLOWING (409)', async () => {
    mock.onDelete('/api/scholars/s1/follow').reply(409, {
      error: 'Not following',
      code: 'NOT_FOLLOWING',
    });

    await expect(unfollowScholar('s1')).rejects.toMatchObject({
      code: 'NOT_FOLLOWING',
      status: 409,
    });
  });

  it('propagates EMAIL_NOT_VERIFIED (403)', async () => {
    mock.onDelete('/api/scholars/s1/follow').reply(403, {
      error: 'Verify your email first',
      code: 'EMAIL_NOT_VERIFIED',
    });

    await expect(unfollowScholar('s1')).rejects.toMatchObject({
      code: 'EMAIL_NOT_VERIFIED',
      status: 403,
    });
  });
});
