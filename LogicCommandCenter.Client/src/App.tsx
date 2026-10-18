import { motion } from 'motion/react';
import useEmblaCarousel from 'embla-carousel-react';
import { Github, Linkedin, Mail, Code2, Layers, Download, Calendar, Clock, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { lazy, Suspense, startTransition, useCallback, useEffect, useRef, useState } from 'react';
import { ParticleMesh } from './components/ui/ParticleMesh';
import { SectionToc, tocSections } from './components/ui/SectionToc';
import { MapCard } from './components/features/dashboard/MapCard';
import { AdminProvider } from './context/AdminContext';
import { PrecisionCarousel } from './components/features/projects/PrecisionCarousel';
import { LatestBlogActivity } from './components/features/blog/LatestBlogActivity';
import { useSiteLocale } from './i18n/locale-context';
import { portfolioTheme } from './lib/portfolio-theme';
import { useContactGlow, GlowingParticles, GlowWrapper } from './hooks/useContactGlow';
import { useEmblaSectionScroll } from './hooks/useEmblaSectionScroll';
import { useNavigationScroll } from './hooks/useNavigationScroll';
import { usePageVisibility } from './hooks/usePageVisibility';
import { SiDotnet, SiReact, SiTypescript, SiPostgresql, SiDocker, SiGooglecloud, SiCplusplus, SiPython, SiLinux } from 'react-icons/si';
import { VscAzure } from 'react-icons/vsc';
import type { AssistantUiAction } from './types/assistant';
import { useInterfaceCopy } from './i18n/interface-copy';
import { pendingPortfolioAction, useRenderState } from './lib/render-state';
import { usePortfolioSections } from './lib/portfolio-sections';
import { PortfolioIsland } from './lib/portfolio-island';
import profile144 from './assets/profile-144.webp';
import profile288 from './assets/profile-288.webp';
import profile432 from './assets/profile-432.webp';

const SystemStatus = lazy(() => import('./components/features/dashboard/SystemStatus').then(module => ({ default: module.SystemStatus })));
const QuickContactModal = lazy(() => import('./components/features/contact/QuickContactModal').then(module => ({ default: module.QuickContactModal })));

// Tech stack with real icons
const techStack = [
  { name: '.NET', icon: <SiDotnet className="w-4 h-4" />, color: '#512BD4' },
  { name: 'React', icon: <SiReact className="w-4 h-4" />, color: '#61DAFB' },
  { name: 'TypeScript', icon: <SiTypescript className="w-4 h-4" />, color: '#3178C6' },
  { name: 'PostgreSQL', icon: <SiPostgresql className="w-4 h-4" />, color: '#336791' },
  { name: 'Docker', icon: <SiDocker className="w-4 h-4" />, color: '#2496ED' },
  { name: 'Azure', icon: <VscAzure className="w-4 h-4" />, color: '#0078D4' },
  { name: 'Google Cloud', icon: <SiGooglecloud className="w-4 h-4" />, color: '#4285F4' },
  { name: 'C++', icon: <SiCplusplus className="w-4 h-4" />, color: '#00599C' },
  { name: 'Python', icon: <SiPython className="w-4 h-4" />, color: '#3776AB' },
  { name: 'Linux', icon: <SiLinux className="w-4 h-4" />, color: '#FCC624' },
];

// Keep the primary content centered on the viewport itself, not offset for floating UI.
const sectionContainerClass = 'mx-auto w-full max-w-[1240px] px-5 sm:px-8 lg:px-9 2xl:px-10';

export default function App() {
  const { AchievementVault, ProjectsSection, FeedbackSection, ExperienceEducation } = usePortfolioSections();
  const renderState = useRenderState();
  const { copy, getCvHref } = useSiteLocale();
  const { t } = useInterfaceCopy();
  const panelLoading = <div role="status" className="fixed right-6 top-24 z-50 rounded-xl border border-slate-400/30 bg-slate-900 px-5 py-4 text-white">{t('Loading…')}</div>;
  const [isQuickContactOpen, setIsQuickContactOpen] = useState(false);
  const [quickContactLoaded, setQuickContactLoaded] = useState(false);
  const [systemStatusLoaded, setSystemStatusLoaded] = useState(false);
  const [activeSection, setActiveSection] = useState<(typeof tocSections)[number]['id']>('about');
  const selectActiveSection = useCallback((id: (typeof tocSections)[number]['id']) => {
    const root = document.querySelector<HTMLElement>('.portfolio-page');
    if (root && root.dataset.activeSection !== id) {
      root.dataset.previousSection = root.dataset.activeSection;
      root.dataset.activeSection = id;
    }
    startTransition(() => setActiveSection(id));
  }, []);
  const [requestedProject, setRequestedProject] = useState<{ target: string }>();
  const { themeMode, isLightTheme } = portfolioTheme;
  const pageVisible = usePageVisibility();
  const systemStatusRef = useRef<{ toggleSidebar: () => void; openMetricDrawer: () => void }>(null);
  const openSystemStatus = useCallback(() => {
    setSystemStatusLoaded(true);
    systemStatusRef.current?.openMetricDrawer();
  }, []);
  const openQuickContact = useCallback(() => {
    setQuickContactLoaded(true);
    setIsQuickContactOpen(true);
  }, []);
  const sectionScrollerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [emblaRef, emblaApi] = useEmblaCarousel({
    axis: 'y',
    watchDrag: false,
    containScroll: 'keepSnaps',
    skipSnaps: false,
  });
  const { isAtTop: navigationAtTop } = useNavigationScroll({ emblaApi, scrollerRefs: sectionScrollerRefs });

  const { isGlowing, currentElementIndex, contactElementIds, particles, lightningBolts } = useContactGlow();
  const pageBorderClass = "pf-theme-0-1";
  const cardClass = "pf-theme-0-2";
  const subtleCardClass = "pf-theme-0-3";
  const headingTextClass = "pf-theme-0-4";
  const mutedTextClass = "pf-theme-0-5";
  const quietTextClass = "pf-theme-0-6";
  const chipClass = "pf-theme-0-7";
  const ghostButtonClass = "pf-theme-0-8";

  const scrollToSectionIndex = useCallback((sectionIndex: number) => {
    const section = tocSections[sectionIndex];
    if (!section) {
      return;
    }

    sectionScrollerRefs.current[sectionIndex]?.scrollTo({ top: 0, behavior: 'smooth' });
    selectActiveSection(section.id);
    emblaApi?.scrollTo(sectionIndex);
  }, [emblaApi]);

  useEmblaSectionScroll({
    emblaApi,
    scrollerRefs: sectionScrollerRefs,
  });

  useEffect(() => {
    if (!emblaApi) {
      return;
    }

    const updateActiveSection = () => {
      const currentSection = tocSections[emblaApi.selectedScrollSnap()];
      if (currentSection) {
        selectActiveSection(currentSection.id);
      }
    };

    updateActiveSection();
    const settle = () => document.querySelector<HTMLElement>('.portfolio-page')?.removeAttribute('data-previous-section');
    emblaApi.on('settle', settle);
    emblaApi.on('select', updateActiveSection);
    emblaApi.on('reInit', updateActiveSection);

    return () => {
      emblaApi.off('settle', settle);
      emblaApi.off('select', updateActiveSection);
      emblaApi.off('reInit', updateActiveSection);
    };
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    const target = window.location.hash.slice(1);
    const index = tocSections.findIndex(section => section.id === target);
    if (index >= 0) {
      // Native anchors can scroll the clipped viewport before hydration.
      // Hand the same destination to Embla without flashing back to About.
      const viewport = document.querySelector<HTMLElement>('.section-embla');
      if (viewport) viewport.scrollTop = 0;
      emblaApi.scrollTo(index, true);
      selectActiveSection(tocSections[index].id);
    }
  }, [emblaApi]);

  const scrollToSection = useCallback((sectionId: (typeof tocSections)[number]['id']) => {
    const sectionIndex = tocSections.findIndex((section) => section.id === sectionId);
    if (sectionIndex === -1) {
      return;
    }

    scrollToSectionIndex(sectionIndex);
  }, [scrollToSectionIndex]);

  useEffect(() => {
    const handleAssistantAction = (event: Event) => {
      const action = (event as CustomEvent<AssistantUiAction>).detail;
      if (!action) {
        return;
      }

      if (action.type === 'open_metric_drawer') {
        openSystemStatus();
        toast(copy.toasts.metricsOpened, {
          description: copy.toasts.metricsDescription,
        });
        return;
      }

      if (action.type === 'open_contact_modal') {
        openQuickContact();
        return;
      }

      if (action.type === 'scroll_to_feedback') {
        scrollToSection('contact');
        window.setTimeout(() => {
          document.getElementById('feedback')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 250);
        return;
      }

      if (action.type === 'scroll_to_section' && action.target) {
        const sectionId = action.target as (typeof tocSections)[number]['id'];
        if (tocSections.some((section) => section.id === sectionId)) {
          scrollToSection(sectionId);
        }
        return;
      }

      if (action.type === 'scroll_to_background') {
        scrollToSection('background');
        return;
      }

      if (action.type === 'scroll_to_vault') {
        scrollToSection('achievements');
        return;
      }

      if (action.type === 'scroll_to_project') {
        scrollToSection('projects');
        const target = action.target ?? action.parameter;
        if (target) setRequestedProject({ target });
      }
    };

    window.addEventListener('lcc:assistant-action', handleAssistantAction);
    return () => window.removeEventListener('lcc:assistant-action', handleAssistantAction);
  }, [copy.toasts, scrollToSection, openSystemStatus, openQuickContact]);

  useEffect(() => {
    const boot = (window as any).__portfolioBoot;
    if (boot) {
      boot.ready = true;
      document.documentElement.dataset.hydrated = 'true';
      if (boot.action === 'contact') openQuickContact();
      if (boot.action === 'status') openSystemStatus();
      boot.action = null;
      document.querySelectorAll('[data-portfolio-action]').forEach(element => element.removeAttribute('aria-busy'));
    }
    window.dispatchEvent(new Event('lcc:portfolio-ready'));
  }, []);

  return (
    <AdminProvider>
      <div
        className="portfolio-page h-screen overflow-hidden transition-colors duration-300"
        data-theme={themeMode} data-active-section={activeSection} data-page-visible={pageVisible}
        style={{
          height: '100svh',
          fontFamily: 'Inter, Geist, -apple-system, BlinkMacSystemFont, sans-serif',
          backgroundColor: 'var(--portfolio-page-bg)',
          color: 'var(--portfolio-ink)',
        }}
      >
            {/* Glowing particles for contact animation */}
            <GlowingParticles particles={particles} lightningBolts={lightningBolts} />
        {/* Quick Contact Modal */}
        {quickContactLoaded && <Suspense fallback={panelLoading}><QuickContactModal isOpen={isQuickContactOpen} onClose={() => setIsQuickContactOpen(false)} /></Suspense>}

        {/* System Status Sidebar */}
        {systemStatusLoaded && <Suspense fallback={panelLoading}><SystemStatus ref={systemStatusRef} showLauncher={false} initiallyOpen /></Suspense>}

        <SectionToc
          activeSection={activeSection}
          onSectionSelect={scrollToSection}
          isLightTheme={isLightTheme}
          labels={copy.nav}
          ariaLabel={copy.aria.sectionNavigation}
          liveStatusLabel={copy.systemStatus.liveStatus}
          onLiveStatusOpen={openSystemStatus}
          isAtTop={navigationAtTop}
        />

        <div ref={emblaRef} className="section-embla h-full overflow-hidden">
          <div className="section-embla__container flex h-full touch-pan-y flex-col">
            <div className="section-embla__slide min-h-0 flex-[0_0_100%]">
              <div
                ref={(node) => {
                  sectionScrollerRefs.current[0] = node;
                }}
                data-section-id="about"
                className="section-scroll-root h-full overflow-y-auto overflow-x-hidden"
              >
        {/* Hero Section - Compact Bento Grid */}
        <section id="about" className={`relative min-h-screen flex items-center justify-center overflow-hidden border-b py-16 sm:py-20 md:py-12 ${pageBorderClass}`}>
          <ParticleMesh active={activeSection === 'about'} />

          <div className={`relative z-10 ${sectionContainerClass}`}>
            {/* Main Bento Grid - More Compact */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 md:gap-4">

              {/* Main Hero Card with Profile - Spans 8 columns */}
              <div
                data-portfolio-enter
                className={`lg:col-span-8 rounded-2xl border p-6 md:p-8 backdrop-blur-xl relative overflow-hidden ${cardClass}`}
              >
                <div className="absolute -top-24 -right-24 w-64 h-64 bg-[#0070f3]/20 rounded-full blur-3xl" />

                <div className="relative flex flex-col md:flex-row gap-6">
                  {/* Profile Image - Inline */}
                  <div className="shrink-0">
                    <div className="relative w-28 h-28 md:w-36 md:h-36 rounded-2xl overflow-hidden bg-gradient-to-br from-[#0070f3] to-purple-500 border-2 border-white/10 shadow-xl">
                      <img
                        src={profile288}
                        srcSet={`${profile144} 144w, ${profile288} 288w, ${profile432} 432w`}
                        sizes="(min-width: 768px) 144px, 112px"
                        width={144}
                        height={144}
                        fetchPriority="high"
                        decoding="async"
                        alt="Oleksandr Vinichenko"
                        className="w-full h-full object-cover scale-100 relative z-10"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                      {/* Fallback with initials - always rendered behind image */}
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-3xl font-bold text-white/90">OV</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex-1">
                    {/* Greeting */}
                    <h1
                      className="text-3xl md:text-4xl lg:text-5xl font-bold mb-3 leading-tight"
                    >
                      <span className={"pf-theme-0-9"}>
                        {copy.hero.title}{' '}
                      </span>
                      <span className="hero-wave inline-block"
                        style={{ transformOrigin: '70% 70%' }}
                      >
                        👋
                      </span>
                    </h1>

                    <p
                      className={`text-base md:text-lg mb-4 leading-relaxed ${mutedTextClass}`}
                    >
                      {copy.hero.specializationPrefix}{' '}
                      <span className="text-[#0070f3] font-semibold">.NET</span> &{' '}
                      <span className="text-[#61DAFB] font-semibold">React</span>,
                      {' '}{copy.hero.specializationSuffix}
                    </p>
                  </div>
                </div>
              </div>

              {/* Available for Work - Expanded Card - 4 columns */}
              <div
                data-portfolio-enter
                className="lg:col-span-4 lg:row-span-2 rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-transparent p-5 backdrop-blur-xl relative overflow-hidden flex flex-col min-h-[300px]"
              >
                {/* Ambient glow */}
                <div className="absolute -bottom-12 -right-12 w-32 h-32 bg-emerald-500/15 rounded-full blur-3xl" />

                <div className="relative flex-1 flex flex-col">
                  <div className="flex justify-between items-start mb-6">
                    <div className="flex flex-col gap-1">
                      {/* Badge */}
                      <div className="flex items-center gap-1.5 mb-2">
                        <div
                          className="hero-availability-dot h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.6)]"
                        />
                        <span className="text-emerald-400 text-[10px] font-semibold uppercase tracking-widest">{copy.hero.available}</span>
                      </div>

                      {/* Headline */}
                      <p className={`text-base font-bold leading-tight ${headingTextClass}`}>{copy.hero.openTo}</p>
                      <p className={`text-[12px] mt-1 ${mutedTextClass}`}>{copy.hero.role}</p>
                      <p className={`text-[11px] ${quietTextClass}`}>{copy.hero.stack}</p>
                      
                      <div className={`flex items-center gap-1.5 text-[10px] mt-2 ${mutedTextClass}`}>
                        <Zap className="h-3 w-3 text-amber-400" />
                        <span>{copy.hero.responseTime}</span>
                      </div>
                    </div>

                    {/* Social links - Clustered on the right as per sketch */}
                    <div className="flex flex-col gap-2 pt-1">
                      {[
                        { icon: Github, href: 'https://github.com/vinipux28', label: copy.social.github },
                        { icon: Linkedin, href: 'https://www.linkedin.com/in/oleksandr-vinichenko-vinipux28/', label: copy.social.linkedin },
                        { icon: Mail, href: 'mailto:viniwell2807@gmail.com', label: copy.social.email },
                      ].map((social) => (
                        <motion.a
                          key={social.label}
                          data-portfolio-hover="social"
                          whileHover={{ scale: 1.1, x: -2 }}
                          href={social.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`flex h-8 w-8 items-center justify-center rounded-full border transition-all hover:border-emerald-400/50 hover:bg-emerald-400/10 hover:text-emerald-400 shadow-sm ${
                            "pf-theme-0-10"
                          }`}
                          title={social.label}
                        >
                          <social.icon className="h-3.5 w-3.5" />
                        </motion.a>
                      ))}
                    </div>
                  </div>

                  <PortfolioIsland name="activity" Component={LatestBlogActivity} props={{ isLightTheme }} />

                  {/* Vertically Stacked Action Buttons */}
                  <div className="flex flex-col gap-2 mt-auto">
                    <motion.a
                      data-portfolio-hover="action"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      href={getCvHref()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 rounded-full bg-emerald-500/10 border border-emerald-400/20 px-4 py-2 text-[12px] font-semibold text-emerald-400 transition-all hover:bg-emerald-500/20 hover:border-emerald-400/40"
                    >
                      <Download className="h-3.5 w-3.5" />
                      {copy.hero.downloadCv}
                    </motion.a>
                    
                    <motion.button
                      data-portfolio-hover="action"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      data-portfolio-action="contact"
                      aria-busy={pendingPortfolioAction() === 'contact' || undefined}
                      onClick={openQuickContact}
                      className={`flex items-center justify-center gap-2 rounded-full border px-4 py-2 text-[12px] font-semibold transition-all ${ghostButtonClass}`}
                    >
                      <Mail className="h-3.5 w-3.5" />
                      {copy.hero.quickContact}
                    </motion.button>

                    <motion.a
                      data-portfolio-hover="action"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      href="https://cal.com/oleksandr-vinichenko/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`flex items-center justify-center gap-2 rounded-full border px-4 py-2 text-[12px] font-semibold transition-all ${ghostButtonClass}`}
                    >
                      <Calendar className="h-3.5 w-3.5" />
                      {copy.hero.scheduleMeeting}
                    </motion.a>
                  </div>
                </div>
              </div>

              {/* Interactive Map Card - 4 columns */}
              <div
                data-portfolio-enter
                className={`lg:col-span-4 min-h-[220px] rounded-2xl border backdrop-blur-xl overflow-hidden ${subtleCardClass}`}
              >
                <PortfolioIsland name="map" Component={MapCard} props={{ active: activeSection === 'about' }} />
              </div>

              {/* Tech Stack + Highlights Combined - 4 columns */}
              <div
                data-portfolio-enter
                className={`lg:col-span-4 min-h-[220px] rounded-2xl border p-4 backdrop-blur-xl ${subtleCardClass}`}
              >
                {/* Tech Stack */}
                <div className="flex items-center gap-1.5 mb-2.5">
                  <Code2 className="h-3.5 w-3.5 text-[#0070f3]" />
                  <span className={`text-[10px] uppercase tracking-wider ${mutedTextClass}`}>{copy.hero.techStack}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {techStack.map((tech, index) => (
                    <motion.div
                      key={tech.name}
                      data-portfolio-hover="tech"
                      initial={false}
                      whileHover={{ y: -4, scale: 1.05 }}
                      transition={{
                        delay: index === 0 ? 0.3 : 0.3 + index * 0.03,
                        duration: 0.2,
                        type: "spring",
                        stiffness: 300
                      }}
                      className={`group flex items-center gap-2 rounded-lg border px-3 py-2 text-sm cursor-pointer ${chipClass}`}
                    >
                      <span
                        className="grayscale group-hover:grayscale-0 transition-all duration-200"
                        style={{ color: tech.color }}
                      >
                        {tech.icon}
                      </span>
                      <span className={`font-medium ${headingTextClass}`}>{tech.name}</span>
                    </motion.div>
                  ))}
                </div>

                {false && (
                <div className="flex gap-2 pt-2.5 border-t border-white/5">
                  <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20">
                    <span className="text-base">🏅</span>
                    <div>
                      <p className="text-[9px] text-amber-400/80 uppercase tracking-wider">Physics Olympiad</p>
                      <p className="text-[11px] text-white font-medium">Medalist</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-purple-500/10 border border-purple-500/20">
                    <span className="text-base">🚀</span>
                    <div>
                      <p className="text-[9px] text-purple-400/80 uppercase tracking-wider">Currently</p>
                      <p className="text-[11px] text-white font-medium">Co-founder @ Synthi</p>
                    </div>
                  </div>
                </div>
                )}
              </div>

            </div>
          </div>
        </section>
              </div>
            </div>

            <div className="section-embla__slide min-h-0 flex-[0_0_100%]">
              <div
                ref={(node) => {
                  sectionScrollerRefs.current[1] = node;
                }}
                data-section-id="background"
                data-palette={renderState ? 'dark' : undefined}
                className="section-scroll-root h-full overflow-y-auto overflow-x-hidden"
              >

        {/* Background Section */}
        <section
          id="background"
          className={`relative min-h-full flex items-start justify-center border-b py-20 sm:py-24 ${pageBorderClass}`}
        >
          <div className={sectionContainerClass}>
            <Suspense fallback={null}><ExperienceEducation /></Suspense>
          </div>
        </section>
              </div>
            </div>

            <div className="section-embla__slide min-h-0 flex-[0_0_100%]">
              <div
                ref={(node) => {
                  sectionScrollerRefs.current[2] = node;
                }}
                data-section-id="projects"
                data-palette={renderState ? 'dark' : undefined}
                className="section-scroll-root h-full overflow-y-auto overflow-x-hidden"
              >

        {/* Projects Section */}
        <section id="projects" className={`relative min-h-screen flex items-center justify-center border-b overflow-hidden py-12 sm:py-16 md:py-10 ${pageBorderClass}`}>
          <div className={sectionContainerClass}>
            <motion.div
              initial={false}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="mb-4"
            >
              <div className="flex items-center gap-4 mb-2">
                <h2 className={`${headingTextClass} text-3xl md:text-4xl font-bold`}>
                  {copy.hero.featuredWork}
                </h2>
                <div className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 backdrop-blur-sm ${chipClass}`}>
                  <Layers className="h-4 w-4 text-[#0070f3]" />
                  <span className="text-xs font-medium">{copy.hero.recentProjects}</span>
                </div>
              </div>
              <p className={`${mutedTextClass} max-w-2xl text-base`}>
                {copy.hero.projectsSubtitle}
              </p>
            </motion.div>

            <Suspense fallback={null}><ProjectsSection active={activeSection === 'projects'} requestedProject={requestedProject} /></Suspense>
          </div>
        </section>
              </div>
            </div>

            <div className="section-embla__slide min-h-0 flex-[0_0_100%]">
              <div
                ref={(node) => {
                  sectionScrollerRefs.current[3] = node;
                }}
                data-section-id="achievements"
                data-palette={renderState ? 'dark' : undefined}
                className="section-scroll-root h-full overflow-y-auto overflow-x-hidden"
              >

        {/* Achievement Vault Section */}
        <section id="achievements" className={`relative min-h-screen flex items-center border-b py-16 sm:py-20 md:py-12 ${pageBorderClass}`}>
          <div className={sectionContainerClass}>
            <Suspense fallback={null}><AchievementVault /></Suspense>
          </div>
        </section>
              </div>
            </div>

            <div className="section-embla__slide min-h-0 flex-[0_0_100%]">
              <div
                ref={(node) => {
                  sectionScrollerRefs.current[4] = node;
                }}
                data-section-id="contact"
                data-palette={renderState ? 'dark' : undefined}
                className="section-scroll-root h-full overflow-y-auto overflow-x-hidden"
              >

        {/* Footer */}
        <footer id="contact" className={`border-t min-h-screen flex flex-col justify-between py-16 sm:py-20 md:py-12 ${pageBorderClass}`}>
          <div className={`${sectionContainerClass} flex-1 flex flex-col justify-between`}>

            {/* Feedback Section */}
            <div id="feedback" className="w-full mb-12 scroll-mt-8">
              <Suspense fallback={null}><FeedbackSection /></Suspense>
            </div>

            {/* Contact Grid */}
            <div className={`grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-10 items-start pt-10 border-t ${pageBorderClass}`}>
              {/* Left - Branding & Status */}
              <div className="space-y-5">
                <div className="flex items-center gap-3">
                  <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-[#0070f3] to-[#00c3ff] flex items-center justify-center shadow-lg">
                    <span className="text-white font-bold text-lg">O</span>
                  </div>
                  <div>
                    <span className={`${headingTextClass} font-semibold text-base`}>Oleksandr Vinichenko</span>
                    <p className={`text-xs ${quietTextClass}`}><PortfolioIsland name="precision" Component={PrecisionCarousel} props={{ active: activeSection === 'contact' }} /></p>
                  </div>
                </div>

                {/* Availability Badge */}
                <div className="inline-flex items-center gap-2.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-2">
                  <div
                    className="portfolio-contact-dot h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.6)]"
                  />
                  <span className="text-emerald-400 text-xs font-medium">{copy.footer.availability}</span>
                </div>

                {/* Response Time */}
                <div className={`flex items-center gap-2 text-xs ${quietTextClass}`}>
                  <Clock className="h-3 w-3" />
                  <span>{copy.footer.responseTime}</span>
                </div>
              </div>

              {/* Center - Quick Actions */}
              <div className="flex flex-col gap-3">
                <div>
                  <h3 className={`text-sm font-semibold ${headingTextClass}`}>{copy.footer.getInTouch}</h3>
                  <p className={`text-xs ${quietTextClass}`}>
                    {copy.footer.getInTouchSubtitle}
                  </p>
                </div>

                <GlowWrapper
                  id="contact-quick"
                  isGlowing={isGlowing}
                  currentElementIndex={currentElementIndex}
                  contactElementIds={contactElementIds}
                >
                  <motion.button
                    data-portfolio-hover="action"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    data-portfolio-action="contact"
                      aria-busy={pendingPortfolioAction() === 'contact' || undefined}
                      onClick={openQuickContact}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0070f3] px-5 py-3 text-sm font-semibold text-white transition-all hover:bg-[#0060d3] hover:shadow-[0_0_30px_rgba(0,112,243,0.4)] shadow-lg"
                  >
                    <Mail className="h-4 w-4" />
                    {copy.footer.quickContact}
                  </motion.button>
                </GlowWrapper>

                <div className="grid grid-cols-2 gap-3">
                  <GlowWrapper
                    id="contact-schedule"
                    isGlowing={isGlowing}
                    currentElementIndex={currentElementIndex}
                    contactElementIds={contactElementIds}
                    className="flex-1"
                  >
                    <motion.a
                      data-portfolio-hover="action"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      href="https://cal.com/oleksandr-vinichenko"
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`w-full inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium backdrop-blur-sm transition-all hover:border-purple-400/50 hover:bg-purple-400/10 ${ghostButtonClass}`}
                    >
                      <Calendar className="h-3.5 w-3.5" />
                      {copy.footer.scheduleMeeting}
                    </motion.a>
                  </GlowWrapper>

                  <GlowWrapper
                    id="contact-cv"
                    isGlowing={isGlowing}
                    currentElementIndex={currentElementIndex}
                    contactElementIds={contactElementIds}
                    className="flex-1"
                  >
                    <motion.a
                      data-portfolio-hover="action"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      href={getCvHref()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`w-full inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium backdrop-blur-sm transition-all ${ghostButtonClass}`}
                    >
                      <Download className="h-3.5 w-3.5" />
                      {copy.footer.downloadCv}
                    </motion.a>
                  </GlowWrapper>
                </div>
              </div>

              {/* Right - Social Links */}
              <div className="flex flex-col items-start md:items-end gap-5">
                <div>
                  <h3 className={`text-sm font-semibold ${headingTextClass}`}>{copy.footer.connect}</h3>
                  <p className={`text-xs md:text-right ${quietTextClass}`}>
                    {copy.footer.connectSubtitle}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {[
                    { Icon: Github, href: 'https://github.com/vinipux28', label: copy.social.github, id: 'contact-github' },
                    { Icon: Linkedin, href: 'https://www.linkedin.com/in/oleksandr-vinichenko-vinipux28/', label: copy.social.linkedin, id: 'contact-linkedin' },
                    { Icon: Mail, href: 'mailto:viniwell2807@gmail.com', label: copy.social.email, id: 'contact-email' },
                  ].map(({ Icon, href, label, id }) => (
                    <GlowWrapper
                      key={id}
                      id={id}
                      isGlowing={isGlowing}
                      currentElementIndex={currentElementIndex}
                      contactElementIds={contactElementIds}
                    >
                      <motion.a
                        data-portfolio-hover="social"
                        whileHover={{ scale: 1.1, y: -2 }}
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-all hover:border-[#0070f3]/50 hover:bg-[#0070f3]/10 hover:text-[#0070f3] ${
                          "pf-theme-0-11"
                        }`}
                        title={label}
                      >
                        <Icon className="h-4 w-4" />
                      </motion.a>
                    </GlowWrapper>
                  ))}
                </div>

                <div className="text-left md:text-right space-y-1">
                  <p className={`text-xs ${quietTextClass}`}>{copy.footer.basedIn}</p>
                  <p className={`text-xs ${quietTextClass}`}>{copy.footer.timezone}</p>
                </div>
              </div>
            </div>

            {/* Bottom Copyright */}
            <div className={`mt-10 pt-5 border-t ${pageBorderClass}`}>
              <p className={`text-center text-xs ${quietTextClass}`}>
                © {renderState?.year ?? new Date().getFullYear()} Oleksandr Vinichenko. {copy.footer.rights}
              </p>
            </div>
          </div>
        </footer>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminProvider>
  );
}
