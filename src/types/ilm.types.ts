export interface IlmCategory {
  id: string;
  name: string;
  slug: string;
  arabicName: string | null;
  description: string | null;
  icon: string | null;
  color: string | null;
  order: number;
  _count?: {
    articles: number;
  };
}

export interface IlmAuthor {
  id: string;
  name: string;
  slug: string;
  bio?: string | null;
  avatarUrl: string | null;
  isVerified: boolean;
}

export interface IlmArticleListItem {
  id: string;
  title: string;
  slug: string;
  subtitle: string | null;
  excerpt: string | null;
  coverImageUrl: string | null;
  isFeatured: boolean;
  readingMinutes: number;
  publishedAt: string | null;
  likeCount: number;
  commentCount: number;
  viewCount: number;
  category: Pick<IlmCategory, 'id' | 'name' | 'slug' | 'arabicName' | 'icon' | 'color'>;
  author: Omit<IlmAuthor, 'bio'>;
}

export interface IlmArticleDetail extends IlmArticleListItem {
  contentJson: TipTapDoc;
  author: IlmAuthor;
}

export interface TipTapDoc {
  type: 'doc';
  content: TipTapNode[];
}

export interface TipTapNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: TipTapNode[];
  text?: string;
  marks?: Array<{ type: string; attrs?: Record<string, unknown> }>;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export interface PaginatedArticles {
  articles: IlmArticleListItem[];
  pagination: Pagination;
}

export interface CategoriesResponse {
  data: IlmCategory[];
}

export interface ArticleDetailResponse {
  data: IlmArticleDetail;
}
