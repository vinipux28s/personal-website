import { motion } from 'motion/react';
import useEmblaCarousel from 'embla-carousel-react';
import { Github, Linkedin, Mail, Code2, Layers, Sparkles, Download, Calendar, Clock, Zap } from 'lucide-react';
import { Toaster, toast } from 'sonner';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ParticleMesh } from './components/ui/ParticleMesh';
import { AchievementVault } from './components/features/dashboard/AchievementVault';
import { ProjectsSection } from './components/features/projects/ProjectSlider';
import { SystemStatus } from './components/features/dashboard/SystemStatus';
import { InteractiveMap } from './components/features/dashboard/InteractiveMap';
import { FeedbackSection, AdminProvider } from './components/features/issues/FeedbackSection';
import { PrecisionCarousel } from './components/features/projects/PrecisionCarousel';
import { ContactModal } from './components/features/contact/ContactModal';
import { QuickContactModal } from './components/features/contact/QuickContactModal';
import { ExperienceEducation } from './components/features/background/ExperienceEducation';
import { ViniJrWidget } from './components/features/assistant/ViniJrWidget';
import { SiteControlDock } from './components/features/controls/SiteControlDock';
import { languageNames, useSiteLocale } from './i18n/locale-context';
import {
  applyResolvedThemeToDocument,
  getNextThemePreference,
  readSystemThemeMode,
  readThemePreference,
  resolveThemeMode,
  THEME_STORAGE_KEY,
  type ResolvedThemeMode,
  type ThemePreference,
} from './lib/theme-preference';
import { useContactGlow, GlowingParticles, GlowWrapper } from './hooks/useContactGlow';
import { useEmblaSectionScroll } from './hooks/useEmblaSectionScroll';
import { SiDotnet, SiReact, SiTypescript, SiPostgresql, SiDocker, SiGooglecloud, SiCplusplus, SiPython, SiLinux } from 'react-icons/si';
import { VscAzure } from 'react-icons/vsc';
import type { AssistantUiAction } from './types/assistant';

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

const tocSections = [
  { id: 'about', label: 'About' },
  { id: 'background', label: 'Background' },
  { id: 'projects', label: 'Projects' },
  { id: 'achievements', label: 'Vault' },
  { id: 'contact', label: 'Contact' },
] as const;

// Keep the primary content centered on the viewport itself, not offset for floating UI.
const sectionContainerClass = 'mx-auto w-full max-w-[1240px] px-5 sm:px-8 lg:px-9 2xl:px-10';

