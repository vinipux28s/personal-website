import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import useEmblaCarousel from 'embla-carousel-react';
import { ArrowUpRight, Zap, Database, Brain, ChevronLeft, ChevronRight } from 'lucide-react';
import { ShowcaseDetailModal } from '../showcase/ShowcaseDetailModal';
import { projectsData, type ProjectData } from './projects-data';

export { projectsData } from './projects-data';

const iconMap = {
  zap: Zap,
  database: Database,
  brain: Brain,
};

function useProjectQueryParam() {
  const [projectId, setProjectId] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('project');
    if (id) {
      setProjectId(id);
    }
  }, []);

  const updateQueryParam = (id: string | null) => {
    const url = new URL(window.location.href);
    if (id) {
      url.searchParams.set('project', id);
    } else {
      url.searchParams.delete('project');
    }
    window.history.pushState({}, '', url.toString());
    setProjectId(id);
  };

  return { projectId, setProjectId: updateQueryParam };
}

function ProjectCardEnhanced({
  project,
  onClick,
  isActive,
}: {
  project: ProjectData;
  onClick: () => void;
  isActive: boolean;
}) {
  const Icon = iconMap[project.icon];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      animate={{
        scale: isActive ? 1.05 : 0.9,
        opacity: isActive ? 1 : 0.5,
        zIndex: isActive ? 10 : 1,
        y: 0,
      }}
      transition={{ duration: 0.3 }}
      className="embla__slide group relative w-[350px] shrink-0 cursor-pointer"
      onClick={onClick}
    >
      <div className="relative overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br from-[#0a0a0f] to-[#14141c] p-6 backdrop-blur-xl transition-all hover:border-[#0070f3]/50 hover:shadow-[0_0_30px_rgba(0,112,243,0.15)]">
        {project.media && project.media.length > 0 && (
          <div className="mb-4 -mx-2 -mt-2 h-32 overflow-hidden rounded-lg bg-white/5">
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0070f3]/20 to-[#00c3ff]/10">
              <span className="text-sm text-gray-500">Preview</span>
            </div>
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-br from-white/[0.03] to-transparent opacity-0 transition-opacity group-hover:opacity-100" />

        <div className="relative z-10">
          <div className="mb-4 flex items-start justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0070f3]/10 ring-1 ring-[#0070f3]/20">
              <Icon className="h-5 w-5 text-[#0070f3]" />
            </div>
            <motion.div
              whileHover={{ scale: 1.1, rotate: 45 }}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/5 transition-colors group-hover:bg-[#0070f3]/20"
            >
              <ArrowUpRight className="h-4 w-4 text-gray-400 group-hover:text-[#0070f3]" />
            </motion.div>
          </div>

          <h3 className="mb-2 text-lg text-white">{project.title}</h3>
          <p className="mb-4 line-clamp-2 text-sm leading-relaxed text-gray-400">
            {project.description}
          </p>

          <div className="mb-4 space-y-1.5">
            {project.features.slice(0, 2).map((feature, index) => (
              <div key={index} className="flex items-center gap-2 text-gray-500">
                <div className="h-1 w-1 rounded-full bg-[#0070f3]" />
                <span className="text-xs">{feature}</span>
              </div>
            ))}
            {project.features.length > 2 && (
              <span className="text-xs text-gray-600">+{project.features.length - 2} more</span>
            )}
          </div>

          {project.metrics && (
            <div className="rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2">
              <div className="mb-1 text-xs text-gray-500">Performance</div>
              <div className="text-sm text-[#0070f3]">{project.metrics}</div>
            </div>
          )}
        </div>

        <div className="absolute -bottom-20 -right-20 h-40 w-40 rounded-full bg-[#0070f3]/20 blur-[80px] opacity-0 transition-opacity group-hover:opacity-100" />
      </div>
    </motion.div>
  );
}

export function ProjectsSection() {
  const { projectId, setProjectId } = useProjectQueryParam();
  const selectedProject = projectsData.find((project) => project.id === projectId);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);
  const autoplayTimerRef = useRef<NodeJS.Timeout | null>(null);
  const autoplayDirectionRef = useRef<'forward' | 'backward'>('forward');

  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: false,
    align: 'center',
    containScroll: false,
    skipSnaps: false,
    startIndex: 0,
  });

  useEffect(() => {
    if (projectId && !selectedProject) {
      setProjectId(null);
    }
  }, [projectId, selectedProject, setProjectId]);

  const onSelect = useCallback(() => {
    if (!emblaApi) {
      return;
    }

    const snapIndex = emblaApi.selectedScrollSnap();
    setSelectedIndex(snapIndex);
    setCanScrollPrev(emblaApi.canScrollPrev());
    setCanScrollNext(emblaApi.canScrollNext());
  }, [emblaApi]);

  const resetAutoplay = useCallback(() => {
    if (autoplayTimerRef.current) {
      clearInterval(autoplayTimerRef.current);
    }

    autoplayTimerRef.current = setInterval(() => {
      if (!emblaApi) {
        return;
      }

      const currentIndex = emblaApi.selectedScrollSnap();
      const slides = emblaApi.scrollSnapList();
      const lastIndex = slides.length - 1;
      const direction = autoplayDirectionRef.current;

      if (direction === 'forward') {
        if (currentIndex < lastIndex) {
          emblaApi.scrollNext();
        } else {
          autoplayDirectionRef.current = 'backward';
          emblaApi.scrollPrev();
        }
      } else if (currentIndex > 0) {
        emblaApi.scrollPrev();
      } else {
        autoplayDirectionRef.current = 'forward';
        emblaApi.scrollNext();
      }
    }, 5000);
  }, [emblaApi]);

  const scrollPrev = useCallback(() => {
    if (!emblaApi) {
      return;
    }

    emblaApi.scrollPrev();
    resetAutoplay();
  }, [emblaApi, resetAutoplay]);

  const scrollNext = useCallback(() => {
    if (!emblaApi) {
      return;
    }

    emblaApi.scrollNext();
    resetAutoplay();
  }, [emblaApi, resetAutoplay]);

  const scrollTo = useCallback((index: number) => {
    if (!emblaApi) {
      return;
    }

    emblaApi.scrollTo(index);
    resetAutoplay();
  }, [emblaApi, resetAutoplay]);

  useEffect(() => {
    if (!emblaApi) {
      return;
    }

    onSelect();
    emblaApi.on('select', onSelect);
    emblaApi.on('reInit', onSelect);

    return () => {
      emblaApi.off('select', onSelect);
      emblaApi.off('reInit', onSelect);
    };
  }, [emblaApi, onSelect]);

  useEffect(() => {
    if (!emblaApi) {
      return;
    }

    resetAutoplay();
    return () => {
      if (autoplayTimerRef.current) {
        clearInterval(autoplayTimerRef.current);
      }
    };
  }, [emblaApi, resetAutoplay]);

  return (
    <>
      <div className="relative">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex gap-2">
            {projectsData.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => scrollTo(idx)}
                className={`h-2 rounded-full transition-all ${
                  idx === selectedIndex ? 'w-8 bg-[#0070f3]' : 'w-2 bg-white/20'
                }`}
              />
            ))}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={scrollPrev}
              disabled={!canScrollPrev}
              className="rounded-lg border border-white/10 bg-white/5 p-2 text-gray-400 transition-all hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-white/5 disabled:hover:text-gray-400"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={scrollNext}
              disabled={!canScrollNext}
              className="rounded-lg border border-white/10 bg-white/5 p-2 text-gray-400 transition-all hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-white/5 disabled:hover:text-gray-400"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="relative overflow-hidden" ref={emblaRef}>
          <div className="flex gap-3 px-2 py-4 sm:gap-4 sm:px-4 md:gap-6">
            {projectsData.map((project, idx) => (
              <ProjectCardEnhanced
                key={project.id}
                project={project}
                onClick={() => setProjectId(project.id)}
                isActive={idx === selectedIndex}
              />
            ))}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {selectedProject && (
          <ShowcaseDetailModal
            item={selectedProject}
            icon={iconMap[selectedProject.icon]}
            onClose={() => setProjectId(null)}
            descriptionTitle="About"
            bulletsTitle="Features"
            tagsTitle="Tech Stack"
            primaryLinkLabel="Live Demo"
          />
        )}
      </AnimatePresence>
    </>
  );
}
