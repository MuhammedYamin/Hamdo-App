import { client } from './client';
import type {
  FollowScholarResponse,
  ListScholarsParams,
  PaginatedScholars,
  ScholarDetail,
} from '../types/scholar.types';

/**
 * Public scholar profiles.
 *
 * Both list and single-scholar endpoints are PUBLIC — no auth required.
 * However, when a valid bearer is present, the backend reads the viewer
 * and populates `isFollowing`. The shared client attaches the bearer
 * automatically when a token exists in memory; when the user is a guest
 * (no token), no header is sent, and the backend returns `isFollowing: false`.
 *
 * Only users with role === 'SCHOLAR' AND scholarStatus === 'APPROVED' are
 * returned. Non-scholars → 404 SCHOLAR_NOT_FOUND.
 *
 */

export const listScholars = async (
  params: ListScholarsParams = {},
): Promise<PaginatedScholars> => {
  // axios automatically drops undefined params — passing { q: undefined }
  // is safe and produces no query string fragment.
  const res = await client.get<PaginatedScholars>('/api/scholars', { params });
  return res.data;
};

export const getScholar = async (id: string): Promise<ScholarDetail> => {
  // encodeURIComponent in case the backend ever allows slugs or ids with
  // special characters. Today ids are cuids (alphanumeric), so this is
  // defensive — costs nothing.
  const res = await client.get<ScholarDetail>(
    `/api/scholars/${encodeURIComponent(id)}`,
  );
  return res.data;
};

export const followScholar = async (
  id: string,
): Promise<FollowScholarResponse> => {
  // Requires auth + verified email. Backend returns EMAIL_NOT_VERIFIED
  // (403) if the caller's email isn't verified — surface that to show
  // the verify-email nudge.
  const res = await client.post<FollowScholarResponse>(
    `/api/scholars/${encodeURIComponent(id)}/follow`,
  );
  return res.data;
};

export const unfollowScholar = async (
  id: string,
): Promise<FollowScholarResponse> => {
  const res = await client.delete<FollowScholarResponse>(
    `/api/scholars/${encodeURIComponent(id)}/follow`,
  );
  return res.data;
};

export const scholarsApi = {
  listScholars,
  getScholar,
  followScholar,
  unfollowScholar,
} as const;
