import { StackedCardsInteraction } from '../../ui/stacked-cards-interaction';
import { recordExploration } from '../../../lib/exploration';
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import { usePageVisibility } from '../../../hooks/usePageVisibility';
import { useViewportVisibility } from '../../../hooks/useViewportVisibility';
import useEmblaCarousel from 'embla-carousel-react';
import {
  ArrowUpRight,
  Zap,
  Database,
  Brain,
  ChevronLeft,
  ChevronRight,
  Tag,
  Play,
  Pause,
  Globe,
  Rocket,
} from 'lucide-react';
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
import { ShowcaseDetailModal } from '../showcase/ShowcaseDetailModal';
import { type ProjectData } from './projects-data';
import { useSiteLocale } from '../../../i18n/locale-context';
import { portfolioTheme } from '../../../lib/portfolio-theme';
import { getProjectsData } from '../../../i18n/localized-data';

export { projectsData } from './projects-data';
export { getProjectsData } from '../../../i18n/localized-data';

const PROJECT_AUTOSCROLL_STORAGE_KEY = 'lcc-projects-autoscroll';
type TagIconComponent = React.ComponentType<{ className?: string }>;

const PROJECT_TARGET_ALIASES: Record<string, string> = {
  logiccommandcenter: 'personal-website',
  personalwebsite: 'personal-website',
  portfolio: 'personal-website',
  cloudcostallocation: 'atomity-frontend-challenge',
  cloudcost: 'atomity-frontend-challenge',
  atomity: 'atomity-frontend-challenge',
  vectant: 'synthi',
  synthiide: 'synthi',
  hivemindconnectconquerthrive: 'hivemind',
};

const iconMap = {
  zap: Zap,
  database: Database,
  brain: Brain,
};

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

function normalizeProjectTarget(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function getTagIcon(tag: string): TagIconComponent {
  return tagIconMap[tag.trim().toLowerCase()] ?? Tag;
}

function useProjectQueryParam() {
  const [projectId, setProjectId] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('project');
    if (id) {
      setProjectId(id);
    }
  }, []);

  const updateQueryParam = useCallback((id: string | null) => {
    const url = new URL(window.location.href);
    if (id) {
      url.searchParams.set('project', id);
    } else {
      url.searchParams.delete('project');
    }
    window.history.pushState({}, '', url.toString());
    setProjectId(id);
  }, []);

  return { projectId, setProjectId: updateQueryParam };
}

