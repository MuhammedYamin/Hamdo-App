import axios, { AxiosError } from 'axios';
import axiosRetry from 'axios-retry';
import Config from 'react-native-config';
import type {
  CategoriesResponse,
  PaginatedArticles,
  ArticleDetailResponse,
} from '../types/ilm.types';

// ─── Validate base URL ───
const BASE_URL = Config.BASE_URL;

if (!BASE_URL) {
  throw new Error('BASE_URL is not set in react-native-config (.env)');
}

if (!__DEV__ && !BASE_URL.startsWith('https://')) {
  throw new Error(`Production BASE_URL must use HTTPS. Got: ${BASE_URL}`);
}

// ─── Axios instance ───
const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { Accept: 'application/json' },
});

// ─── Retry on transient network errors ───
axiosRetry(api, {
  retries: 3,
  retryDelay: axiosRetry.exponentialDelay,
  retryCondition: (error) =>
    axiosRetry.isNetworkError(error) ||
    axiosRetry.isRetryableError(error) ||
    error.response?.status === 429, // retry on rate limit
});

// ─── Request interceptor (future: auth token) ───
api.interceptors.request.use(
  (config) => {
    // Example for later: if (authToken) config.headers.Authorization = `Bearer ${authToken}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// ─── Response interceptor (centralized error logging) ───
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (__DEV__) {
      const status = error.response?.status ?? 'NETWORK';
      console.tron?.error?.(`ILM_API_${status}`, {
        url: error.config?.url,
        method: error.config?.method,
        message: error.message,
      });
    }
    return Promise.reject(error);
  }
);

// ─── Helpers ───
export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const handleError = (err: unknown): never => {
  if (axios.isAxiosError(err)) {
    const status = err.response?.status ?? 0;
    const message =
      (err.response?.data as { error?: string } | undefined)?.error ??
      err.message ??
      'Request failed';
    throw new ApiError(message, status);
  }
  throw err instanceof Error ? err : new Error('Unknown error');
};

// ─── API functions ───
export const getIlmCategories = async (
  signal?: AbortSignal
): Promise<CategoriesResponse> => {
  try {
    const res = await api.get<CategoriesResponse>('/api/ilm/categories', { signal });
    return res.data;
  } catch (err) {
    return handleError(err);
  }
};

export const getIlmArticles = async (
  params: { page?: number; limit?: number; category?: string },
  signal?: AbortSignal
): Promise<PaginatedArticles> => {
  try {
    const res = await api.get<PaginatedArticles>('/api/ilm/articles', {
      params,
      signal,
    });
    return res.data;
  } catch (err) {
    return handleError(err);
  }
};

export const getIlmArticleBySlug = async (
  slug: string,
  signal?: AbortSignal
): Promise<ArticleDetailResponse> => {
  try {
    const res = await api.get<ArticleDetailResponse>(
      `/api/ilm/articles/${encodeURIComponent(slug)}`,
      { signal }
    );
    return res.data;
  } catch (err) {
    return handleError(err);
  }
};
