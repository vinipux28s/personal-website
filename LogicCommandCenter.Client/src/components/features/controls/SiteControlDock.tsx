import * as React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Globe, MessageCircle, Monitor, Moon, SlidersHorizontal, Sun, X } from 'lucide-react';
import { getNextLocale, type SiteLocale } from '../../../i18n/site-copy';
import type { ResolvedThemeMode, ThemePreference } from '../../../lib/theme-preference';

interface SiteControlDockProps {
  locale: SiteLocale;
  themePreference: ThemePreference;
  resolvedTheme: ResolvedThemeMode;
  onLocaleChange: (locale: SiteLocale) => void;
  onThemeCycle: () => void;
  onAssistantOpen: () => void;
  labels: {
    open: string;
    collapse: string;
    theme: string;
    themeSystem: string;
    themeLight: string;
    themeDark: string;
    language: string;
    assistant: string;
  };
}

const baseButtonClass =
  'flex h-10 w-10 items-center justify-center rounded-xl border transition duration-200 sm:h-11 sm:w-11';

const dockMotion = {
  initial: { opacity: 0, scaleX: 0.35, x: 18 },
  animate: { opacity: 1, scaleX: 1, x: 0 },
  exit: { opacity: 0, scaleX: 0.35, x: 18 },
  transition: { duration: 0.38, ease: [0.22, 1, 0.36, 1] as const },
};

export function SiteControlDock({
  locale,
  themePreference,
  resolvedTheme,
  onLocaleChange,
  onThemeCycle,
  onAssistantOpen,
  labels,
}: SiteControlDockProps) {
  const [isExpanded, setIsExpanded] = React.useState(false);
  const isLightTheme = resolvedTheme === 'light';

  const panelClass = isLightTheme
    ? 'border-slate-200/80 bg-white/90 text-slate-950 shadow-[0_18px_54px_rgba(15,23,42,0.12)]'
    : 'border-white/10 bg-gradient-to-br from-[#0a0a0f] to-[#14141c] text-white shadow-[0_18px_54px_rgba(0,0,0,0.45)]';

  const idleButtonClass = isLightTheme
    ? 'border-slate-200/80 bg-slate-950/[0.03] text-slate-700 hover:border-slate-300 hover:bg-slate-950/[0.06]'
    : 'border-white/10 bg-white/5 text-white/75 hover:border-white/20 hover:bg-white/10';

  const accentButtonClass = isLightTheme
    ? 'border-[#0070f3]/35 bg-[#0070f3]/10 text-[#0070f3] hover:border-[#0070f3]/50 hover:bg-[#0070f3]/15'
    : 'border-[#0070f3]/40 bg-[#0070f3]/12 text-[#66b3ff] hover:border-[#0070f3]/55 hover:bg-[#0070f3]/18';

  const activeThemeClass = isLightTheme
    ? 'border-[#0070f3]/40 bg-[#0070f3]/12 text-[#0070f3]'
    : 'border-[#0070f3]/45 bg-[#0070f3]/14 text-[#66b3ff]';

  const dividerClass = isLightTheme ? 'bg-slate-200/80' : 'bg-white/10';

  const triggerClass = isLightTheme
    ? 'border-slate-200/80 bg-white/90 text-[#0070f3] shadow-[0_18px_54px_rgba(15,23,42,0.12)] hover:border-[#0070f3]/35 hover:bg-white'
    : 'border-white/10 bg-gradient-to-br from-[#0a0a0f] to-[#14141c] text-[#66b3ff] shadow-[0_18px_54px_rgba(0,0,0,0.45)] hover:border-[#0070f3]/40';

  const themeAriaLabel =
    themePreference === 'system'
      ? labels.themeSystem
      : themePreference === 'light'
        ? labels.themeLight
        : labels.themeDark;

  const ThemeIcon = themePreference === 'system' ? Monitor : themePreference === 'light' ? Sun : Moon;

  const toggleExpanded = () => {
    setIsExpanded((current) => !current);
  };

  const handleAssistantOpen = () => {
    onAssistantOpen();
    setIsExpanded(false);
  };

  const handleLocaleToggle = () => {
    onLocaleChange(getNextLocale(locale));
  };

  const bottomOffsetClass = 'bottom-4 sm:bottom-5';

  return (
    <div className={`pointer-events-none fixed right-4 z-[60] flex items-end justify-end sm:right-5 ${bottomOffsetClass}`}>
      <div className="pointer-events-auto flex items-center justify-end gap-2">
        <AnimatePresence initial={false} mode="popLayout">
          {isExpanded && (
            <motion.div
              key="dock-panel"
              {...dockMotion}
              className={`flex origin-right items-center gap-1.5 rounded-2xl border p-2 backdrop-blur-xl sm:gap-2 ${panelClass}`}
            >
              <button
                type="button"
                onClick={onThemeCycle}
                className={`${baseButtonClass} ${activeThemeClass}`}
                aria-label={themeAriaLabel}
              >
                <ThemeIcon className="h-4 w-4" />
              </button>

              <div className={`h-6 w-px ${dividerClass}`} aria-hidden="true" />

              <button
                type="button"
                onClick={handleLocaleToggle}
                className={`${baseButtonClass} ${idleButtonClass}`}
                aria-label={labels.language}
              >
                <div className="flex flex-col items-center leading-none">
                  <Globe className="h-4 w-4" />
                  <span className="mt-0.5 text-[8px] font-semibold uppercase tracking-[0.18em]">{locale}</span>
                </div>
              </button>

              <div className={`h-6 w-px ${dividerClass}`} aria-hidden="true" />

              <button
                type="button"
                onClick={handleAssistantOpen}
                className={`${baseButtonClass} ${accentButtonClass}`}
                aria-label={labels.assistant}
              >
                <MessageCircle className="h-4 w-4" />
              </button>

              <div className={`h-6 w-px ${dividerClass}`} aria-hidden="true" />

              <button
                type="button"
                onClick={toggleExpanded}
                className={`${baseButtonClass} ${idleButtonClass}`}
                aria-label={labels.collapse}
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button
          type="button"
          onClick={toggleExpanded}
          animate={{ rotate: isExpanded ? 180 : 0 }}
          transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
          className={`flex h-11 w-11 items-center justify-center rounded-2xl border backdrop-blur-xl transition hover:-translate-y-0.5 sm:h-12 sm:w-12 ${triggerClass}`}
          aria-label={isExpanded ? labels.collapse : labels.open}
          aria-expanded={isExpanded}
        >
          {isExpanded ? <X className="h-4 w-4" /> : <SlidersHorizontal className="h-4 w-4" />}
        </motion.button>
      </div>
    </div>
  );
}
