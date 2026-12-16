import { blogCoverSources, featuredCoverSizes } from '../../../lib/blog-cover';

export function BlogCoverImage({ src, featured }: { src: string; featured: boolean }) {
  return <img {...blogCoverSources(src)}
    sizes={featured ? featuredCoverSizes : '(max-width: 767px) calc(100vw - 40px), 300px'}
    alt="" loading={featured ? 'eager' : 'lazy'} fetchPriority={featured ? 'high' : 'auto'} decoding="async"
    onError={event => {
      const image = event.currentTarget;
      if (image.getAttribute('src') === src) return;
      image.removeAttribute('srcset');
      image.src = src;
    }} />;
}
