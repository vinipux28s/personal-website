import { motion } from 'motion/react';
import { Gitlab, Linkedin, Mail, Code2, Layers, Download, Calendar, Clock, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ParticleMesh } from './components/ui/ParticleMesh';
import { observePortfolioNavigation, type PortfolioSectionId } from './lib/portfolio-navigation';
import { ScrollProgress } from './components/ui/ScrollProgress';
import { SectionToc, tocSections } from './components/ui/SectionToc';
import { MapCard } from './components/features/dashboard/MapCard';
import { AdminProvider } from './context/AdminContext';
import { PrecisionCarousel } from './components/features/projects/PrecisionCarousel';
import { LatestBlogActivity } from './components/features/blog/LatestBlogActivity';
import { useSiteLocale } from './i18n/locale-context';
import { portfolioTheme } from './lib/portfolio-theme';
import { useContactGlow, GlowingParticles, GlowWrapper } from './hooks/useContactGlow';
import { usePageVisibility } from './hooks/usePageVisibility';
import { SiDotnet, SiReact, SiTypescript, SiPostgresql, SiDocker, SiGooglecloud, SiCplusplus, SiPython, SiLinux } from 'react-icons/si';
import { VscAzure } from 'react-icons/vsc';
import type { AssistantUiAction } from './types/assistant';
import { useInterfaceCopy } from './i18n/interface-copy';
import { pendingPortfolioAction, useRenderState } from './lib/render-state';
import { usePortfolioSections } from './lib/portfolio-sections';
import { PortfolioIsland } from './lib/portfolio-island';
import { ProfileAvatar } from './components/ui/ProfileAvatar';
import { TechStackDock, type TechStackDockItem } from './components/ui/TechStackDock';
import { portfolioPolishCopy } from './i18n/portfolio-polish-copy';
import profile144 from './assets/profile-144.webp';
import profile288 from './assets/profile-288.webp';
import profile432 from './assets/profile-432.webp';

const loadSystemStatus = () => import('./components/features/dashboard/SystemStatus');
const loadQuickContact = () => import('./components/features/contact/QuickContactModal');
const SystemStatus = lazy(() => loadSystemStatus().then(module => ({ default: module.SystemStatus })));
const QuickContactModal = lazy(() => loadQuickContact().then(module => ({ default: module.QuickContactModal })));

// Tech stack with signature app-icon squircle tiles (21st.dev/@carolinaraulino/components/techstack style)
const techStack: TechStackDockItem[] = [
  { name: '.NET', icon: <SiDotnet className="w-6 h-6" />, tileBg: 'linear-gradient(155deg, #6b3ff2 0%, #512bd4 100%)', tileFg: '#ffffff', tileBorder: 'rgb(196 181 253 / 0.34)', tilt: -6, offsetY: 2 },
  { name: 'React', icon: <SiReact className="w-6 h-6" />, tileBg: 'linear-gradient(155deg, #1b2432 0%, #0d131d 100%)', tileFg: '#61dafb', tileBorder: 'rgb(97 218 251 / 0.24)', tilt: 5, offsetY: -2 },
  { name: 'TypeScript', icon: <SiTypescript className="w-6 h-6" />, tileBg: 'linear-gradient(155deg, #3b88dc 0%, #2764a8 100%)', tileFg: '#ffffff', tileBorder: 'rgb(147 197 253 / 0.36)', tilt: -4, offsetY: 1 },
  { name: 'PostgreSQL', icon: <SiPostgresql className="w-6 h-6" />, tileBg: 'linear-gradient(155deg, #ffffff 0%, #edf2f8 100%)', tileFg: '#336791', tileBorder: 'rgb(15 23 42 / 0.12)', tilt: 6, offsetY: -1 },
  { name: 'Docker', icon: <SiDocker className="w-6 h-6" />, tileBg: 'linear-gradient(155deg, #102a49 0%, #08192e 100%)', tileFg: '#2496ed', tileBorder: 'rgb(56 189 248 / 0.28)', tilt: -5, offsetY: 2 },
  { name: 'Azure', icon: <VscAzure className="w-6 h-6" />, tileBg: 'linear-gradient(155deg, #ffffff 0%, #eef5fc 100%)', tileFg: '#0078d4', tileBorder: 'rgb(15 23 42 / 0.12)', tilt: 5, offsetY: 1 },
  { name: 'Google Cloud', icon: <SiGooglecloud className="w-6 h-6" />, tileBg: 'linear-gradient(155deg, #1c2433 0%, #101520 100%)', tileFg: '#60a5fa', tileBorder: 'rgb(147 197 253 / 0.26)', tilt: -5, offsetY: -2 },
  { name: 'C++', icon: <SiCplusplus className="w-6 h-6" />, tileBg: 'linear-gradient(155deg, #0b6bc2 0%, #004482 100%)', tileFg: '#ffffff', tileBorder: 'rgb(147 197 253 / 0.34)', tilt: 4, offsetY: 2 },
  { name: 'Python', icon: <SiPython className="w-6 h-6" />, tileBg: 'linear-gradient(155deg, #1e3b5c 0%, #12253d 100%)', tileFg: '#ffd43b', tileBorder: 'rgb(250 204 21 / 0.28)', tilt: -6, offsetY: -1 },
  { name: 'Linux', icon: <SiLinux className="w-6 h-6" />, tileBg: 'linear-gradient(155deg, #ffffff 0%, #f3f4f6 100%)', tileFg: '#18181b', tileBorder: 'rgb(15 23 42 / 0.12)', tilt: 5, offsetY: 1 },
];

