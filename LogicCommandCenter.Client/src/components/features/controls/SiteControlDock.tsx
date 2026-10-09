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

  const idleButtonClass = isLightTheme
    ? 'border-slate-200/80 bg-white text-slate-700 hover:border-slate-300 hover:bg-white'
    : 'border-white/10 bg-[#14141c] text-white/75 hover:border-white/20 hover:bg-[#1a1a24]';

  const activeThemeClass = isLightTheme
    ? 'border-[#0070f3]/40 bg-[#0070f3]/12 text-[#0070f3]'
    : 'border-[#0070f3]/45 bg-[#0070f3]/14 text-[#66b3ff]';

  const dividerClass = isLightTheme ? 'bg-slate-200/80' : 'bg-white/10';

  const triggerClass = isLightTheme
    ? 'border-slate-200/80 bg-white text-[#0070f3] hover:border-[#0070f3]/35 hover:bg-white'
    : 'border-white/10 bg-[#14141c] text-[#66b3ff] hover:border-[#0070f3]/40';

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
    <div data-site-controls role="toolbar" aria-label={labels.open} className="pointer-events-none fixed bottom-4 right-4 z-40 flex items-end justify-end sm:bottom-5 sm:right-5">
      <div className="pointer-events-auto flex h-11 items-center justify-end sm:h-12">
        <motion.div
          initial={false}
          animate={{ width: isExpanded ? panelWidth : 0 }}
          transition={panelTransition}
          className={`h-11 bg-transparent sm:h-12 ${isExpanded ? 'overflow-visible pointer-events-auto' : 'overflow-hidden pointer-events-none'}`}
          aria-hidden={!isExpanded}
        >
          <div ref={panelContentRef} className="flex h-full w-max items-center bg-transparent">
            <button
              type="button"
              onClick={onThemeCycle}
              className={`${baseButtonClass} ${idleButtonClass}`}
              aria-label={themeAriaLabel}
            >
              <ThemeIcon className="h-4 w-4" />
            </button>

            <div className={`mx-1.5 h-6 w-px shrink-0 ${dividerClass}`} aria-hidden="true" />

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

            <div className={`mx-1.5 h-6 w-px shrink-0 ${dividerClass}`} aria-hidden="true" />

            <button
              type="button"
              onClick={onAssistantToggle}
              className={`${baseButtonClass} ${isAssistantOpen ? activeThemeClass : idleButtonClass}`}
              aria-label={labels.assistant}
              aria-pressed={isAssistantOpen}
            >
              <MessageCircle className="h-4 w-4" />
            </button>

            <div className={`mx-1.5 h-6 w-px shrink-0 ${dividerClass}`} aria-hidden="true" />
          </div>
        </motion.div>

        <motion.button
          type="button"
          onClick={toggleExpanded}
          animate={{ rotate: triggerSpin }}
          transition={spinTransition}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border transition hover:-translate-y-0.5 sm:h-12 sm:w-12 ${triggerClass}`}
          aria-label={isExpanded ? labels.collapse : labels.open}
          aria-expanded={isExpanded}
        >
          {isExpanded ? <X className="h-4 w-4" /> : <SlidersHorizontal className="h-4 w-4" />}
        </motion.button>
      </div>
    </div>
  );
}
