import { recordExploration } from '../../../lib/exploration';
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, ExternalLink, FileText, Github, Gitlab, Play, X, Tag, Globe, Rocket } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import {
  SiReact,
  SiTypescript,
  SiNextdotjs,
  SiNodedotjs,
  SiDotnet,
  SiPostgresql,
  SiSqlite,
  SiPrisma,
  SiSignal,
  SiRust,
  SiTauri,
  SiDocker,
  SiGithubactions,
  SiFastapi,
  SiKubernetes,
  SiGooglecloud,
  SiRedis,
  SiOpenai,
} from 'react-icons/si';
import { TbBrandCSharp, TbBinaryTree2, TbTopologyStar3, TbBrandOauth, TbBrandFramerMotion } from 'react-icons/tb';
import { PiBracketsCurlyBold, PiBrainBold } from 'react-icons/pi';
import type { ShowcaseItem, ShowcaseMedia } from './showcase-types';
import { useThemeMode } from '../../../hooks/useThemeMode';
import { useSiteLocale } from '../../../i18n/locale-context';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import { portfolioPolishCopy } from '../../../i18n/portfolio-polish-copy';

type TagIconComponent = React.ComponentType<{ className?: string }>;

const tagIconMap: Record<string, TagIconComponent> = {
  react: SiReact,
  typescript: SiTypescript,
  'next.js': SiNextdotjs,
  'node.js': SiNodedotjs,
  'asp.net core': SiDotnet,
  '.net': SiDotnet,
  '.net 8': SiDotnet,
  postgresql: SiPostgresql,
  sqlite: SiSqlite,
  prisma: SiPrisma,
  'ef core': TbBrandCSharp,
  signalr: SiSignal,
  sse: TbTopologyStar3,
  yjs: PiBracketsCurlyBold,
  crdt: PiBracketsCurlyBold,
  rust: SiRust,
  tauri: SiTauri,
  tiptap: PiBracketsCurlyBold,
  docker: SiDocker,
  'github actions': SiGithubactions,
  oauth: TbBrandOauth,
  monaco: PiBracketsCurlyBold,
  fastapi: SiFastapi,
  kubernetes: SiKubernetes,
  'cloud run': SiGooglecloud,
  redis: SiRedis,
  cqrs: TbBinaryTree2,
  'ai ide': PiBrainBold,
  llm: PiBrainBold,
  groq: PiBrainBold,
  'computer vision': OpenAiVisionProxyIcon,
  gamification: Rocket,
  'local-first': Globe,
  'framer motion': TbBrandFramerMotion,
  openai: SiOpenai,
};

function OpenAiVisionProxyIcon(props: { className?: string }) {
  return <SiOpenai className={props.className} />;
}

function getTagIcon(tag: string): TagIconComponent {
  return tagIconMap[tag.trim().toLowerCase()] ?? Tag;
}

interface ShowcaseDetailModalProps {
  item: ShowcaseItem;
  onClose: () => void;
  icon: LucideIcon;
  accentColorClassName?: string;
  descriptionTitle?: string;
  bulletsTitle?: string;
  tagsTitle?: string;
  primaryLinkLabel?: string;
  explorationGroup?: 'projects' | 'vault';
}

