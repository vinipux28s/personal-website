import { useEffect, useId, useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, ChevronLeft, ChevronRight, ExternalLink, FileText, Github, Gitlab, Play, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { getTagIcon } from './tag-icons';
import type { ShowcaseItem, ShowcaseMedia } from './showcase-types';
import { useThemeMode } from '../../../hooks/useThemeMode';
import { useSiteLocale } from '../../../i18n/locale-context';
import { portfolioPolishCopy } from '../../../i18n/portfolio-polish-copy';
import './showcase-detail-modal.css';

export interface ShowcaseDetailModalProps {
  item: ShowcaseItem;
  onClose: () => void;
  icon: LucideIcon;
  accentColorClassName?: string;
  descriptionTitle?: string;
  bulletsTitle?: string;
  tagsTitle?: string;
  primaryLinkLabel?: string;
  note?: string;
}

function usePhotoSwipe(move: (direction: number) => void) {
  const start = useRef<number | null>(null);
  const swiped = useRef(false);
  return {
    swiped,
    handlers: {
      style: { touchAction: 'pan-y pinch-zoom' },
      onPointerDown(event: PointerEvent) {
        swiped.current = false;
        start.current = event.isPrimary && event.pointerType === 'touch' ? event.clientX : null;
      },
      onPointerCancel() { start.current = null; },
      onPointerUp(event: PointerEvent) {
        const x = start.current;
        start.current = null;
        if (x === null || Math.abs(event.clientX - x) < 40) return;
        swiped.current = true;
        move(event.clientX < x ? 1 : -1);
      },
    },
  };
}

function MediaViewer({
  media,
  currentIndex,
  onIndexChange,
  onImageClick,
  accentColorClassName = 'text-[#0070f3]',
  isLightTheme,
  copy,
}: {
  media: ShowcaseMedia[];
  currentIndex: number;
  onIndexChange: (index: number) => void;
  onImageClick: () => void;
  accentColorClassName?: string;
  isLightTheme: boolean;
  copy: {
    clickToZoom: string;
    openPdf: string;
    mediaPreview: string;
  };
}) {
  const { copy: { projects } } = useSiteLocale();
  const current = media[currentIndex];
  const swipe = usePhotoSwipe(direction => onIndexChange((currentIndex + direction + media.length) % media.length));

  // Limit speculative work to the neighboring stills of the open gallery.
  useEffect(() => {
    const neighbors = new Set([(currentIndex + 1) % media.length, (currentIndex + media.length - 1) % media.length]);
    const images: HTMLImageElement[] = [];
    for (const index of neighbors) {
      const entry = media[index];
      if (index === currentIndex || entry.type !== 'image' || !entry.src) continue;
      const image = new Image();
      image.fetchPriority = 'low';
      image.src = entry.src;
      images.push(image);
      void image.decode().catch(() => {});
    }
    return () => { images.length = 0; };
  }, [media, currentIndex]);
  const isPdf = current.type === 'pdf' && current.src;
  const frameSrc = isPdf ? `${current.src}#toolbar=0&navpanes=0&scrollbar=1&view=FitH` : undefined;
  const viewerClassName = isPdf
    ? `relative min-h-[32rem] overflow-hidden rounded-lg ${isLightTheme ? 'bg-slate-100' : 'bg-[#05070b]'}`
    : `relative aspect-video overflow-hidden rounded-lg ${isLightTheme ? 'bg-slate-100' : 'bg-black/50'}`;
  const pdfBarClass = isLightTheme
    ? 'border-b border-slate-200 bg-slate-50 px-4 py-3'
    : 'border-b border-white/10 bg-white/[0.03] px-4 py-3';
  const pdfTextClass = isLightTheme ? 'text-slate-700' : 'text-gray-300';
  const pdfButtonClass = isLightTheme
    ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-950'
    : 'border-white/10 bg-white/5 text-gray-300 hover:bg-white/10 hover:text-white';
  const navButtonClass = isLightTheme
    ? 'bg-white/90 text-slate-800 hover:bg-white shadow-md'
    : 'bg-black/50 text-white hover:bg-black/70';
  const dotInactiveClass = isLightTheme ? 'bg-slate-300' : 'bg-white/20';

  return (
    <div className="relative">
      <div className={viewerClassName}>
        {current.type === 'image' && current.src ? (
          <button
            type="button"
            {...swipe.handlers}
            onClick={event => { if (!swipe.swiped.current || !event.detail) onImageClick(); }}
            className="group relative h-full w-full cursor-zoom-in"
            aria-label={copy.clickToZoom}
          >
            <img
              decoding="async"
              src={current.src}
              alt={current.alt ?? current.caption ?? current.id}
              className="h-full w-full object-contain"
            />
            <div className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-black/60 px-3 py-1 text-xs text-white/85 opacity-0 transition-opacity group-hover:opacity-100">
              {copy.clickToZoom}
            </div>
          </button>
        ) : current.type === 'video' && current.src ? (
          <video
            key={current.id}
            aria-label={current.caption}
            playsInline
            preload="metadata"
            controls
            poster={current.thumbnail}
            className="h-full w-full"
          >
            <source src={current.src} />
          </video>
        ) : current.type === 'pdf' && current.src ? (
          <div className="flex h-full min-h-[32rem] flex-col">
            <div className={`flex items-center justify-between ${pdfBarClass}`}>
              <div className={`flex items-center gap-2 text-sm ${pdfTextClass}`}>
                <FileText className={`h-4 w-4 ${accentColorClassName}`} />
                <span>{copy.mediaPreview}</span>
              </div>
              <a
                href={current.src}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs transition-colors ${pdfButtonClass}`}
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {copy.openPdf}
              </a>
            </div>
            <iframe
              src={frameSrc}
              title={current.caption ?? current.id}
              className="h-[32rem] w-full bg-white"
            />
          </div>
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0070f3]/20 to-[#00c3ff]/10 px-6 text-center">
            <div className="space-y-3">
              {current.type === 'video' && <Play className={`mx-auto h-14 w-14 ${accentColorClassName}`} />}
              {current.type === 'pdf' && <FileText className={`mx-auto h-14 w-14 ${accentColorClassName}`} />}
              <p className={`text-sm ${isLightTheme ? 'text-slate-600' : 'text-gray-300'}`}>{current.caption ?? copy.mediaPreview}</p>
            </div>
          </div>
        )}

        {media.length > 1 && (
          <>
            <button
              type="button"
              aria-label={projects.previous}
              onClick={() => onIndexChange((currentIndex - 1 + media.length) % media.length)}
              className={`absolute left-4 top-1/2 z-10 flex -translate-y-1/2 items-center justify-center rounded-full p-3 transition-colors ${navButtonClass}`}
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label={projects.next}
              onClick={() => onIndexChange((currentIndex + 1) % media.length)}
              className={`absolute right-4 top-1/2 z-10 flex -translate-y-1/2 items-center justify-center rounded-full p-3 transition-colors ${navButtonClass}`}
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {media.length > 1 && (
        <div className="mt-2 flex flex-wrap justify-center">
          {media.map((entry, idx) => (
            <button
              key={entry.id}
              type="button"
              aria-label={entry.caption || copy.mediaPreview + ' ' + (idx + 1)}
              aria-pressed={idx === currentIndex}
              onClick={() => onIndexChange(idx)}
              className="grid h-8 w-8 place-items-center"
            ><span className={`h-2.5 w-2.5 rounded-full transition-colors ${
                idx === currentIndex ? 'bg-[#0070f3]' : dotInactiveClass
              }`} /></button>
          ))}
        </div>
      )}

      {current.caption && (
        <p aria-live="polite" className={`mt-2 text-center text-sm ${pdfTextClass}`}>{current.caption}</p>
      )}
    </div>
  );
}

export function ShowcaseDetailModal({
  item,
  onClose,
  icon: Icon,
  accentColorClassName = 'text-[#0070f3]',
  descriptionTitle = 'About',
  bulletsTitle = 'Details',
  tagsTitle = 'Tags',
  primaryLinkLabel = 'Open',
  note,
}: ShowcaseDetailModalProps) {
  const { copy, locale } = useSiteLocale();
  const dialog = useRef<HTMLDialogElement>(null);
  const zoomTrigger = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const { isLightTheme } = useThemeMode();
  const [mediaIndex, setMediaIndex] = useState(0);
  const [isImageZoomed, setIsImageZoomed] = useState(false);
  const portalTarget = typeof document === 'undefined' ? null : document.body;
  const inferredMedia = !item.media?.length && item.links?.live?.toLowerCase().endsWith('.pdf')
    ? [
        {
          id: `${item.id}-pdf-preview`,
          type: 'pdf' as const,
          src: item.links.live,
          caption: `${item.title} certificate preview`,
        },
      ]
    : item.media;

  useEffect(() => {
    setMediaIndex(0);
    setIsImageZoomed(false);
  }, [item.id]);

  useLayoutEffect(() => {
    if (!isImageZoomed && zoomTrigger.current) {
      zoomTrigger.current.focus({ preventScroll: true });
      zoomTrigger.current = null;
    }
  }, [isImageZoomed]);

  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element || !portalTarget) return;
    const trigger = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    element.showModal();
    element.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
    document.body.style.overflow = 'hidden';
    return () => {
      element.close();
      document.body.style.overflow = overflow;
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, [portalTarget]);

  const source = item.links?.source ?? (item.links?.github ? { url: item.links.github, provider: 'github' as const } : undefined);
  const primaryLink = item.links?.live ?? item.links?.demo;
  const externalPrimary = primaryLink?.startsWith('https://');
  const activeImage = inferredMedia?.[mediaIndex];
  const shellClass = isLightTheme
    ? 'bg-white border-slate-200 text-slate-950'
    : 'bg-[#111720] border-white/10 text-white';
  const mutedTextClass = isLightTheme ? 'text-slate-600' : 'text-gray-300';
  const headingClass = isLightTheme ? 'text-slate-950' : 'text-white';
  const closeButtonClass = 'liquid-glass-pill rounded-full';
  const tagClass = isLightTheme
    ? 'border-slate-200 bg-slate-50 text-slate-700'
    : 'border-white/10 bg-white/5 text-gray-300';
  const secondaryLinkClass = isLightTheme
    ? 'border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
    : 'border-white/10 text-gray-400 hover:bg-white/5';

  const photos = inferredMedia?.flatMap((entry, index) => entry.type === 'image' && entry.src ? [index] : []) ?? [];
  const movePhoto = (direction: number) => {
    if (photos.length > 1) setMediaIndex(index => photos[(photos.indexOf(index) + direction + photos.length) % photos.length]);
  };
  const zoomSwipe = usePhotoSwipe(movePhoto);

  if (!portalTarget) {
    return null;
  }

  return createPortal(
      <dialog ref={dialog} aria-labelledby={titleId}
        onCancel={event => { event.preventDefault(); if (isImageZoomed) setIsImageZoomed(false); else onClose(); }}
        onKeyDown={event => {
          if (!inferredMedia || inferredMedia.length < 2 || event.altKey || event.ctrlKey || event.metaKey
            || (event.target as HTMLElement).closest('video, iframe, input, textarea, select')) return;
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
          event.preventDefault();
          const direction = event.key === 'ArrowRight' ? 1 : -1;
          if (isImageZoomed) movePhoto(direction);
          else setMediaIndex(index => (index + direction + inferredMedia.length) % inferredMedia.length);
        }}
        className={`showcase-detail-dialog fixed inset-0 z-50 m-0 h-dvh max-h-none w-screen max-w-none items-center justify-center border-0 p-4 open:flex ${
          isLightTheme ? 'bg-slate-950/24' : 'bg-[#030812]/42'
        }`}
        onClick={event => { if (event.target === event.currentTarget) onClose(); }}
      >
        <div
          inert={isImageZoomed}
          className={`showcase-detail-panel shadow-2xl relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border ${shellClass}`}
          onClick={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            aria-label={portfolioPolishCopy(locale).close}
            onClick={onClose}
            className={`absolute right-4 top-4 z-20 flex h-11 w-11 items-center justify-center ${closeButtonClass}`}
          >
            <X className="h-5 w-5" />
          </button>

          <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-8">

          <div className="mb-6 flex items-center gap-3 pr-12">
            <div className="hidden h-14 w-14 shrink-0 items-center sm:flex justify-center rounded-xl bg-[#0070f3]/10 ring-1 ring-[#0070f3]/20">
              <Icon className={`h-7 w-7 ${accentColorClassName}`} />
            </div>
            <div>
              <h2 id={titleId} className={`text-xl break-words font-semibold sm:text-2xl ${headingClass}`}>{item.title}</h2>
              {item.metrics && (
                <p className={`text-sm ${isLightTheme ? 'text-[#075bc7]' : 'text-[#86bdff]'}`}>{item.metrics}</p>
              )}
            </div>
          </div>

          {(primaryLink || source || item.links?.audit) && (
            <div className="mb-6 flex flex-wrap gap-3 text-sm">
              {item.links?.audit && <a href={item.links.audit} target="_blank" rel="noopener noreferrer"
                className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 ${secondaryLinkClass}`}>
                <ExternalLink aria-hidden="true" className="h-4 w-4" /> PageSpeed Insights
              </a>}
              {primaryLink && (
                <a
                  href={primaryLink}
                  target={item.links?.demo ? undefined : '_blank'}
                  rel={item.links?.demo ? undefined : 'noopener noreferrer'}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0760ca] px-4 py-2 text-white hover:bg-[#0060d3]"
                >
                  {externalPrimary ? <ExternalLink aria-hidden="true" className="h-4 w-4" /> : item.links?.demo
                    ? <ArrowRight aria-hidden="true" className="h-4 w-4" /> : <FileText aria-hidden="true" className="h-4 w-4" />}
                  {primaryLinkLabel}
                </a>
              )}
              {item.links?.nuget && <a href={item.links.nuget} target="_blank" rel="noopener noreferrer"
                className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 ${secondaryLinkClass}`}>
                <ExternalLink aria-hidden="true" className="h-4 w-4" /> Limiter.Core · NuGet
              </a>}
              {source && (
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 ${secondaryLinkClass}`}
                >
                  {source.provider === 'gitlab' ? <Gitlab aria-hidden="true" className="h-4 w-4" /> : <Github aria-hidden="true" className="h-4 w-4" />}
                  {copy.showcase.viewSource} · {source.provider === 'gitlab' ? 'GitLab' : 'GitHub'}
                </a>
              )}
            </div>
          )}

          {inferredMedia && inferredMedia.length > 0 && (
            <div className="mb-8">
              <MediaViewer
                media={inferredMedia}
                currentIndex={mediaIndex}
                onIndexChange={index => { setMediaIndex(index); }}
                onImageClick={() => {
                  if (inferredMedia?.[mediaIndex]?.type === 'image') {
                    zoomTrigger.current = document.activeElement as HTMLElement | null;
                    setIsImageZoomed(true);
                  }
                }}
                accentColorClassName={accentColorClassName}
                isLightTheme={isLightTheme}
                copy={{
                  clickToZoom: copy.showcase.clickToZoom,
                  openPdf: copy.showcase.openPdf,
                  mediaPreview: copy.showcase.mediaPreview,
                }}
              />
            </div>
          )}

          <div className="mb-8">
            <h3 className={`mb-3 text-lg ${headingClass}`}>{descriptionTitle}</h3>
            <p className={`leading-relaxed ${mutedTextClass}`}>
              {item.longDescription || item.description}
            </p>
            {note && <p className={`mt-3 text-sm ${mutedTextClass}`}>{note}</p>}
            {item.id === 'synthi' && <a href="https://vectant.dev/" target="_blank" rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-2 text-sm underline underline-offset-4">
              {copy.hero.companySite} <ExternalLink aria-hidden="true" size={14} />
            </a>}
          </div>

          {item.bullets && item.bullets.length > 0 && (
            <div className="mb-8">
              <h3 className={`mb-3 text-lg ${headingClass}`}>{bulletsTitle}</h3>
              <div className="grid auto-rows-fr grid-cols-1 gap-3 md:grid-cols-2">
                {item.bullets.map((bullet) => (
                  <div
                    key={bullet}
                    className={`flex h-full min-h-[4.5rem] items-start gap-3 ${mutedTextClass}`}
                  >
                    <div className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#0070f3]" />
                    <span className="text-sm leading-6">{bullet}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {item.tags && item.tags.length > 0 && (
            <div className="mb-8">
              <h3 className={`mb-3 text-lg ${headingClass}`}>{tagsTitle}</h3>
              <div className="flex flex-wrap gap-2">
                {item.tags.map((tag) => {
                  const TagIcon = getTagIcon(tag);

                  return (
                    <span
                      key={tag}
                      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm ${tagClass}`}
                    >
                      <TagIcon aria-hidden="true" className={`h-4 w-4 shrink-0 ${isLightTheme ? 'text-[#0060cc]' : 'text-[#83c3ff]'}`} />
                      {tag}
                    </span>
                  );
                })}
              </div>
            </div>
          )}


          </div>
        </div>

        {isImageZoomed && activeImage?.type === 'image' && activeImage.src && (
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/95 p-4"
            onClick={(event) => {
              event.stopPropagation();
              setIsImageZoomed(false);
            }}
          >
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setIsImageZoomed(false);
              }}
              className="absolute right-4 top-4 rounded-lg bg-white/10 p-2 text-white hover:bg-white/20"
              autoFocus
              aria-label={copy.showcase.closePreview}
            >
              <X className="h-5 w-5" />
            </button>
            {photos.length > 1 && [-1, 1].map(direction => (
              <button
                key={direction}
                type="button"
                aria-label={direction < 0 ? copy.projects.previous : copy.projects.next}
                className={`absolute top-1/2 z-10 -translate-y-1/2 rounded-full bg-black/70 p-3 text-white hover:bg-black ${direction < 0 ? 'left-2' : 'right-2'}`}
                onClick={event => { event.stopPropagation(); movePhoto(direction); }}
              >
                {direction < 0 ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
              </button>
            ))}
            <img
              {...zoomSwipe.handlers}
              decoding="async"
              src={activeImage.src}
              alt={activeImage.alt ?? activeImage.caption ?? activeImage.id}
              className="max-h-[92vh] max-w-[92vw] object-contain"
              onClick={(event) => event.stopPropagation()}
            />
            {activeImage.caption && (
              <div aria-live="polite" className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-black/70 px-4 py-2 text-sm text-white/85">
                {activeImage.caption}
              </div>
            )}
          </div>
        )}
      </dialog>,
    portalTarget
  );
}
