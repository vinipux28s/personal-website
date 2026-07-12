import * as React from 'react';
import { motion } from 'motion/react';
import { Globe, MessageCircle, Monitor, Moon, SlidersHorizontal, Sun, X } from 'lucide-react';
import { getNextLocale, type SiteLocale } from '../../../i18n/site-copy';
import type { ResolvedThemeMode, ThemePreference } from '../../../lib/theme-preference';

interface SiteControlDockProps {
  locale: SiteLocale;
  themePreference: ThemePreference;
  resolvedTheme: ResolvedThemeMode;
  isAssistantOpen: boolean;
  onLocaleChange: (locale: SiteLocale) => void;
  onThemeCycle: () => void;
  onAssistantToggle: () => void;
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
  'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition duration-200 sm:h-11 sm:w-11';

const panelTransition = { duration: 0.24, ease: [0.2, 0.9, 0.25, 1] as const };
const spinTransition = { duration: 0.24, ease: 'linear' as const };

export function SiteControlDock({
  locale,
  themePreference,
  resolvedTheme,
  isAssistantOpen,
  onLocaleChange,
  onThemeCycle,
  onAssistantToggle,
  labels,
}: SiteControlDockProps) {
  const [isExpanded, setIsExpanded] = React.useState(false);
  const [triggerSpin, setTriggerSpin] = React.useState(0);
  const [panelWidth, setPanelWidth] = React.useState(0);
  const panelContentRef = React.useRef<HTMLDivElement>(null);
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

  React.useLayoutEffect(() => {
    if (!panelContentRef.current) {
      return;
    }

    setPanelWidth(panelContentRef.current.scrollWidth);
  }, [locale, themePreference, resolvedTheme, isAssistantOpen]);

  const toggleExpanded = () => {
    setIsExpanded((current) => {
      const next = !current;
      setTriggerSpin((spin) => spin + (next ? 360 : -360));
      return next;
    });
  };

  const handleLocaleToggle = () => {
    onLocaleChange(getNextLocale(locale));
  };

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-40 flex items-end justify-end sm:bottom-5 sm:right-5">
      <div className="pointer-events-auto flex h-11 items-center justify-end gap-2 sm:h-12">
        <motion.div
          initial={false}
          animate={{ width: isExpanded ? panelWidth : 0 }}
          transition={panelTransition}
          className={`h-11 overflow-hidden sm:h-12 ${isExpanded ? 'pointer-events-auto' : 'pointer-events-none'}`}
          aria-hidden={!isExpanded}
        >
          <div
            ref={panelContentRef}
            className={`flex h-full w-max items-center gap-1.5 rounded-2xl border p-2 backdrop-blur-xl sm:gap-2 ${panelClass}`}
          >
            <button
              type="button"
              onClick={onThemeCycle}
              className={`${baseButtonClass} ${activeThemeClass}`}
              aria-label={themeAriaLabel}
            >
              <ThemeIcon className="h-4 w-4" />
            </button>

            <div className={`h-6 w-px shrink-0 ${dividerClass}`} aria-hidden="true" />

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

            <div className={`h-6 w-px shrink-0 ${dividerClass}`} aria-hidden="true" />

            <button
              type="button"
              onClick={onAssistantToggle}
              className={`${baseButtonClass} ${isAssistantOpen ? activeThemeClass : accentButtonClass}`}
              aria-label={labels.assistant}
              aria-pressed={isAssistantOpen}
            >
              <MessageCircle className="h-4 w-4" />
            </button>
          </div>
        </motion.div>

        <motion.button
          type="button"
          onClick={toggleExpanded}
          animate={{ rotate: triggerSpin }}
          transition={spinTransition}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border backdrop-blur-xl transition hover:-translate-y-0.5 sm:h-12 sm:w-12 ${triggerClass}`}
          aria-label={isExpanded ? labels.collapse : labels.open}
          aria-expanded={isExpanded}
        >
          {isExpanded ? <X className="h-4 w-4" /> : <SlidersHorizontal className="h-4 w-4" />}
        </motion.button>
      </div>
    </div>
  );
}
