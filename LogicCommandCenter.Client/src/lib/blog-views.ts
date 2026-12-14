import { formatBlogViews } from '../i18n/blog-copy';
import type { BlogPostViewResult } from '../types/blog';

export const BLOG_VIEWED_STORAGE_KEY = 'lcc-blog-viewed-v1';

const viewedPostIds = new Set<string>();
const trackedViews = new Map<string, Promise<BlogPostViewResult | null>>();

function readSessionViewed(): Set<string> {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return new Set();
    const raw = window.sessionStorage.getItem(BLOG_VIEWED_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((item): item is string => typeof item === 'string' && item.length > 0));
  } catch {
    return new Set();
  }
}

function writeSessionViewed(ids: Set<string>): void {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return;
    window.sessionStorage.setItem(BLOG_VIEWED_STORAGE_KEY, JSON.stringify([...ids]));
  } catch {
    // Storage may be unavailable in restricted or private browser contexts.
  }
}

export function markBlogViewPending(postId: string): boolean {
  if (!postId) return false;
  if (viewedPostIds.has(postId)) return false;

  const sessionViewed = readSessionViewed();
  if (sessionViewed.has(postId)) {
    viewedPostIds.add(postId);
    return false;
  }

  viewedPostIds.add(postId);
  sessionViewed.add(postId);
  writeSessionViewed(sessionViewed);
  return true;
}

export function trackBlogPostView(
  postId: string,
  record: (id: string) => Promise<BlogPostViewResult | null>,
): Promise<BlogPostViewResult | null> {
  if (!postId) return Promise.resolve(null);

  const existing = trackedViews.get(postId);
  if (existing) return existing;

  if (!markBlogViewPending(postId)) return Promise.resolve(null);

  const request = Promise.resolve()
    .then(() => record(postId))
    .catch(() => null);
  trackedViews.set(postId, request);
  return request;
}

export { formatBlogViews };
