import { apiConfig } from './config';
import type {
  BlogComment,
  BlogPostDetail,
  BlogPostListItem,
  BlogPostViewResult,
  BlogReactionSummary,
  BlogReactionUser,
  BlogReactionKind,
  BlogImageUploadResult,
  CreateBlogPostPayload,
  PublishBlogPostResult,
  SocialRepurposeResult,
} from '../types/blog';

function authHeaders(token?: string | null): HeadersInit {
  return token
    ? { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
    : { 'Content-Type': 'application/json' };
}

function authOnlyHeaders(token?: string | null): HeadersInit {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function blogFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${apiConfig.baseUrl}${path}`, init);
  if (!response.ok) {
    let message = `${response.status} ${response.statusText}`;
    try {
      const body = await response.json();
      message = body.message || body.error || message;
    } catch {
      /* ignore */
    }
    throw new Error(message);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return response.json();
}

export const blogApi = {
  listPosts(params: { search?: string; tag?: string; includeDrafts?: boolean; token?: string | null } = {}) {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.tag) qs.set('tag', params.tag);
    if (params.includeDrafts) qs.set('includeDrafts', 'true');
    const query = qs.toString();
    return blogFetch<BlogPostListItem[]>(`/api/blog/posts${query ? `?${query}` : ''}`, {
      headers: authHeaders(params.token),
    });
  },

  getBySlug(slug: string, token?: string | null) {
    return blogFetch<BlogPostDetail>(`/api/blog/posts/by-slug/${encodeURIComponent(slug)}`, {
      headers: authHeaders(token),
    });
  },

  getById(id: string, token?: string | null) {
    return blogFetch<BlogPostDetail>(`/api/blog/posts/${id}`, {
      headers: authHeaders(token),
    });
  },

  create(payload: CreateBlogPostPayload, token: string) {
    return blogFetch<BlogPostDetail>('/api/blog/posts', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: CreateBlogPostPayload, token: string) {
    return blogFetch<BlogPostDetail>(`/api/blog/posts/${id}`, {
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
  },

  uploadImages(files: File[], token: string) {
    const formData = new FormData();
    files.forEach((file) => formData.append('files', file));
    return blogFetch<BlogImageUploadResult>('/api/blog/posts/media', {
      method: 'POST',
      headers: authOnlyHeaders(token),
      body: formData,
    });
  },

  setPinned(id: string, isPinned: boolean, token: string) {
    return blogFetch<BlogPostDetail>(`/api/blog/posts/${id}/pin`, {
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify({ isPinned }),
    });
  },

  remove(id: string, token: string) {
    return blogFetch<void>(`/api/blog/posts/${id}`, {
      method: 'DELETE',
      headers: authHeaders(token),
    });
  },

  repurpose(id: string, token: string, sourceMarkdown?: string) {
    return blogFetch<SocialRepurposeResult>(`/api/blog/posts/${id}/repurpose`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({ sourceMarkdown }),
    });
  },

  publish(
    id: string,
    token: string,
    options: {
      dispatchToBuffer?: boolean;
      bufferPublishNow?: boolean;
      includeArticleLink?: boolean;
      createNewSocialPosts?: boolean;
      dispatchToDevTo?: boolean;
      linkedInCopyOverride?: string;
      xCopyOverride?: string;
    } = {},
  ) {
    return blogFetch<PublishBlogPostResult>(`/api/blog/posts/${id}/publish`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({
        dispatchToBuffer: options.dispatchToBuffer ?? true,
        bufferPublishNow: options.bufferPublishNow ?? true,
        includeArticleLink: options.includeArticleLink ?? true,
        createNewSocialPosts: options.createNewSocialPosts ?? false,
        dispatchToDevTo: options.dispatchToDevTo ?? false,
        linkedInCopyOverride: options.linkedInCopyOverride,
        xCopyOverride: options.xCopyOverride,
      }),
    });
  },

  unpublish(id: string, token: string) {
    return blogFetch<BlogPostDetail>(`/api/blog/posts/${id}/unpublish`, {
      method: 'POST',
      headers: authHeaders(token),
    });
  },

  refreshSocialMetrics(id: string, token: string) {
    return blogFetch<BlogPostDetail>(`/api/blog/posts/${id}/social-metrics/refresh`, {
      method: 'POST', headers: authHeaders(token),
    });
  },

  addComment(postId: string, content: string, token: string, parentId?: string) {
    return blogFetch<BlogComment>(`/api/blog/posts/${postId}/comments`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({ content, parentId }),
    });
  },

  deleteComment(commentId: string, token: string) {
    return blogFetch<void>(`/api/blog/comments/${commentId}`, {
      method: 'DELETE',
      headers: authHeaders(token),
    });
  },

  toggleReaction(
    token: string,
    kind: BlogReactionKind,
    target: { postId?: string; commentId?: string },
  ) {
    return blogFetch<BlogReactionSummary[]>('/api/blog/reactions', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({ kind, ...target }),
    });
  },

  reactionUsers(params: { postId?: string; commentId?: string; kind?: BlogReactionKind }) {
    const qs = new URLSearchParams();
    if (params.postId) qs.set('postId', params.postId);
    if (params.commentId) qs.set('commentId', params.commentId);
    if (params.kind) qs.set('kind', params.kind);
    return blogFetch<BlogReactionUser[]>(`/api/blog/reactions/users?${qs}`);
  },

  async recordView(postId: string): Promise<BlogPostViewResult | null> {
    try {
      const response = await fetch(`${apiConfig.baseUrl}/api/blog/posts/${encodeURIComponent(postId)}/views`, {
        method: 'POST',
        keepalive: true,
      });
      if (!response.ok) return null;
      const data = await response.json();
      if (
        !data ||
        typeof data !== 'object' ||
        typeof data.postId !== 'string' ||
        typeof data.viewCount !== 'number' ||
        !Number.isFinite(data.viewCount)
      ) {
        return null;
      }
      return {
        postId: data.postId,
        viewCount: data.viewCount,
        counted: Boolean(data.counted),
      };
    } catch {
      return null;
    }
  },
};