export default function App() {
  const { locale, setLocale, copy, getCvHref } = useSiteLocale();
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [isQuickContactOpen, setIsQuickContactOpen] = useState(false);
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<(typeof tocSections)[number]['id']>('about');
  const [themePreference, setThemePreference] = useState<ThemePreference>(() => readThemePreference());
  const [systemTheme, setSystemTheme] = useState<ResolvedThemeMode>(() => readSystemThemeMode());
  const themeMode = resolveThemeMode(themePreference, systemTheme);
  const systemStatusRef = useRef<{ toggleSidebar: () => void; openMetricDrawer: () => void }>(null);
  const sectionScrollerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [emblaRef, emblaApi] = useEmblaCarousel({
    axis: 'y',
    watchDrag: false,
    containScroll: 'keepSnaps',
    skipSnaps: false,
  });

  const { isGlowing, currentElementIndex, contactElementIds, particles, lightningBolts } = useContactGlow();
  const isLightTheme = themeMode === 'light';
  const pageBorderClass = isLightTheme ? 'border-slate-200/80' : 'border-white/5';
  const cardClass = isLightTheme
    ? 'border-slate-200/80 bg-white/80 text-slate-950 shadow-[0_24px_70px_rgba(15,23,42,0.08)]'
    : 'border-white/10 bg-gradient-to-br from-white/[0.07] to-white/[0.02] text-white';
  const subtleCardClass = isLightTheme
    ? 'border-slate-200/80 bg-white/72 text-slate-950 shadow-[0_18px_54px_rgba(15,23,42,0.07)]'
    : 'border-white/10 bg-gradient-to-br from-white/[0.05] to-transparent text-white';
  const headingTextClass = isLightTheme ? 'text-slate-950' : 'text-white';
  const mutedTextClass = isLightTheme ? 'text-slate-600' : 'text-gray-400';
  const quietTextClass = isLightTheme ? 'text-slate-500' : 'text-gray-500';
  const chipClass = isLightTheme
    ? 'border-slate-200 bg-white/75 text-slate-700'
    : 'border-white/10 bg-white/5 text-gray-400';
  const ghostButtonClass = isLightTheme
    ? 'border-slate-200 bg-slate-950/[0.03] text-slate-800 hover:border-slate-300 hover:bg-slate-950/[0.06]'
    : 'border-white/10 bg-white/5 text-white hover:border-white/20 hover:bg-white/10';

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
        setActiveSection(currentSection.id);
      }
    };

    updateActiveSection();
    emblaApi.on('select', updateActiveSection);
    emblaApi.on('reInit', updateActiveSection);

    return () => {
      emblaApi.off('select', updateActiveSection);
      emblaApi.off('reInit', updateActiveSection);
    };
  }, [emblaApi]);

  const scrollToSection = useCallback((sectionId: (typeof tocSections)[number]['id']) => {
    const sectionIndex = tocSections.findIndex((section) => section.id === sectionId);
    if (sectionIndex === -1) {
      return;
    }

    sectionScrollerRefs.current[sectionIndex]?.scrollTo({ top: 0, behavior: 'smooth' });
    setActiveSection(sectionId);
    emblaApi?.scrollTo(sectionIndex);
  }, [emblaApi]);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: light)');
    const syncSystemTheme = () => {
      setSystemTheme(mediaQuery.matches ? 'light' : 'dark');
    };

    syncSystemTheme();
    mediaQuery.addEventListener('change', syncSystemTheme);

    return () => mediaQuery.removeEventListener('change', syncSystemTheme);
  }, []);

  useEffect(() => {
    const resolved = resolveThemeMode(themePreference, systemTheme);
    applyResolvedThemeToDocument(resolved, themePreference);
    window.localStorage.setItem(THEME_STORAGE_KEY, themePreference);
    window.dispatchEvent(
      new CustomEvent('lcc:theme-change', {
        detail: { themeMode: resolved, themePreference },
      }),
    );
  }, [themePreference, systemTheme]);

  const applyLocale = useCallback((nextLocale: Parameters<typeof setLocale>[0]) => {
    setLocale(nextLocale);
  }, [setLocale]);

  const applyTheme = useCallback((nextPreference: ThemePreference) => {
    setThemePreference(nextPreference);
  }, []);

  const cycleThemePreference = useCallback(() => {
    setThemePreference((current) => getNextThemePreference(current));
  }, []);

  useEffect(() => {
    const handleAssistantAction = (event: Event) => {
      const action = (event as CustomEvent<AssistantUiAction>).detail;
      if (!action) {
        return;
      }

      if (action.type === 'open_metric_drawer') {
        systemStatusRef.current?.openMetricDrawer();
        toast(copy.toasts.metricsOpened, {
          description: copy.toasts.metricsDescription,
        });
        return;
      }

      if (action.type === 'switch_language' && action.locale) {
        applyLocale(action.locale);
        toast(copy.toasts.languageUpdated, {
          description: copy.toasts.languageDescription.replace('{language}', languageNames[action.locale]),
        });
        return;
      }

      if (action.type === 'set_theme' && action.mode) {
        applyTheme(action.mode === 'light' ? 'light' : 'dark');
        toast(action.mode === 'dark' ? copy.toasts.darkMode : copy.toasts.lightMode);
        return;
      }

      if (action.type === 'open_contact_modal') {
        setIsQuickContactOpen(true);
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
        window.setTimeout(() => {
          window.dispatchEvent(new CustomEvent('lcc:open-project', { detail: { target: action.target ?? action.parameter } }));
        }, 350);
      }
    };

    window.addEventListener('lcc:assistant-action', handleAssistantAction);
    return () => window.removeEventListener('lcc:assistant-action', handleAssistantAction);
  }, [applyLocale, applyTheme, copy.toasts, scrollToSection]);

  return (
    <AdminProvider>
      <div
        className="h-screen overflow-hidden transition-colors duration-300"
        data-theme={themeMode}
        style={{
          height: '100svh',
          fontFamily: 'Inter, Geist, -apple-system, BlinkMacSystemFont, sans-serif',
          backgroundColor: themeMode === 'light' ? '#f7fafc' : '#0a0a0f',
          color: themeMode === 'light' ? '#0f172a' : '#ffffff',
        }}
      >
            {/* Glowing particles for contact animation */}
            <GlowingParticles particles={particles} lightningBolts={lightningBolts} />
        {/* Contact Modal */}
        <ContactModal isOpen={isContactModalOpen} onClose={() => setIsContactModalOpen(false)} />

        {/* Quick Contact Modal */}
        <QuickContactModal isOpen={isQuickContactOpen} onClose={() => setIsQuickContactOpen(false)} />

        {/* Toast notifications - always visible regardless of panel state */}
        <Toaster
          position="bottom-left"
          theme={themeMode}
          toastOptions={{
            unstyled: true,
            classNames: {
              toast: 'toast-custom',
              title: 'toast-title',
              description: 'toast-description',
              actionButton: 'toast-action',
            },
          }}
        />

        {/* System Status Sidebar */}
        <SystemStatus ref={systemStatusRef} />

        <ViniJrWidget
          isOpen={isAssistantOpen}
          onOpenChange={setIsAssistantOpen}
          showLauncher={false}
          themeMode={themeMode}
        />
        <SiteControlDock
          locale={locale}
          themePreference={themePreference}
          resolvedTheme={themeMode}
          isAssistantOpen={isAssistantOpen}
          onLocaleChange={applyLocale}
          onThemeCycle={cycleThemePreference}
          onAssistantToggle={() => setIsAssistantOpen((open) => !open)}
          labels={copy.controls}
        />

        {/* Section TOC */}
        <div className="pointer-events-none fixed left-4 top-1/2 z-40 hidden -translate-y-1/2 xl:block 2xl:left-6">
          <motion.nav
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.35 }}
            aria-label={copy.aria.sectionNavigation}
            className="pointer-events-auto group/toc"
          >
            <div className="flex flex-col items-start gap-3">
              {tocSections.map((section) => {
                const isActive = activeSection === section.id;

                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => scrollToSection(section.id)}
                    aria-current={isActive ? 'true' : undefined}
                    aria-label={copy.nav[section.id]}
                    className="group/item relative flex items-center justify-start gap-2 bg-transparent pl-1 text-left"
                  >
                    <span
                      className={`block rounded-full transition-all duration-300 ${
                        isActive
                          ? 'h-2.5 w-2.5 bg-[#66b3ff] shadow-[0_0_0_4px_rgba(102,179,255,0.16)]'
                          : isLightTheme
                            ? 'h-2 w-2 bg-slate-300 group-hover/item:bg-slate-400'
                            : 'h-2 w-2 bg-white/35 group-hover/item:bg-white/55'
                      }`}
                    />
                    <span
                      className={`overflow-hidden whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.28em] transition-all duration-300 ${
                        isActive
                          ? headingTextClass
                          : isLightTheme
                            ? 'text-slate-400 group-hover/item:text-slate-600'
                            : 'text-white/40 group-hover/item:text-white/70'
                      } ${
                        'max-w-0 -translate-x-2 opacity-0 group-hover/toc:max-w-32 group-hover/toc:translate-x-0 group-hover/toc:opacity-100'
                      }`}
                    >
                      {copy.nav[section.id]}
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.nav>
        </div>

        <div ref={emblaRef} className="section-embla h-full overflow-hidden">
          <div className="section-embla__container flex h-full touch-pan-y flex-col">
            <div className="section-embla__slide min-h-0 flex-[0_0_100%]">
              <div
                ref={(node) => {
                  sectionScrollerRefs.current[0] = node;
                }}
                className="section-scroll-root h-full overflow-y-auto overflow-x-hidden"
              >
        {/* Hero Section - Compact Bento Grid */}
        <section id="about" className={`relative min-h-screen flex items-center justify-center overflow-hidden border-b py-16 sm:py-20 md:py-12 ${pageBorderClass}`}>
          <ParticleMesh />

          <div className={`relative z-10 ${sectionContainerClass}`}>
            {/* Main Bento Grid - More Compact */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 md:gap-4">

              {/* Main Hero Card with Profile - Spans 8 columns */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className={`lg:col-span-8 rounded-2xl border p-6 md:p-8 backdrop-blur-xl relative overflow-hidden ${cardClass}`}
              >
                <div className="absolute -top-24 -right-24 w-64 h-64 bg-[#0070f3]/20 rounded-full blur-3xl" />

                <div className="relative flex flex-col md:flex-row gap-6">
                  {/* Profile Image - Inline */}
                  <div className="shrink-0">
                    <div className="relative w-28 h-28 md:w-36 md:h-36 rounded-2xl overflow-hidden bg-gradient-to-br from-[#0070f3] to-purple-500 border-2 border-white/10 shadow-xl">
                      <img
                        src="/profile_pic.jpg"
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
                    <motion.h1
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2 }}
                      className="text-3xl md:text-4xl lg:text-5xl font-bold mb-3 leading-tight"
                    >
                      <span className={isLightTheme ? 'bg-gradient-to-r from-slate-950 to-slate-600 bg-clip-text text-transparent' : 'bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent'}>
                        {copy.hero.title}{' '}
                      </span>
                      <motion.span
                        animate={{ rotate: [0, 14, -8, 14, -4, 10, 0] }}
                        transition={{ duration: 2.5, repeat: Infinity, repeatDelay: 1, ease: "easeInOut" }}
                        className="inline-block"
                        style={{ transformOrigin: '70% 70%' }}
                      >
                        👋
                      </motion.span>
                    </motion.h1>

                    <motion.p
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3 }}
                      className={`text-base md:text-lg mb-4 leading-relaxed ${mutedTextClass}`}
                    >
                      {copy.hero.specializationPrefix}{' '}
                      <span className="text-[#0070f3] font-semibold">.NET</span> &{' '}
                      <span className="text-[#61DAFB] font-semibold">React</span>,
                      {' '}{copy.hero.specializationSuffix}
                    </motion.p>
                  </div>
                </div>
              </motion.div>

              {/* Available for Work - Expanded Card - 4 columns */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.1 }}
                className="lg:col-span-4 lg:row-span-2 rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-transparent p-5 backdrop-blur-xl relative overflow-hidden flex flex-col min-h-[300px]"
              >
                {/* Ambient glow */}
                <div className="absolute -bottom-12 -right-12 w-32 h-32 bg-emerald-500/15 rounded-full blur-3xl" />

                <div className="relative flex-1 flex flex-col">
                  <div className="flex justify-between items-start mb-6">
                    <div className="flex flex-col gap-1">
                      {/* Badge */}
                      <div className="flex items-center gap-1.5 mb-2">
                        <motion.div
                          animate={{ scale: [1, 1.3, 1], opacity: [1, 0.7, 1] }}
                          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                          className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.6)]"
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
                          whileHover={{ scale: 1.1, x: -2 }}
                          href={social.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`flex h-8 w-8 items-center justify-center rounded-full border transition-all hover:border-emerald-400/50 hover:bg-emerald-400/10 hover:text-emerald-400 shadow-sm ${
                            isLightTheme ? 'border-slate-200 bg-white/65 text-slate-500' : 'border-white/10 bg-white/5 text-gray-400'
                          }`}
                          title={social.label}
                        >
                          <social.icon className="h-3.5 w-3.5" />
                        </motion.a>
                      ))}
                    </div>
                  </div>

                  {/* Vertically Stacked Action Buttons */}
                  <div className="flex flex-col gap-2 mt-auto">
                    <motion.a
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
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setIsQuickContactOpen(true)}
                      className={`flex items-center justify-center gap-2 rounded-full border px-4 py-2 text-[12px] font-semibold transition-all ${ghostButtonClass}`}
                    >
                      <Mail className="h-3.5 w-3.5" />
                      {copy.hero.quickContact}
                    </motion.button>

                    <motion.a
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
              </motion.div>

              {/* Interactive Map Card - 4 columns */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className={`lg:col-span-4 min-h-[220px] rounded-2xl border backdrop-blur-xl overflow-hidden ${subtleCardClass}`}
              >
                <InteractiveMap />
              </motion.div>

              {/* Tech Stack + Highlights Combined - 4 columns */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.25 }}
                className={`lg:col-span-4 min-h-[220px] rounded-2xl border p-4 backdrop-blur-xl ${subtleCardClass}`}
              >
                {/* Tech Stack */}
                <div className="flex items-center gap-1.5 mb-2.5">
                  <Sparkles className="h-3.5 w-3.5 text-[#0070f3]" />
                  <span className={`text-[10px] uppercase tracking-wider ${mutedTextClass}`}>{copy.hero.techStack}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {techStack.map((tech, index) => (
                    <motion.div
                      key={tech.name}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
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
              </motion.div>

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
                className="section-scroll-root h-full overflow-y-auto overflow-x-hidden"
              >

        {/* Background Section */}
        <section
          id="background"
          className={`relative min-h-screen flex items-center justify-center border-b overflow-hidden py-16 sm:py-20 md:py-12 ${pageBorderClass}`}
        >
          <div className={sectionContainerClass}>
            <ExperienceEducation />
          </div>
        </section>
              </div>
            </div>

            <div className="section-embla__slide min-h-0 flex-[0_0_100%]">
              <div
                ref={(node) => {
                  sectionScrollerRefs.current[2] = node;
                }}
                className="section-scroll-root h-full overflow-y-auto overflow-x-hidden"
              >

        {/* Projects Section */}
        <section id="projects" className={`relative min-h-screen flex items-center justify-center border-b overflow-hidden py-12 sm:py-16 md:py-10 ${pageBorderClass}`}>
          <div className={sectionContainerClass}>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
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

            <ProjectsSection />
          </div>
        </section>
              </div>
            </div>

            <div className="section-embla__slide min-h-0 flex-[0_0_100%]">
              <div
                ref={(node) => {
                  sectionScrollerRefs.current[3] = node;
                }}
                className="section-scroll-root h-full overflow-y-auto overflow-x-hidden"
              >

        {/* Achievement Vault Section */}
        <section id="achievements" className={`relative min-h-screen flex items-center border-b py-16 sm:py-20 md:py-12 ${pageBorderClass}`}>
          <div className={sectionContainerClass}>
            <AchievementVault />
          </div>
        </section>
              </div>
            </div>

            <div className="section-embla__slide min-h-0 flex-[0_0_100%]">
              <div
                ref={(node) => {
                  sectionScrollerRefs.current[4] = node;
                }}
                className="section-scroll-root h-full overflow-y-auto overflow-x-hidden"
              >

        {/* Footer */}
        <footer id="contact" className={`border-t min-h-screen flex flex-col justify-between py-16 sm:py-20 md:py-12 ${pageBorderClass}`}>
          <div className={`${sectionContainerClass} flex-1 flex flex-col justify-between`}>

            {/* Feedback Section */}
            <div id="feedback" className="w-full mb-12 scroll-mt-8">
              <FeedbackSection />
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
                    <p className={`text-xs ${quietTextClass}`}><PrecisionCarousel /></p>
                  </div>
                </div>

                {/* Availability Badge */}
                <div className="inline-flex items-center gap-2.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-2">
                  <motion.div
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.6)]"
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
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setIsQuickContactOpen(true)}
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
                        whileHover={{ scale: 1.1, y: -2 }}
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-all hover:border-[#0070f3]/50 hover:bg-[#0070f3]/10 hover:text-[#0070f3] ${
                          isLightTheme ? 'border-slate-200 bg-white/75 text-slate-500' : 'border-white/10 bg-white/5 text-gray-500'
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
                © {new Date().getFullYear()} Oleksandr Vinichenko. {copy.footer.rights}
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
