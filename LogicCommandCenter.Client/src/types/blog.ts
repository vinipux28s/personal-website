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
  reactionCount: number;
  commentCount: number;
  repostCount: number;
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
  coverImageUrl?: string | null;
  status: BlogPostStatus;
  tags: string[];
  readingTimeMinutes: number;
  publishedAt?: string | null;
  commentCount: number;
  reactionCount: number;
  socialMetrics: BlogSocialMetric[];
}

export interface BlogPostDetail extends BlogPostListItem {
  contentMarkdown: string;
  createdAt: string;
  updatedAt: string;
  author: BlogAuthor;
  linkedInCopy?: string | null;
  xCopy?: string | null;
  socialImageUrl?: string | null;
  devToUrl?: string | null;
  reactions: BlogReactionSummary[];
  comments: BlogComment[];
}

export interface CreateBlogPostPayload {
  title: string;
  slug?: string;
  excerpt?: string;
  contentMarkdown: string;
  coverImageUrl?: string;
  tags?: string[];
  linkedInCopy?: string;
  xCopy?: string;
  socialImageUrl?: string;
  status?: BlogPostStatus;
}

export interface SocialRepurposeResult {
  linkedInCopy: string;
  xCopy: string;
  suggestedSocialImageUrl: string;
  imageRationale: string;
}

export interface PublishBlogPostResult {
  post: BlogPostDetail;
  bufferDispatched: boolean;
  devToDispatched: boolean;
  message?: string | null;
}