// Keep the primary content centered on the viewport itself, not offset for floating UI.
const sectionContainerClass = 'mx-auto min-w-0 w-full max-w-[1240px] px-5 sm:px-8 lg:px-9 2xl:px-10';

function PortfolioSectionNav({
  onSectionSelect,
  isLightTheme,
  labels,
  ariaLabel,
  liveStatusLabel,
  onLiveStatusOpen,
  onLiveStatusPrefetch,
}: {
  onSectionSelect: (sectionId: (typeof tocSections)[number]['id']) => void;
  isLightTheme: boolean;
  labels: Parameters<typeof SectionToc>[0]['labels'];
  ariaLabel: string;
  liveStatusLabel: string;
  onLiveStatusOpen: () => void;
  onLiveStatusPrefetch?: () => void;
}) {
  const [activeSection, setActiveSection] = useState<(typeof tocSections)[number]['id']>('about');
  const [isAtTop, setIsAtTop] = useState(true);

  useEffect(() => {
    const onSection = (event: Event) => {
      const next = (event as CustomEvent<(typeof tocSections)[number]['id']>).detail;
      if (next) setActiveSection(next);
    };
    const onTop = (event: Event) => setIsAtTop(Boolean((event as CustomEvent<boolean>).detail));
    window.addEventListener('lcc:section-change', onSection);
    window.addEventListener('lcc:top-change', onTop);
    return () => {
      window.removeEventListener('lcc:section-change', onSection);
      window.removeEventListener('lcc:top-change', onTop);
    };
  }, []);

  return (
    <SectionToc
      activeSection={activeSection}
      onSectionSelect={onSectionSelect}
      isLightTheme={isLightTheme}
      labels={labels}
      ariaLabel={ariaLabel}
      liveStatusLabel={liveStatusLabel}
      onLiveStatusOpen={onLiveStatusOpen}
      onLiveStatusPrefetch={onLiveStatusPrefetch}
      isAtTop={isAtTop}
    />
  );
}

