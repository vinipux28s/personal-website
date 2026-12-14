export type BlogPostStatus = 'Draft' | 'Published';
export type SocialPlatform = 'LinkedIn' | 'X' | 'DevTo';
export type BlogReactionKind = 'Like' | 'Fire' | 'Insightful';

export interface BlogAuthor {
  id: string;
  name: string;
  avatarUrl?: string | null;
}

export interface BlogReactionSummary {
  kind: BlogReactionKind;
  count: number;
  viewerReacted: boolean;
}

export interface BlogReactionUser {
  id: string;
  name: string;
  avatarUrl?: string | null;
  kind: BlogReactionKind;
}

export interface BlogSocialMetric {
  platform: SocialPlatform;
  externalUrl?: string | null;
  reactionCount: number | null;
  commentCount: number | null;
  repostCount: number | null;
  lastSyncedAt?: string | null;
}

export interface BlogComment {
  id: string;
  postId: string;
  parentId?: string | null;
  content: string;
  createdAt: string;
  isDeleted: boolean;
  author: BlogAuthor;
  reactions: BlogReactionSummary[];
  replies: BlogComment[];
}

export interface BlogPostListItem {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  imageUrls: string[];
  status: BlogPostStatus;
  isPinned: boolean;
  tags: string[];
  readingTimeMinutes: number;
  publishedAt?: string | null;
  commentCount: number;
  reactionCount: number;
  viewCount?: number;
  socialMetrics: BlogSocialMetric[];
}

export interface BlogPostDetail extends BlogPostListItem {
  articleUrl?: string | null;
  contentMarkdown: string;
  createdAt: string;
  updatedAt: string;
  author: BlogAuthor;
  linkedInCopy?: string | null;
  xCopy?: string | null;
  devToUrl?: string | null;
  reactions: BlogReactionSummary[];
  comments: BlogComment[];
}

export interface CreateBlogPostPayload {
  title: string;
  slug?: string;
  excerpt?: string;
  contentMarkdown: string;
  imageUrls?: string[];
  tags?: string[];
  linkedInCopy?: string;
  xCopy?: string;
  status?: BlogPostStatus;
}

export interface SocialRepurposeResult {
  linkedInCopy: string;
  xCopy: string;
  suggestedImageUrl?: string | null;
  imageRationale: string;
}

export interface BlogImageUpload {
  url: string;
  fileName: string;
  size: number;
}

export interface BlogImageUploadResult {
  images: BlogImageUpload[];
}

export interface PublishBlogPostResult {
  post: BlogPostDetail;
  bufferDispatched: boolean;
  devToDispatched: boolean;
  message?: string | null;
}

export interface BlogPostViewResult {
  postId: string;
  viewCount: number;
  counted: boolean;
}
