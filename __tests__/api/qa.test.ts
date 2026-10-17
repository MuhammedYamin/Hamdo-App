jest.mock('react-native-config', () => ({
  BASE_URL: 'http://test.local',
  TURNSTILE_SITE_KEY: 'test-site-key',
}));

import MockAdapter from 'axios-mock-adapter';
import { client, setAuthHooks } from '../../src/api/client';
import { ApiError } from '../../src/types/api.types';
import {
  getQaFeed,
  searchQa,
  getQaQuestion,
  createQaQuestion,
  getMyQuestions,
  closeQaQuestion,
  deleteQaQuestion,
  getScholarQueue,
  claimQaQuestion,
  heartbeatQaClaim,
  answerQaQuestion,
  reportQaContent,
} from '../../src/api/qa';
import type {
  QaQuestionSummary,
  QaQuestionDetail,
} from '../../src/types/qa.types';

const mockSummary: QaQuestionSummary = {
  id: 'q1',
  askerAlias: 'Talib #482193',
  body: 'Is it permissible to pray while seated?',
  createdAt: '2026-10-16T10:00:00.000Z',
  answeredAt: '2026-10-16T14:30:00.000Z',
  answer: {
    id: 'a1',
    body: 'Yes, if you are unable to stand...',
    scholar: {
      id: 's1',
      name: 'Scholar Name',
      avatarUrl: null,
      isVerified: true,
    },
    createdAt: '2026-10-16T14:30:00.000Z',
    updatedAt: '2026-10-16T14:30:00.000Z',
  },
  isOwnQuestion: false,
};

const mockDetail: QaQuestionDetail = {
  ...mockSummary,
  status: 'ANSWERED',
  closedAt: null,
  claimedAt: null,
};

