import { apiConfig } from '../api/config';
import type { BlogPostListItem } from '../types/blog';
import { blogCoverSources, featuredCoverSizes } from './blog-cover';

let initialPosts: Promise<BlogPostListItem[]> | undefined;

// Start the public request alongside the SPA imports, not after route rendering.
export function prefetchBlogIndex() {
  // A signed-in editor loads a different list. An unused public preload could
  // otherwise resurface later when the author switches to visitor preview.
  try { if (localStorage.getItem('auth_token')) return; } catch { /* anonymous visit */ }
  const origin = new URL(apiConfig.baseUrl, location.href).origin;
  const connection = document.createElement('link');
  connection.rel = 'preconnect';
  connection.href = origin;
  connection.crossOrigin = 'anonymous';
  document.head.appendChild(connection);
  initialPosts = fetch(`${apiConfig.baseUrl}/api/blog/posts`)
    .then(response => {
      if (!response.ok) throw new Error('Blog preload unavailable');
      return response.json() as Promise<BlogPostListItem[]>;
    }).then(posts => {
      const latest = [...posts].filter(post => post.status === 'Published').sort((a, b) =>
        Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned)) ||
        Date.parse(b.publishedAt ?? '') - Date.parse(a.publishedAt ?? ''))[0];
      if (latest?.imageUrls[0]) {
        const image = blogCoverSources(latest.imageUrls[0]);
        const preload = document.createElement('link');
        preload.rel = 'preload';
        preload.as = 'image';
        preload.href = image.src;
        preload.imageSrcset = image.srcSet ?? '';
        preload.imageSizes = featuredCoverSizes;
        preload.fetchPriority = 'high';
        document.head.appendChild(preload);
      }
      return posts;
    });
  // The route retries normally when a speculative request fails.
  void initialPosts.catch(() => {});
}

export function takeInitialBlogPosts() {
  const posts = initialPosts;
  initialPosts = undefined;
  return posts;
}
