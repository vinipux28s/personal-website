import { apiConfig } from '../api/config';

export const featuredCoverSizes = '(max-width: 767px) calc(100vw - 40px), 440px';

export function blogCoverSources(src: string) {
  let url: URL;
  try { url = new URL(src, location.href); } catch { return { src }; }
  const api = new URL(apiConfig.baseUrl, location.href);
  if (url.origin !== api.origin || !/^\/blog-images\/\d{17}-[a-f0-9]{32}\.(png|jpe?g|webp|gif)$/i.test(url.pathname)) return { src };
  const variant = (width: number) => `${apiConfig.baseUrl}/api/blog/media/${url.pathname.split('/').pop()}?width=${width}`;
  return { src: variant(800), srcSet: [400, 800, 1200].map(width => `${variant(width)} ${width}w`).join(', ') };
}
