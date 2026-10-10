/**
 * Public scholar profiles — read-only views.
 * Only users with role='SCHOLAR' AND scholarStatus='APPROVED' are returned.
 * Non-scholars → 404 SCHOLAR_NOT_FOUND.
 *
 * No sensitive fields ever leak: email, phone, gender, dob, role,
 * scholarStatus are never present on these shapes.
 */

export type ScholarBadgeId =
  | 'prolific_writer'
  | 'widely_read'
  | 'well_liked'
  | 'top_scholar';

export type ScholarBadge = {
  id: ScholarBadgeId;
  label: string;
  description: string;
};

/** Subset returned in list views. */
export type ScholarListItem = {
  id: string;
  name: string;
  avatarUrl: string | null;
  bio: string | null;
  articleCount: number;
  isVerifiedScholar: true;    // always true for this endpoint
};

/** Preview of a scholar's recent article — nested in ScholarDetail. */
export type ScholarArticlePreview = {
  id: string;
  slug: string;
  title: string;
  publishedAt: string;        // ISO
  readingMinutes: number;
  coverImageUrl: string | null;
  likeCount: number;
  viewCount: number;
};

/** Full detail returned by GET /api/scholars/:id */
export type ScholarDetail = {
  id: string;
  name: string;
  avatarUrl: string | null;
  bio: string | null;
  isVerifiedScholar: true;
  joinedAt: string;           // ISO
  articleCount: number;
  totalLikes: number;
  totalViews: number;
  followerCount: number;
  isFollowing: boolean;       // always false when viewer is unauth'd
  badges: ScholarBadge[];
  recentArticles: ScholarArticlePreview[];   // up to 5, ordered desc
  trendingArticle: ScholarArticlePreview | null;   // most-liked last 30d
  askMoulana: {
    answered: number;
    averageResponseHours: number | null;
  };
};

/** Pagination shape — matches /api/ilm/articles, not the older {total,page} shape. */
export type ScholarPagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
};

export type PaginatedScholars = {
  items: ScholarListItem[];
  pagination: ScholarPagination;
};

/** POST/DELETE follow response. */
export type FollowScholarResponse = {
  isFollowing: boolean;
  followerCount: number;
};

export type ListScholarsParams = {
  page?: number;
  limit?: number;
  q?: string;
};