function ProjectCardEnhanced({
  project,
  onClick,
  isActive,
  moreFeaturesLabel,
  isLightTheme,
}: {
  project: ProjectData;
  onClick: () => void;
  isActive: boolean;
  moreFeaturesLabel: string;
  isLightTheme: boolean;
}) {
  // Keep the existing card prop contract; root CSS now resolves its palette.
  void isLightTheme;
  const Icon = iconMap[project.icon];
  const cardShellClass = "pf-theme-3-1";
  const titleClass = "pf-theme-3-2";
  const bodyClass = "pf-theme-3-3";
  const featureClass = "pf-theme-3-4";
  const moreClass = "pf-theme-3-5";
  const tagClass = "pf-theme-3-6";
  const arrowShellClass = "pf-theme-3-7";

  return (
    <motion.div
      initial={false}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      animate={{
        scale: isActive ? 1.05 : 0.9,
        // Scale distinguishes adjacent cards without fading their text below AA.
        opacity: 1,
        zIndex: isActive ? 10 : 1,
        y: 0,
      }}
      transition={{ duration: 0.3 }}
      data-mascot-anchor={isActive ? 'project-card' : undefined}
      className="embla__slide group relative shrink-0 cursor-pointer"
      role="button" tabIndex={isActive ? 0 : -1}
      aria-hidden={!isActive} aria-haspopup="dialog"
      onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onClick(); } }}
      onClick={onClick}
    >
      <div className={`relative overflow-hidden rounded-xl border p-6 backdrop-blur-xl transition-all hover:shadow-[0_0_30px_rgba(0,112,243,0.15)] ${cardShellClass}`}>
        

        <div className={`absolute inset-0 bg-gradient-to-br opacity-0 transition-opacity group-hover:opacity-100 ${"pf-theme-3-8"}`} />

        <div className="relative z-10">
          <div className="mb-4 flex items-start justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0070f3]/10 ring-1 ring-[#0070f3]/20">
              <Icon className="h-5 w-5 text-[#0070f3]" />
            </div>
            <motion.div
              whileHover={{ scale: 1.1, rotate: 45 }}
              className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors ${arrowShellClass}`}
            >
              <ArrowUpRight className={`h-4 w-4 ${"pf-theme-3-9"}`} />
            </motion.div>
          </div>

          <h3 className={`mb-2 text-lg ${titleClass}`}>{project.title}</h3>
          {project.links?.audit && <p className={`mb-3 text-xs leading-relaxed ${bodyClass}`}>{project.metrics}</p>}
          <p className={`mb-4 line-clamp-2 text-sm leading-relaxed ${bodyClass}`}>
            {project.description}
          </p>

          <div className="mb-4 space-y-1.5">
            {project.features.slice(0, 2).map((feature, index) => (
              <div key={index} className={`flex items-center gap-2 ${featureClass}`}>
                <div className="h-1 w-1 rounded-full bg-[#0070f3]" />
                <span className="text-xs">{feature}</span>
              </div>
            ))}
            {project.features.length > 2 && (
              <span className={`text-xs ${moreClass}`}>+{project.features.length - 2} {moreFeaturesLabel}</span>
            )}
          </div>

          {project.tags && project.tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {project.tags.slice(0, 4).map((tag) => {
                const TagIcon = getTagIcon(tag);

                return (
                  <span
                    key={tag}
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs ${tagClass}`}
                  >
                    <TagIcon aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-[#66b3ff]" />
                    {tag}
                  </span>
                );
              })}
            </div>
          )}
        </div>

        <div className="absolute -bottom-20 -right-20 h-40 w-40 rounded-full bg-[#0070f3]/20 blur-[80px] opacity-0 transition-opacity group-hover:opacity-100" />
      </div>
    </motion.div>
  );
}

