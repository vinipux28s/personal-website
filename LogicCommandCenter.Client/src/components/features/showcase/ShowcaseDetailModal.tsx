import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, ExternalLink, Github, Play, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ShowcaseItem, ShowcaseMedia } from './showcase-types';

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
  accentColorClassName = 'text-[#0070f3]',
}: {
  media: ShowcaseMedia[];
  currentIndex: number;
  onIndexChange: (index: number) => void;
  accentColorClassName?: string;
}) {
  const current = media[currentIndex];

  return (
    <div className="relative">
      <div className="relative aspect-video overflow-hidden rounded-lg bg-black/50">
        {current.type === 'image' && current.src ? (
          <img
            src={current.src}
            alt={current.alt ?? current.caption ?? current.id}
            className="h-full w-full object-contain"
          />
        ) : current.type === 'video' && current.src ? (
          <video
            controls
            poster={current.thumbnail}
            className="h-full w-full"
          >
            <source src={current.src} />
          </video>
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0070f3]/20 to-[#00c3ff]/10 px-6 text-center">
            <div className="space-y-3">
              {current.type === 'video' && <Play className={`mx-auto h-14 w-14 ${accentColorClassName}`} />}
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
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setMediaIndex(0);
  }, [item.id]);

  useEffect(() => {
    setPortalTarget(document.body);
  }, []);

  useEffect(() => {
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const primaryLink = item.links?.live ?? item.links?.demo;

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

          {item.media && item.media.length > 0 && (
            <div className="mb-8">
              <MediaViewer
                media={item.media}
                currentIndex={mediaIndex}
                onIndexChange={setMediaIndex}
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
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {item.bullets.map((bullet) => (
                  <div key={bullet} className="flex items-center gap-3 text-gray-400">
                    <div className="h-2 w-2 rounded-full bg-[#0070f3]" />
                    <span>{bullet}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {item.tags && item.tags.length > 0 && (
            <div className="mb-8">
              <h3 className="mb-3 text-lg text-white">{tagsTitle}</h3>
              <div className="flex flex-wrap gap-2">
                {item.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-sm text-gray-400"
                  >
                    {tag}
                  </span>
                ))}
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
      </motion.div>
    </AnimatePresence>,
    portalTarget
  );
}