const pagination = {
  page: 1,
  limit: 20,
  total: 42,
  totalPages: 3,
  hasMore: true,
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
describe('getQaFeed', () => {
  it('GETs /api/qa/questions and unwraps items + pagination', async () => {
    let seenUrl = '';
    let seenMethod = '';
    mock.onGet('/api/qa/questions').reply((cfg) => {
      seenUrl = cfg.url ?? '';
      seenMethod = cfg.method ?? '';
      return [200, { data: { items: [mockSummary], pagination } }];
    });

    const out = await getQaFeed();

    expect(seenUrl).toBe('/api/qa/questions');
    expect(seenMethod).toBe('get');
    expect(out.items).toEqual([mockSummary]);
    expect(out.pagination).toEqual(pagination);
  });

  it('forwards page and limit as query params', async () => {
    let seenParams: any;
    mock.onGet('/api/qa/questions').reply((cfg) => {
      seenParams = cfg.params;
      return [200, { data: { items: [], pagination } }];
    });

    await getQaFeed({ page: 3, limit: 50 });

    expect(seenParams).toEqual({ page: 3, limit: 50 });
  });

  it('attaches bearer token', async () => {
    let seenAuth: unknown;
    mock.onGet('/api/qa/questions').reply((cfg) => {
      seenAuth = cfg.headers?.Authorization;
      return [200, { data: { items: [], pagination } }];
    });

    await getQaFeed();

    expect(seenAuth).toBe('Bearer tok-abc');
  });
});

// ─────────────────────────────────────────────────────────────
describe('searchQa', () => {
  it('GETs /search with q + pagination', async () => {
    let seenUrl = '';
    let seenParams: any;
    mock.onGet('/api/qa/questions/search').reply((cfg) => {
      seenUrl = cfg.url ?? '';
      seenParams = cfg.params;
      return [200, { data: { items: [mockSummary], pagination } }];
    });

    const out = await searchQa('prayer', { page: 1, limit: 10 });

    expect(seenUrl).toBe('/api/qa/questions/search');
    expect(seenParams).toEqual({ q: 'prayer', page: 1, limit: 10 });
    expect(out.items).toEqual([mockSummary]);
  });

  it('URL-encodes multibyte q values', async () => {
    let seenParams: any;
    mock.onGet('/api/qa/questions/search').reply((cfg) => {
      seenParams = cfg.params;
      return [200, { data: { items: [], pagination } }];
    });

    await searchQa('صلاة');

    // axios passes the raw string to params; it will URL-encode on the wire.
    expect(seenParams.q).toBe('صلاة');
  });
});

// ─────────────────────────────────────────────────────────────
describe('getQaQuestion', () => {
  it('GETs the detail and returns status + closedAt', async () => {
    let seenUrl = '';
    mock.onGet('/api/qa/questions/q1').reply((cfg) => {
      seenUrl = cfg.url ?? '';
      return [200, { data: mockDetail }];
    });

    const out = await getQaQuestion('q1');

    expect(seenUrl).toBe('/api/qa/questions/q1');
    expect(out.status).toBe('ANSWERED');
    expect(out.closedAt).toBeNull();
  });

  it('URL-encodes the id', async () => {
    let seenUrl = '';
    mock.onGet('/api/qa/questions/a%2Fb').reply((cfg) => {
      seenUrl = cfg.url ?? '';
      return [200, { data: mockDetail }];
    });

    await getQaQuestion('a/b');

    expect(seenUrl).toBe('/api/qa/questions/a%2Fb');
  });

  it('propagates QUESTION_NOT_FOUND (404)', async () => {
    mock.onGet('/api/qa/questions/missing').reply(404, {
      error: 'Question not found',
      code: 'QUESTION_NOT_FOUND',
    });

    await expect(getQaQuestion('missing')).rejects.toMatchObject({
      code: 'QUESTION_NOT_FOUND',
      status: 404,
    });
  });
});

// ─────────────────────────────────────────────────────────────
describe('createQaQuestion', () => {
  it('POSTs the exact body', async () => {
    let seenBody: unknown;
    mock.onPost('/api/qa/questions').reply((cfg) => {
      seenBody = JSON.parse(cfg.data);
      return [201, { data: mockSummary }];
    });

    const out = await createQaQuestion({ body: 'What is the ruling on…' });

    expect(seenBody).toEqual({ body: 'What is the ruling on…' });
    expect(out.id).toBe('q1');
  });

  it('propagates EMAIL_NOT_VERIFIED (403)', async () => {
    mock.onPost('/api/qa/questions').reply(403, {
      error: 'Verify your email first',
      code: 'EMAIL_NOT_VERIFIED',
    });

    await expect(createQaQuestion({ body: 'x' })).rejects.toMatchObject({
      code: 'EMAIL_NOT_VERIFIED',
      status: 403,
    });
  });

  it('propagates RATE_LIMITED (429)', async () => {
    mock.onPost('/api/qa/questions').reply(429, {
      error: 'Too many questions',
      code: 'RATE_LIMITED',
    });

    try {
      await createQaQuestion({ body: 'x' });
      throw new Error('should have thrown');
    } catch (e) {
      expect(e).toBeInstanceOf(ApiError);
      expect((e as ApiError).code).toBe('RATE_LIMITED');
      expect((e as ApiError).status).toBe(429);
    }
  });

  it('propagates VALIDATION_ERROR with issues', async () => {
    const issues = [{ path: 'body', message: 'Too short' }];
    mock.onPost('/api/qa/questions').reply(400, {
      error: 'Validation failed',
      code: 'VALIDATION_ERROR',
      issues,
    });

    try {
      await createQaQuestion({ body: '' });
      throw new Error('should have thrown');
    } catch (e) {
      expect(e).toBeInstanceOf(ApiError);
      expect((e as ApiError).code).toBe('VALIDATION_ERROR');
      expect((e as ApiError).issues).toEqual(issues);
    }
  });
});

// ─────────────────────────────────────────────────────────────
describe('getMyQuestions', () => {
  it('GETs the paginated mine list', async () => {
    const items = [
      {
        id: 'q1',
        askerAlias: 'Talib #482193',
        body: '…',
        status: 'ANSWERED' as const,
        createdAt: '2026-10-16T10:00:00.000Z',
        answeredAt: '2026-10-16T14:30:00.000Z',
        answerScholarName: 'Scholar Name',
        answerBody: 'Yes, if you are unable…',
      },
    ];
    let seenUrl = '';
    mock.onGet('/api/qa/my-questions').reply((cfg) => {
      seenUrl = cfg.url ?? '';
      return [200, { data: { items, pagination } }];
    });

    const out = await getMyQuestions();

    expect(seenUrl).toBe('/api/qa/my-questions');
    expect(out.items).toEqual(items);
    expect(out.pagination).toEqual(pagination);
  });
});

// ─────────────────────────────────────────────────────────────
describe('closeQaQuestion', () => {
  it('POSTs with no body and returns { success: true }', async () => {
    let seenBody: unknown = 'unset';
    mock.onPost('/api/qa/questions/q1/close').reply((cfg) => {
      seenBody = cfg.data;
      return [200, { data: { success: true } }];
    });

    const out = await closeQaQuestion('q1');

    expect(seenBody).toBeUndefined();
    expect(out).toEqual({ success: true });
  });

  it('propagates NOT_YOUR_QUESTION (403)', async () => {
    mock.onPost('/api/qa/questions/q1/close').reply(403, {
      error: 'Not yours',
      code: 'NOT_YOUR_QUESTION',
    });

    await expect(closeQaQuestion('q1')).rejects.toMatchObject({
      code: 'NOT_YOUR_QUESTION',
      status: 403,
    });
  });
});

// ─────────────────────────────────────────────────────────────
describe('deleteQaQuestion', () => {
  it('DELETEs the question', async () => {
    let seenMethod = '';
    let seenUrl = '';
    mock.onDelete('/api/qa/questions/q1').reply((cfg) => {
      seenMethod = cfg.method ?? '';
      seenUrl = cfg.url ?? '';
      return [200, { data: { success: true } }];
    });

    const out = await deleteQaQuestion('q1');

    expect(seenMethod).toBe('delete');
    expect(seenUrl).toBe('/api/qa/questions/q1');
    expect(out.success).toBe(true);
  });

  it('propagates CANNOT_DELETE_ANSWERED (409)', async () => {
    mock.onDelete('/api/qa/questions/q1').reply(409, {
      error: 'Already answered',
      code: 'CANNOT_DELETE_ANSWERED',
    });

    await expect(deleteQaQuestion('q1')).rejects.toMatchObject({
      code: 'CANNOT_DELETE_ANSWERED',
      status: 409,
    });
  });
});

// ─────────────────────────────────────────────────────────────
describe('scholar endpoints', () => {
  it('GETs the scholar queue', async () => {
    const items = [
      {
        id: 'q1',
        askerAlias: 'Talib #482193',
        body: '…',
        createdAt: '2026-10-16T10:00:00.000Z',
        claimedByMe: true,
        claimExpiresAt: '2026-10-16T14:15:00.000Z',
      },
    ];
    mock.onGet('/api/qa/scholar/queue').reply(200, {
      data: { items, pagination },
    });

    const out = await getScholarQueue();

    expect(out.items).toEqual(items);
  });

  it('POSTs a claim with no body', async () => {
    let seenBody: unknown = 'unset';
    let seenUrl = '';
    mock.onPost('/api/qa/questions/q1/claim').reply((cfg) => {
      seenBody = cfg.data;
      seenUrl = cfg.url ?? '';
      return [200, { data: mockSummary }];
    });

    await claimQaQuestion('q1');

    expect(seenBody).toBeUndefined();
    expect(seenUrl).toBe('/api/qa/questions/q1/claim');
  });

  it('propagates INSUFFICIENT_ROLE (403) on claim', async () => {
    mock.onPost('/api/qa/questions/q1/claim').reply(403, {
      error: 'Scholars only',
      code: 'INSUFFICIENT_ROLE',
    });

    await expect(claimQaQuestion('q1')).rejects.toMatchObject({
      code: 'INSUFFICIENT_ROLE',
      status: 403,
    });
  });

  it('POSTs heartbeat and returns expiresAt', async () => {
    mock.onPost('/api/qa/questions/q1/heartbeat').reply(200, {
      data: { expiresAt: '2026-10-16T14:15:00.000Z' },
    });

    const out = await heartbeatQaClaim('q1');

    expect(out.expiresAt).toBe('2026-10-16T14:15:00.000Z');
  });

  it('propagates QUESTION_NOT_CLAIMED_BY_YOU (403)', async () => {
    mock.onPost('/api/qa/questions/q1/heartbeat').reply(403, {
      error: 'Not your claim',
      code: 'QUESTION_NOT_CLAIMED_BY_YOU',
    });

    await expect(heartbeatQaClaim('q1')).rejects.toMatchObject({
      code: 'QUESTION_NOT_CLAIMED_BY_YOU',
      status: 403,
    });
  });

  it('POSTs an answer body and returns the updated summary', async () => {
    let seenBody: unknown;
    mock.onPost('/api/qa/questions/q1/answer').reply((cfg) => {
      seenBody = JSON.parse(cfg.data);
      return [200, { data: mockSummary }];
    });

    const out = await answerQaQuestion('q1', { body: 'Yes, if unable to stand…' });

    expect(seenBody).toEqual({ body: 'Yes, if unable to stand…' });
    expect(out.answer?.scholar.id).toBe('s1');
  });

  it('propagates ALREADY_ANSWERED (409)', async () => {
    mock.onPost('/api/qa/questions/q1/answer').reply(409, {
      error: 'Someone else answered first',
      code: 'ALREADY_ANSWERED',
    });

    await expect(
      answerQaQuestion('q1', { body: 'x' }),
    ).rejects.toMatchObject({
      code: 'ALREADY_ANSWERED',
      status: 409,
    });
  });
});

// ─────────────────────────────────────────────────────────────
describe('reportQaContent', () => {
  it('POSTs the report body', async () => {
    let seenBody: unknown;
    mock.onPost('/api/qa/reports').reply((cfg) => {
      seenBody = JSON.parse(cfg.data);
      return [201, { data: { success: true } }];
    });

    const out = await reportQaContent({
      targetType: 'PUBLIC_QUESTION',
      targetId: 'q1',
      reason: 'SPAM',
      notes: 'Duplicate of another post',
    });

    expect(seenBody).toEqual({
      targetType: 'PUBLIC_QUESTION',
      targetId: 'q1',
      reason: 'SPAM',
      notes: 'Duplicate of another post',
    });
    expect(out.success).toBe(true);
  });

  it('omits notes when not provided', async () => {
    let seenBody: any;
    mock.onPost('/api/qa/reports').reply((cfg) => {
      seenBody = JSON.parse(cfg.data);
      return [201, { data: { success: true } }];
    });

    await reportQaContent({
      targetType: 'PUBLIC_ANSWER',
      targetId: 'a1',
      reason: 'ABUSE',
    });

    expect(seenBody).toEqual({
      targetType: 'PUBLIC_ANSWER',
      targetId: 'a1',
      reason: 'ABUSE',
    });
    expect('notes' in seenBody).toBe(false);
  });

  it('propagates CANNOT_REPORT_OWN_CONTENT (400)', async () => {
    mock.onPost('/api/qa/reports').reply(400, {
      error: "Can't report your own content",
      code: 'CANNOT_REPORT_OWN_CONTENT',
    });

    await expect(
      reportQaContent({
        targetType: 'PUBLIC_QUESTION',
        targetId: 'q1',
        reason: 'SPAM',
      }),
    ).rejects.toMatchObject({
      code: 'CANNOT_REPORT_OWN_CONTENT',
      status: 400,
    });
  });
});