export function ProjectsSection({ active = true, requestedProject }: { active?: boolean; requestedProject?: { target: string } } = {}) {
  const viewport = useViewportVisibility<HTMLDivElement>();
  const { locale, copy } = useSiteLocale();
  const { isLightTheme } = portfolioTheme;
  const projectsData = useMemo(() => getProjectsData(locale), [locale]);
  const visible = usePageVisibility();
  const reducedMotion = useReducedMotion();
  const handledRequest = useRef<typeof requestedProject>(undefined);
  const { projectId, setProjectId } = useProjectQueryParam();
  const selectedProject = projectsData.find((project) => project.id === projectId);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(projectsData.length > 1);
  const [isAutoscrollEnabled, setIsAutoscrollEnabled] = useState(true);
  const [autoscrollRestored, setAutoscrollRestored] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focusWithin, setFocusWithin] = useState(false);
  const [carouselReady, setCarouselReady] = useState(false);
  useEffect(() => {
    // Embla measures every slide at startup. Wait until the gallery is needed,
    // then keep the instance alive so leaving the section preserves selection.
    if (active || viewport.visible || requestedProject || projectId) setCarouselReady(true);
  }, [active, viewport.visible, requestedProject, projectId]);
  useEffect(() => {
    const gallery = viewport.ref.current;
    const focused = document.activeElement;
    if (gallery?.contains(focused) && focused?.matches('.embla__slide[aria-hidden="true"]')) {
      gallery.querySelector<HTMLElement>('.embla__slide[tabindex="0"]')?.focus({ preventScroll: true });
    }
  }, [selectedIndex, viewport.ref]);
  useEffect(() => {
    try { setIsAutoscrollEnabled(localStorage.getItem(PROJECT_AUTOSCROLL_STORAGE_KEY) !== 'false'); } catch {}
    setAutoscrollRestored(true);
  }, []);
  const autoplayTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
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
      autoplayTimerRef.current = null;
    }

    if (!isAutoscrollEnabled || !active || !visible || !viewport.visible || reducedMotion || hovered || focusWithin || selectedProject) {
      return;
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
  }, [emblaApi, isAutoscrollEnabled, active, visible, viewport.visible, reducedMotion, hovered, focusWithin, selectedProject]);

  useEffect(() => {
    if (!autoscrollRestored) return;
    try { localStorage.setItem(PROJECT_AUTOSCROLL_STORAGE_KEY, String(isAutoscrollEnabled)); } catch {}
  }, [isAutoscrollEnabled, autoscrollRestored]);

  const scrollPrev = useCallback(() => {
    if (!emblaApi) {
      return;
    }

    if (emblaApi.canScrollPrev()) recordExploration('projects.navigate');
    emblaApi.scrollPrev();
    resetAutoplay();
  }, [emblaApi, resetAutoplay]);

  const scrollNext = useCallback(() => {
    if (!emblaApi) {
      return;
    }

    if (emblaApi.canScrollNext()) recordExploration('projects.navigate');
    emblaApi.scrollNext();
    resetAutoplay();
  }, [emblaApi, resetAutoplay]);

  const scrollTo = useCallback((index: number) => {
    if (!emblaApi) {
      return;
    }

    if (index !== emblaApi.selectedScrollSnap()) recordExploration('projects.navigate');
    emblaApi.scrollTo(index);
    resetAutoplay();
  }, [emblaApi, resetAutoplay]);

  useEffect(() => {
    const openProjectFromAssistant = (event: Event) => {
      const target = (event as CustomEvent<{ target?: string }>).detail?.target;
      if (!target) {
        return;
      }

      const normalizedTarget = normalizeProjectTarget(target);
      const aliasedProjectId = PROJECT_TARGET_ALIASES[normalizedTarget];
      const projectIndex = projectsData.findIndex((project) => {
        return [project.id, project.title].some((value) => normalizeProjectTarget(value) === normalizedTarget) || project.id === aliasedProjectId;
      });

      if (projectIndex === -1) {
        return;
      }

      const project = projectsData[projectIndex];
      setSelectedIndex(projectIndex);
      setProjectId(project.id);
      emblaApi?.scrollTo(projectIndex);
      resetAutoplay();
    };

    window.addEventListener('lcc:open-project', openProjectFromAssistant);
    if (emblaApi && requestedProject && handledRequest.current !== requestedProject) {
      handledRequest.current = requestedProject;
      openProjectFromAssistant(new CustomEvent('lcc:open-project', { detail: requestedProject }));
    }
    return () => window.removeEventListener('lcc:open-project', openProjectFromAssistant);
  }, [emblaApi, projectsData, resetAutoplay, setProjectId, requestedProject]);

  useEffect(() => {
    if (!emblaApi) {
      return;
    }

    onSelect();
    let startSnap = 0;
    const pointerDown = () => { startSnap = emblaApi.selectedScrollSnap(); };
    const pointerUp = () => { if (startSnap !== emblaApi.selectedScrollSnap()) recordExploration('projects.navigate'); };
    emblaApi.on('pointerDown', pointerDown); emblaApi.on('pointerUp', pointerUp);
    emblaApi.on('select', onSelect);
    emblaApi.on('reInit', onSelect);

    return () => {
      emblaApi.off('pointerDown', pointerDown); emblaApi.off('pointerUp', pointerUp);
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

  const activeProject = projectsData[selectedIndex];
  const previewCards = [0, 1, 2].slice(0, projectsData.length).flatMap(offset => {
    const project = projectsData[(selectedIndex + offset) % projectsData.length];
    const image = project.media?.find(media => media.type === 'image' && media.src);
    return image?.src ? [{ id: project.id, image: image.src, title: project.title }] : [];
  });

  const controlButtonClass = "pf-theme-3-10";
  const dotInactiveClass = "pf-theme-3-11";

  return (
    <>
      <div ref={viewport.ref} className="project-gallery relative" role="region" aria-label={copy.projects.galleryLabel}
        onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
        onFocusCapture={() => setFocusWithin(true)}
        onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocusWithin(false); }}
        onKeyDown={event => {
          if ((event.target as HTMLElement).closest('input,textarea,select,[contenteditable=true]')) return;
          if (event.key === 'ArrowLeft') { event.preventDefault(); scrollPrev(); }
          if (event.key === 'ArrowRight') { event.preventDefault(); scrollNext(); }
        }}>
        <div className="project-gallery-layout">
          <div className="project-gallery-carousel">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap">
                {projectsData.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => scrollTo(idx)}
                    className="project-gallery-dot"
                    aria-label={`${copy.projects.showProject}: ${projectsData[idx].title}`}
                    aria-current={idx === selectedIndex ? 'true' : undefined}
                  ><span aria-hidden="true" className={`h-2 rounded-full transition-all ${idx === selectedIndex ? 'w-8 bg-[#0070f3]' : `w-2 ${dotInactiveClass}`}`} /></button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => { setIsAutoscrollEnabled(current => !current); recordExploration('projects.autoplay'); }}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs transition-all ${controlButtonClass}`}
                  aria-pressed={isAutoscrollEnabled}
                  aria-label={`${isAutoscrollEnabled ? copy.projects.autoscrollOn : copy.projects.autoscrollOff}: ${isAutoscrollEnabled ? copy.projects.pauseAutoscroll : copy.projects.resumeAutoscroll}`}
                >
                  {isAutoscrollEnabled ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {isAutoscrollEnabled ? copy.projects.autoscrollOn : copy.projects.autoscrollOff}
                </button>
                <button
                  type="button"
                  onClick={scrollPrev}
                  aria-label={copy.projects.previous}
                  disabled={!canScrollPrev}
                  className={`grid h-11 w-11 shrink-0 place-items-center rounded-lg border transition-all disabled:cursor-not-allowed disabled:opacity-30 ${controlButtonClass} disabled:hover:bg-inherit disabled:hover:text-inherit`}
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={scrollNext}
                  aria-label={copy.projects.next}
                  disabled={!canScrollNext}
                  className={`grid h-11 w-11 shrink-0 place-items-center rounded-lg border transition-all disabled:cursor-not-allowed disabled:opacity-30 ${controlButtonClass} disabled:hover:bg-inherit disabled:hover:text-inherit`}
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="project-gallery-viewport relative overflow-hidden" ref={carouselReady ? emblaRef : undefined}>
              <div className="project-gallery-track flex gap-3 py-6 sm:gap-4 md:gap-6">
                {projectsData.map((project, idx) => (
                  <ProjectCardEnhanced
                    key={project.id}
                    project={project}
                    onClick={() => setProjectId(project.id)}
                    isActive={idx === selectedIndex}
                    moreFeaturesLabel={copy.projects.moreFeatures}
                    isLightTheme={isLightTheme}
                  />
                ))}
              </div>
            </div>
          </div>
          {activeProject && (
            <div className="project-preview" data-active-project={activeProject.id}>
              <button type="button" className="project-preview-image-button"
                onClick={() => setProjectId(activeProject.id)}
                aria-label={`${copy.projects.showProject}: ${activeProject.title}`} aria-haspopup="dialog">
                <StackedCardsInteraction cards={previewCards} />
              </button>
              <div className="project-preview-copy">
                <AnimatePresence initial={false}>
                  <motion.div key={activeProject.id} className="project-preview-description"
                    initial={{ opacity: 0, transform: 'translateY(8px)' }}
                    animate={{ opacity: 1, transform: 'translateY(0px)' }}
                    exit={{ opacity: 0, transform: 'translateY(-8px)' }}
                    transition={{ duration: reducedMotion ? 0 : 0.24, ease: [0.23, 1, 0.32, 1] }}>
                    <h3 className="pf-theme-3-2">{activeProject.title}</h3>
                    <p className="pf-theme-3-3">{activeProject.description}</p>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {selectedProject && (
          <ShowcaseDetailModal
            item={selectedProject}
            icon={iconMap[selectedProject.icon]}
            onClose={() => setProjectId(null)}
            descriptionTitle={copy.projects.about}
            bulletsTitle={copy.projects.features}
            tagsTitle={copy.projects.techStack}
            primaryLinkLabel={copy.projects.liveDemo}
          />
        )}
      </AnimatePresence>
    </>
  );
}
