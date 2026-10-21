import { recordExploration } from '../../../lib/exploration';
import { useBlogCopy } from '../../../i18n/blog-copy';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, X } from 'lucide-react';

export function BlogImageGallery({ images, title }: { images: string[]; title: string }) {
  const { t } = useBlogCopy();
  const [active, setActive] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const galleryRef = useRef<HTMLDivElement>(null);
  const [galleryEdges, setGalleryEdges] = useState({ previous: false, next: false });
  const swipeStart = useRef<number | null>(null);

  const updateGalleryEdges = useCallback(() => {
    const gallery = galleryRef.current;
    if (!gallery) return;
    setGalleryEdges({
      previous: gallery.scrollLeft > 1,
      next: gallery.scrollLeft + gallery.clientWidth < gallery.scrollWidth - 1,
    });
  }, []);

  useEffect(() => {
    const gallery = galleryRef.current;
    if (!gallery) return;
    updateGalleryEdges();
    const observer = new ResizeObserver(updateGalleryEdges);
    observer.observe(gallery);
    return () => observer.disconnect();
  }, [images, updateGalleryEdges]);

  const scrollGallery = (direction: number) => {
    const gallery = galleryRef.current;
    if (!gallery) return;
    gallery.scrollBy({
      left: direction * gallery.clientWidth * 0.8,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (active !== null && !dialog.open) { dialog.showModal(); recordExploration('article.gallery'); }
    if (active === null && dialog.open) dialog.close();
  }, [active]);

  const step = (offset: number) => setActive(index => ((index ?? 0) + offset + images.length) % images.length);
  if (!images.length) return null;

  return (
    <>
      <div className="blog-gallery-carousel">
        <div
          ref={galleryRef}
          className="blog-article-media"
          role="group"
          aria-label={t("Images for {title}", { title })}
          tabIndex={images.length > 1 ? 0 : undefined}
          onScroll={updateGalleryEdges}
          onKeyDown={event => {
            if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
              event.preventDefault();
              scrollGallery(event.key === 'ArrowLeft' ? -1 : 1);
            }
          }}
        >
        {images.map((url, index) => (
          <button type="button" key={`${url}-${index}`} onClick={() => setActive(index)} className="blog-image-preview" aria-label={t("View image {index} of {count}", { index: index + 1, count: images.length })}>
            <img src={url} alt={t("{title}, image {index}", { title, index: index + 1 })} loading={index === 0 ? 'eager' : 'lazy'} onLoad={updateGalleryEdges} />
          </button>
        ))}
        </div>
        {galleryEdges.previous && <button type="button" className="blog-gallery-arrow blog-gallery-previous" onClick={() => scrollGallery(-1)} aria-label={t("Previous image")}><ArrowLeft size={22} aria-hidden="true" /></button>}
        {galleryEdges.next && <button type="button" className="blog-gallery-arrow blog-gallery-next" onClick={() => scrollGallery(1)} aria-label={t("Next image")}><ArrowRight size={22} aria-hidden="true" /></button>}
      </div>
      <dialog
        ref={dialogRef}
        className="blog-lightbox"
        aria-label={t("Images for {title}", { title })}
        onClose={() => setActive(null)}
        onClick={event => { if (event.target === event.currentTarget) setActive(null); }}
        onKeyDown={event => {
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            step(event.key === 'ArrowLeft' ? -1 : 1);
          }
        }}
      >
        <div className="blog-lightbox-header">
          <span className="truncate">{title}</span>
          <button type="button" autoFocus onClick={() => setActive(null)} aria-label={t("Close image viewer")}><X size={22} /></button>
        </div>
        {active !== null && (
          <>
            <div className="blog-lightbox-stage">
              {images.length > 1 && <button type="button" onClick={() => step(-1)} aria-label={t("Previous image")}><ChevronLeft size={26} /></button>}
              <img
                src={images[active]}
                alt={t("{title}, image {index}", { title, index: active + 1 })}
                onPointerDown={event => { if (event.pointerType === 'touch') swipeStart.current = event.clientX; }}
                onPointerUp={event => {
                  if (swipeStart.current !== null && Math.abs(event.clientX - swipeStart.current) > 50) step(event.clientX < swipeStart.current ? 1 : -1);
                  swipeStart.current = null;
                }}
                onPointerCancel={() => { swipeStart.current = null; }}
              />
              {images.length > 1 && <button type="button" onClick={() => step(1)} aria-label={t("Next image")}><ChevronRight size={26} /></button>}
            </div>
            <p className="blog-lightbox-count" aria-live="polite">{active + 1} / {images.length}</p>
            <div className="blog-lightbox-thumbnails">
              {images.map((url, index) => (
                <button type="button" key={`${url}-${index}`} aria-label={t("Select image {index}", { index: index + 1 })} aria-pressed={index === active} onClick={() => setActive(index)}>
                  <img src={url} alt="" loading="lazy" />
                </button>
              ))}
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