export default function App() {
  const { AchievementVault, ProjectsSection, FeedbackSection, ExperienceEducation } = usePortfolioSections();
  const renderState = useRenderState();
  const { copy, getCvHref, locale } = useSiteLocale();
  const { t } = useInterfaceCopy();
  const [isQuickContactOpen, setIsQuickContactOpen] = useState(false);
  const [quickContactLoaded, setQuickContactLoaded] = useState(false);
  const [systemStatusLoaded, setSystemStatusLoaded] = useState(false);
  const activeSectionRef = useRef<(typeof tocSections)[number]['id']>('about');
  const visibleSectionsRef = useRef<Set<PortfolioSectionId>>(new Set(['about']));
  const [requestedProject, setRequestedProject] = useState<{ target: string }>();
  const { themeMode, isLightTheme } = portfolioTheme;
  const pageVisible = usePageVisibility();
  const systemStatusRef = useRef<{ toggleSidebar: () => void; openMetricDrawer: () => void }>(null);
  const prefetchSystemStatus = useCallback(() => { void loadSystemStatus(); }, []);
  const prefetchQuickContact = useCallback(() => { void loadQuickContact(); }, []);
  const openSystemStatus = useCallback(() => {
    setSystemStatusLoaded(true);
    systemStatusRef.current?.openMetricDrawer();
  }, []);
  const openQuickContact = useCallback(() => {
    setQuickContactLoaded(true);
    setIsQuickContactOpen(true);
  }, []);
  const navigation = useRef<ReturnType<typeof observePortfolioNavigation>>(null);
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('.portfolio-page')!;
    const controller = observePortfolioNavigation(root, {
      onSectionChange: id => { activeSectionRef.current = id; },
      onVisibilityChange: visible => { visibleSectionsRef.current = visible; },
      onTopChange: () => {},
    });
    navigation.current = controller;
    const query = new URLSearchParams(location.search);
    if (!location.hash && (query.has('issue') || query.has('q') || query.has('project'))) {
      controller.navigate(query.has('issue') || query.has('q') ? 'contact' : 'projects', { instant: true, history: false });
    }
    return () => { controller.destroy(); navigation.current = null; };
  }, []);

  const { isGlowing, currentElementIndex, contactElementIds, particles, lightningBolts } = useContactGlow();
  const pageBorderClass = "pf-theme-0-1";
  const cardClass = "pf-theme-0-2";
  const subtleCardClass = "pf-theme-0-3";
  const headingTextClass = "pf-theme-0-4";
  const mutedTextClass = "pf-theme-0-5";
  const quietTextClass = "pf-theme-0-6";
  const chipClass = "pf-theme-0-7";
  const ghostButtonClass = "pf-theme-0-8";

  useEffect(() => {
    const go = (event: Event) => {
      const action = (event as CustomEvent<string>).detail;
      if (!action.startsWith('section:')) navigation.current?.navigate(action === 'controls' || action === 'panel:status' ? 'about' : 'contact');
      if (action.startsWith('section:')) navigation.current?.navigate(action.slice(8) as PortfolioSectionId);
      else if (action === 'panel:status') openSystemStatus();
      else if (action === 'panel:contact') openQuickContact();
      else if (action === 'panel:assistant') window.dispatchEvent(new Event('lcc:assistant-open'));
      else if (action === 'controls') document.querySelector<HTMLButtonElement>('[data-theme-toggle]')?.focus();
    };
    window.addEventListener('lcc:exploration-destination', go);
    const url = new URL(location.href);
    const target = url.searchParams.get('explore');
    if (target && ['contact', 'assistant', 'status', 'controls'].includes(target)) {
      url.searchParams.delete('explore'); history.replaceState(history.state, '', url);
      go(new CustomEvent('lcc:exploration-destination', { detail: target === 'controls' ? 'controls' : `panel:${target}` }));
    }
    return () => window.removeEventListener('lcc:exploration-destination', go);
  }, [openSystemStatus, openQuickContact]);

  const scrollToSection = useCallback((id: PortfolioSectionId) => navigation.current?.navigate(id), []);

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
        className="portfolio-page transition-colors duration-300"
        data-theme={themeMode} data-active-section={activeSectionRef.current} data-page-visible={pageVisible}
        style={{
          fontFamily: 'Inter, Geist, -apple-system, BlinkMacSystemFont, sans-serif',
          backgroundColor: 'var(--portfolio-page-bg)',
          color: 'var(--portfolio-ink)',
        }}
      >
        <ScrollProgress />
        <a href="#about-heading" className="portfolio-skip-link">{t('Skip to content')}</a>
            {/* Glowing particles for contact animation */}
            <GlowingParticles particles={particles} lightningBolts={lightningBolts} />
        {/* Quick Contact Modal */}
        {quickContactLoaded && <Suspense fallback={null}><QuickContactModal isOpen={isQuickContactOpen} onClose={() => setIsQuickContactOpen(false)} /></Suspense>}

        {/* System Status Sidebar */}
        {systemStatusLoaded && <Suspense fallback={null}><SystemStatus ref={systemStatusRef} showLauncher={false} initiallyOpen /></Suspense>}

        <PortfolioSectionNav
          onSectionSelect={scrollToSection}
          isLightTheme={isLightTheme}
          labels={copy.nav}
          ariaLabel={copy.aria.sectionNavigation}
          liveStatusLabel={copy.systemStatus.liveStatus}
          onLiveStatusOpen={openSystemStatus}
          onLiveStatusPrefetch={prefetchSystemStatus}
        />

        <div className="portfolio-sections" role="main">
          <div className="portfolio-sections-content">
            <div className="portfolio-section is-hero">
              <div
                data-section-id="about"
                data-viewport-visible={visibleSectionsRef.current.has('about')}
                className="portfolio-section-content"
              >
        {/* Hero Section - Spotlight Bento Grid */}
        <section id="about" className={`about-hero-section relative min-h-screen flex items-center justify-center overflow-hidden border-b py-16 sm:py-20 md:py-12 ${pageBorderClass}`}>
          <div className="about-infinite-grid" aria-hidden="true" />
          <ParticleMesh />

          <div className={`relative z-10 ${sectionContainerClass}`}>
            {/* Spotlight Bento Grid */}
            <div className="about-layout">

              {/* Top-Left: Full-Bleed Portrait Spotlight Tile (4 cols) */}
              <div
                data-portfolio-enter
                className={`about-portrait-card rounded-2xl border relative overflow-hidden ${cardClass}`}
              >
                <div className="about-portrait relative h-full w-full overflow-hidden">
                  <img
                    src={profile432}
                    srcSet={`${profile144} 144w, ${profile288} 288w, ${profile432} 432w`}
                    sizes="(min-width: 1024px) 360px, (min-width: 768px) 280px, 100vw"
                    width={144}
                    height={144}
                    fetchPriority="high"
                    decoding="async"
                    alt="Oleksandr Vinichenko"
                    className="about-portrait-image relative z-10 h-full w-full object-cover object-top"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                  {/* Fallback with initials - always rendered behind image */}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-4xl font-bold text-white/90">OV</span>
                  </div>
                  <div className="about-portrait-scrim" aria-hidden="true" />

                  {/* Top-Left Floating Availability Pill */}
                  <div className="about-availability-pill">
                    <span className="hero-availability-dot h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.7)]" aria-hidden="true" />
                    <span>{copy.hero.available}</span>
                  </div>

                  {/* Bottom-Right Floating Social Icon Links */}
                  <div className="about-portrait-socials">
                    {[
                      { icon: Gitlab, href: 'https://gitlab.com/vinipux28', label: 'GitLab' },
                      { icon: Linkedin, href: 'https://www.linkedin.com/in/oleksandr-vinichenko-vinipux28/', label: copy.social.linkedin },
                      { icon: Mail, href: 'mailto:viniwell2807@gmail.com', label: copy.social.email },
                    ].map((social) => (
                      <motion.a
                        key={social.label}
                        data-portfolio-hover="social"
                        whileHover={{ scale: 1.08, y: -1 }}
                        whileTap={{ scale: 0.95 }}
                        href={social.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="about-portrait-social-btn"
                        title={social.label}
                        aria-label={social.label}
                      >
                        <social.icon className="h-4 w-4" aria-hidden="true" />
                      </motion.a>
                    ))}
                  </div>
                </div>
              </div>

              {/* Top-Right: Hero Identity & Horizontal Primary CTAs (8 cols) */}
              <div
                data-portfolio-enter data-mascot-anchor="hero-bento"
                className={`about-intro rounded-2xl border p-6 md:p-8 relative overflow-hidden flex flex-col justify-between ${cardClass}`}
              >
                <div className="relative">
                  <p className="about-eyebrow mb-3">{copy.hero.role} · .NET &amp; React</p>
                  <h1
                    id="about-heading" data-section-heading tabIndex={-1}
                    className="about-title text-3xl md:text-4xl font-semibold mb-4 leading-tight"
                  >
                    <span className={"pf-theme-0-9"}>
                      {copy.hero.title}{' '}
                    </span>
                    <span className="inline-block text-[.7em]" aria-hidden="true">
                      👋
                    </span>
                  </h1>

                  <p
                    className={`about-description text-base leading-relaxed ${mutedTextClass}`}
                  >
                    {copy.hero.specializationPrefix}{' '}
                    <span className="about-accent font-medium">.NET</span> &{' '}
                    <span className="about-accent font-medium">React</span>,
                    {' '}{copy.hero.specializationSuffix}
                  </p>

                  <div className={`about-opportunity-meta mt-5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm ${mutedTextClass}`}>
                    <span className={`font-medium ${headingTextClass}`}>{copy.hero.openTo}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1.5 text-xs">
                      <Zap className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                      <span>{copy.hero.responseTime}</span>
                    </span>
                  </div>
                </div>

                {/* Horizontal Action Buttons */}
                <div className="about-actions mt-6">
                  <motion.button
                    data-portfolio-hover="action"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    data-portfolio-action="contact"
                    aria-busy={pendingPortfolioAction() === 'contact' || undefined}
                    onClick={openQuickContact}
                    onPointerEnter={prefetchQuickContact}
                    onFocus={prefetchQuickContact}
                    className="about-primary flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors"
                  >
                    <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{copy.hero.quickContact}</span>
                  </motion.button>
                  <motion.a
                    data-portfolio-hover="action"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    href={getCvHref()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`about-secondary flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors ${ghostButtonClass}`}
                  >
                    <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{copy.hero.downloadCv}</span>
                  </motion.a>
                  <motion.a
                    data-portfolio-hover="action"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    href="https://cal.com/oleksandr-vinichenko/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`about-secondary flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors ${ghostButtonClass}`}
                  >
                    <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{copy.hero.scheduleMeeting}</span>
                  </motion.a>
                </div>
              </div>

              {/* Bottom-Left: Compact location preview (4 cols) */}
              <div
                data-portfolio-enter
                className={`about-map rounded-2xl border overflow-hidden ${subtleCardClass}`}
              >
                <PortfolioIsland name="map" Component={MapCard} props={{ active: true }} />
              </div>

              {/* Bottom-Center: Supporting technologies (4 cols) */}
              <div
                data-portfolio-enter
                className={`about-stack rounded-2xl border p-4 sm:p-5 ${subtleCardClass}`}
              >
                {/* Tech Stack */}
                <div className="flex items-center gap-1.5 mb-2">
                  <Code2 className="h-3.5 w-3.5 text-[#0070f3]" aria-hidden="true" />
                  <h2 className={`text-xs font-medium uppercase tracking-wider ${mutedTextClass}`}>{copy.hero.techStack}</h2>
                </div>
                <TechStackDock items={techStack} ariaLabel={copy.hero.techStack} />
              </div>

              {/* Bottom-Right: Dedicated Latest Activity Card (4 cols) */}
              <div
                data-portfolio-enter data-mascot-anchor="opportunities-card"
                className={`about-activity about-activity-card rounded-2xl border p-4 relative overflow-hidden ${subtleCardClass}`}
              >
                <PortfolioIsland name="activity" Component={LatestBlogActivity} props={{ isLightTheme }} />
              </div>

            </div>
          </div>
        </section>
              </div>
            </div>

            <div className="portfolio-section">
              <div
                data-section-id="background"
                data-viewport-visible={visibleSectionsRef.current.has('background')}
                className="portfolio-section-content"
              >

        {/* Background Section */}
        <section
          id="background"
          className={`relative min-h-screen flex items-start justify-center border-b py-20 sm:py-24 ${pageBorderClass}`}
        >
          <div className={sectionContainerClass}>
            <Suspense fallback={null}><ExperienceEducation /></Suspense>
          </div>
        </section>
              </div>
            </div>

            <div className="portfolio-section">
              <div
                data-section-id="projects"
                data-viewport-visible={visibleSectionsRef.current.has('projects')}
                className="portfolio-section-content"
              >

        {/* Projects Section */}
        <section id="projects" className={`relative min-h-screen flex items-center justify-center border-b overflow-hidden py-12 sm:py-16 md:py-10 ${pageBorderClass}`}>
          <div className={`${sectionContainerClass} project-section-container`}>
            <motion.div
              initial={false}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="mb-4"
            >
              <div className="flex items-center gap-4 mb-2">
                <h2 id="projects-heading" data-section-heading tabIndex={-1} className={`${headingTextClass} text-3xl md:text-4xl font-bold`}>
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

            <Suspense fallback={null}><ProjectsSection requestedProject={requestedProject} /></Suspense>
          </div>
        </section>
              </div>
            </div>

            <div className="portfolio-section">
              <div
                data-section-id="achievements"
                data-viewport-visible={visibleSectionsRef.current.has('achievements')}
                className="portfolio-section-content"
              >

        {/* Achievement Vault Section */}
        <section id="achievements" className={`relative min-h-screen flex items-center border-b py-16 sm:py-20 md:py-12 ${pageBorderClass}`}>
          <div className={sectionContainerClass}>
            <Suspense fallback={null}><AchievementVault /></Suspense>
          </div>
        </section>
              </div>
            </div>

            <div className="portfolio-section">
              <div
                data-section-id="contact"
                data-viewport-visible={visibleSectionsRef.current.has('contact')}
                className="portfolio-section-content"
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
                  <ProfileAvatar src={profile144} alt="Oleksandr Vinichenko" size={44} className="ring-1 ring-slate-400/20" />
                  <div>
                    <span className={`${headingTextClass} font-semibold text-base`}>Oleksandr Vinichenko</span>
                    <p className={`text-xs ${quietTextClass}`}><PortfolioIsland name="precision" Component={PrecisionCarousel} props={{ active: true }} /></p>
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
                    onPointerEnter={prefetchQuickContact}
                    onFocus={prefetchQuickContact}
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
                    { Icon: Gitlab, href: 'https://gitlab.com/vinipux28', label: 'GitLab', id: 'contact-github' },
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

                <a data-gitlab-source href="https://gitlab.com/vinipux28" target="_blank" rel="noopener noreferrer"
                  className={`inline-flex min-h-11 max-w-[32ch] items-center gap-2 text-xs leading-relaxed underline underline-offset-4 md:text-right ${quietTextClass}`}>
                  {portfolioPolishCopy(locale).sourceProfile}<Gitlab aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                </a>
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
