import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, ExternalLink, FileText, Github, Play, X, Tag, Globe, Rocket } from 'lucide-react';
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
}

function MediaViewer({
  media,
  currentIndex,
  onIndexChange,
  onImageClick,
  accentColorClassName = 'text-[#0070f3]',
}: {
  media: ShowcaseMedia[];
  currentIndex: number;
  onIndexChange: (index: number) => void;
  onImageClick: () => void;
  accentColorClassName?: string;
}) {
  const current = media[currentIndex];
  const isPdf = current.type === 'pdf' && current.src;
  const frameSrc = isPdf ? `${current.src}#toolbar=0&navpanes=0&scrollbar=1&view=FitH` : undefined;
  const viewerClassName = isPdf
    ? 'relative min-h-[32rem] overflow-hidden rounded-lg bg-[#05070b]'
    : 'relative aspect-video overflow-hidden rounded-lg bg-black/50';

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
              Click to zoom
            </div>
          </button>
        ) : current.type === 'video' && current.src ? (
          <video
            controls
            poster={current.thumbnail}
            className="h-full w-full"
          >
            <source src={current.src} />
          </video>
        ) : current.type === 'pdf' && current.src ? (
          <div className="flex h-full min-h-[32rem] flex-col">
            <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-4 py-3">
              <div className="flex items-center gap-2 text-sm text-gray-300">
                <FileText className={`h-4 w-4 ${accentColorClassName}`} />
                <span>Certificate Preview</span>
              </div>
              <a
                href={current.src}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-gray-300 transition-colors hover:bg-white/10 hover:text-white"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open PDF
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
              <p className="text-sm text-gray-300">{current.caption ?? 'Media preview'}</p>
            </div>
          </div>
        )}

        {media.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => onIndexChange((currentIndex - 1 + media.length) % media.length)}
              className="absolute left-4 top-1/2 z-10 flex -translate-y-1/2 items-center justify-center rounded-full bg-black/50 p-3 text-white transition-all hover:bg-black/70"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => onIndexChange((currentIndex + 1) % media.length)}
              className="absolute right-4 top-1/2 z-10 flex -translate-y-1/2 items-center justify-center rounded-full bg-black/50 p-3 text-white transition-all hover:bg-black/70"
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
                idx === currentIndex ? 'bg-[#0070f3]' : 'bg-white/20'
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
}: ShowcaseDetailModalProps) {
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
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (isImageZoomed) {
          setIsImageZoomed(false);
        } else {
          onClose();
        }
      }
    };

    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isImageZoomed, onClose]);

  const primaryLink = item.links?.live ?? item.links?.demo;
  const activeImage = inferredMedia?.[mediaIndex];

  if (!portalTarget) {
    return null;
  }

  return createPortal(
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-white/10 bg-[#0a0a0f] p-8"
          onClick={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 rounded-lg bg-white/5 p-2 text-gray-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="mb-6 flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#0070f3]/10 ring-1 ring-[#0070f3]/20">
              <Icon className={`h-7 w-7 ${accentColorClassName}`} />
            </div>
            <div>
              <h2 className="text-2xl font-semibold text-white">{item.title}</h2>
              {item.metrics && (
                <p className={`text-sm ${accentColorClassName}`}>{item.metrics}</p>
              )}
            </div>
          </div>

          {inferredMedia && inferredMedia.length > 0 && (
            <div className="mb-8">
              <MediaViewer
                media={inferredMedia}
                currentIndex={mediaIndex}
                onIndexChange={setMediaIndex}
                onImageClick={() => {
                  if (inferredMedia?.[mediaIndex]?.type === 'image') {
                    setIsImageZoomed(true);
                  }
                }}
                accentColorClassName={accentColorClassName}
              />
            </div>
          )}

          <div className="mb-8">
            <h3 className="mb-3 text-lg text-white">{descriptionTitle}</h3>
            <p className="leading-relaxed text-gray-400">
              {item.longDescription || item.description}
            </p>
          </div>

          {item.bullets && item.bullets.length > 0 && (
            <div className="mb-8">
              <h3 className="mb-3 text-lg text-white">{bulletsTitle}</h3>
              <div className="grid auto-rows-fr grid-cols-1 gap-3 md:grid-cols-2">
                {item.bullets.map((bullet) => (
                  <div
                    key={bullet}
                    className="flex h-full min-h-[4.5rem] items-start gap-3 text-gray-400"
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
              <h3 className="mb-3 text-lg text-white">{tagsTitle}</h3>
              <div className="flex flex-wrap gap-2">
                {item.tags.map((tag) => {
                  const TagIcon = getTagIcon(tag);

                  return (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-sm text-gray-300"
                    >
                      <TagIcon className="h-4 w-4 shrink-0 text-[#66b3ff]" />
                      {tag}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {(primaryLink || item.links?.github) && (
            <div className="flex gap-4">
              {primaryLink && (
                <a
                  href={primaryLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0070f3] px-4 py-2 text-white hover:bg-[#0060d3]"
                >
                  <ExternalLink className="h-4 w-4" />
                  {primaryLinkLabel}
                </a>
              )}
              {item.links?.github && (
                <a
                  href={item.links.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2 text-gray-400 hover:bg-white/5"
                >
                  <Github className="h-4 w-4" />
                  View Source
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
                initial={{ scale: 0.96, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.98, opacity: 0 }}
                transition={{ duration: 0.2 }}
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
      </motion.div>
    </AnimatePresence>,
    portalTarget
  );
}