function MediaViewer({
  media,
  explorationGroup,
  currentIndex,
  onIndexChange,
  onImageClick,
  accentColorClassName = 'text-[#0070f3]',
  isLightTheme,
  copy,
}: {
  media: ShowcaseMedia[];
  explorationGroup: 'projects' | 'vault';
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
  const current = media[currentIndex];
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
            onClick={onImageClick}
            className="group relative h-full w-full cursor-zoom-in"
            aria-label="Open image preview"
          >
            <img
              src={current.src}
              alt={current.alt ?? current.caption ?? current.id}
              className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.01]"
            />
            <div className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-black/60 px-3 py-1 text-xs text-white/85 opacity-0 transition-opacity group-hover:opacity-100">
              {copy.clickToZoom}
            </div>
          </button>
        ) : current.type === 'video' && current.src ? (
          <video
            onPlaying={() => recordExploration(explorationGroup === 'vault' ? 'vault.media' : 'projects.video')}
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
              onLoad={() => recordExploration(explorationGroup === 'vault' ? 'vault.media' : 'projects.pdf')}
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
              onClick={() => onIndexChange((currentIndex - 1 + media.length) % media.length)}
              className={`absolute left-4 top-1/2 z-10 flex -translate-y-1/2 items-center justify-center rounded-full p-3 transition-all ${navButtonClass}`}
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => onIndexChange((currentIndex + 1) % media.length)}
              className={`absolute right-4 top-1/2 z-10 flex -translate-y-1/2 items-center justify-center rounded-full p-3 transition-all ${navButtonClass}`}
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {media.length > 1 && (
        <div className="mt-4 flex justify-center gap-2">
          {media.map((entry, idx) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => onIndexChange(idx)}
              className={`h-2 w-2 rounded-full transition-colors ${
                idx === currentIndex ? 'bg-[#0070f3]' : dotInactiveClass
              }`}
            />
          ))}
        </div>
      )}

      {current.caption && (
        <p className="mt-2 text-center text-sm text-gray-500">{current.caption}</p>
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
  explorationGroup = 'projects',
}: ShowcaseDetailModalProps) {
  const { copy, locale } = useSiteLocale();
  const reducedMotion = useReducedMotion();
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const { isLightTheme } = useThemeMode();
  const [mediaIndex, setMediaIndex] = useState(0);
  const [isImageZoomed, setIsImageZoomed] = useState(false);
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);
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

  useEffect(() => {
    setPortalTarget(document.body);
  }, []);

  useEffect(() => {
    const element = dialog.current;
    if (!element || !portalTarget) return;
    const trigger = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    element.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      element.close();
      document.body.style.overflow = overflow;
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, [portalTarget]);

  useEffect(() => { if (portalTarget) recordExploration(explorationGroup === 'vault' ? 'vault.open' : 'projects.open'); }, [portalTarget, item.id, explorationGroup]);
  const source = item.links?.source ?? (item.links?.github ? { url: item.links.github, provider: 'github' as const } : undefined);
  const primaryLink = item.links?.live ?? item.links?.demo;
  const activeImage = inferredMedia?.[mediaIndex];
  const shellClass = isLightTheme
    ? 'border-slate-200/90 bg-white text-slate-950 shadow-[0_24px_70px_rgba(15,23,42,0.12)]'
    : 'border-white/10 bg-[#0a0a0f] text-white';
  const mutedTextClass = isLightTheme ? 'text-slate-600' : 'text-gray-400';
  const headingClass = isLightTheme ? 'text-slate-950' : 'text-white';
  const closeButtonClass = isLightTheme
    ? 'bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-900'
    : 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white';
  const tagClass = isLightTheme
    ? 'border-slate-200 bg-slate-50 text-slate-700'
    : 'border-white/10 bg-white/5 text-gray-300';
  const secondaryLinkClass = isLightTheme
    ? 'border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
    : 'border-white/10 text-gray-400 hover:bg-white/5';

  if (!portalTarget) {
    return null;
  }

  return createPortal(
    <AnimatePresence>
      <motion.dialog data-exploration-blocking ref={dialog} aria-labelledby={titleId}
        onCancel={event => { event.preventDefault(); if (isImageZoomed) setIsImageZoomed(false); else onClose(); }}
        initial={reducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: reducedMotion ? 0 : 0.2 }}
        className="fixed inset-0 z-50 m-0 h-dvh max-h-none w-screen max-w-none items-center justify-center border-0 bg-black/80 p-4 backdrop-blur-sm open:flex"
        onClick={onClose}
      >
        <motion.div
          initial={reducedMotion ? false : { scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.2 }}
          className={`relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border p-8 ${shellClass}`}
          onClick={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            autoFocus
            aria-label={portfolioPolishCopy(locale).close}
            onClick={onClose}
            className={`absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-lg ${closeButtonClass}`}
          >
            <X className="h-5 w-5" />
          </button>

          <div className="mb-6 flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#0070f3]/10 ring-1 ring-[#0070f3]/20">
              <Icon className={`h-7 w-7 ${accentColorClassName}`} />
            </div>
            <div>
              <h2 id={titleId} className={`pr-8 text-2xl font-semibold ${headingClass}`}>{item.title}</h2>
              {item.metrics && (
                <p className={`text-sm ${accentColorClassName}`}>{item.metrics}</p>
              )}
            </div>
          </div>

          {inferredMedia && inferredMedia.length > 0 && (
            <div className="mb-8">
              <MediaViewer explorationGroup={explorationGroup}
                media={inferredMedia}
                currentIndex={mediaIndex}
                onIndexChange={index => { setMediaIndex(index); recordExploration(explorationGroup === 'vault' ? 'vault.media' : 'projects.media'); }}
                onImageClick={() => {
                  if (inferredMedia?.[mediaIndex]?.type === 'image') {
                    setIsImageZoomed(true); recordExploration(explorationGroup === 'vault' ? 'vault.media' : 'projects.zoom');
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
                      <TagIcon className="h-4 w-4 shrink-0 text-[#66b3ff]" />
                      {tag}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {(primaryLink || source || item.links?.audit) && (
            <div className="flex flex-wrap gap-4">
              {item.links?.audit && <a href={item.links.audit} target="_blank" rel="noopener noreferrer"
                className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 ${secondaryLinkClass}`}>
                <ExternalLink aria-hidden="true" className="h-4 w-4" /> PageSpeed Insights
              </a>}
              {primaryLink && (
                <a
                  onClick={() => recordExploration(explorationGroup === 'vault' ? 'vault.link' : 'projects.link')}
                  href={primaryLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0070f3] px-4 py-2 text-white hover:bg-[#0060d3]"
                >
                  <ExternalLink className="h-4 w-4" />
                  {primaryLinkLabel}
                </a>
              )}
              {source && (
                <a
                  onClick={() => recordExploration(explorationGroup === 'vault' ? 'vault.link' : 'projects.link')}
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
        </motion.div>

        <AnimatePresence>
          {isImageZoomed && activeImage?.type === 'image' && activeImage.src && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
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
                aria-label="Close image preview"
              >
                <X className="h-5 w-5" />
              </button>
              <motion.img
                initial={reducedMotion ? false : { scale: 0.96, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.98, opacity: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.2 }}
                src={activeImage.src}
                alt={activeImage.alt ?? activeImage.caption ?? activeImage.id}
                className="max-h-[92vh] max-w-[92vw] object-contain"
                onClick={(event) => event.stopPropagation()}
              />
              {activeImage.caption && (
                <div className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-black/70 px-4 py-2 text-sm text-white/85">
                  {activeImage.caption}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.dialog>
    </AnimatePresence>,
    portalTarget
  );
}
