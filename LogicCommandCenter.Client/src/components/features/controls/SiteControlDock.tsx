import { recordExploration } from '../../../lib/exploration';
import * as React from 'react';
import { motion } from 'motion/react';
import { Globe, MessageCircle, Monitor, Moon, SlidersHorizontal, Sun, X } from 'lucide-react';
import { getNextLocale, type SiteLocale } from '../../../i18n/site-copy';
import type { ResolvedThemeMode, ThemePreference } from '../../../lib/theme-preference';
import { readSiteControlState, writeSiteControlState } from '../../../lib/site-control-state';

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
  isAssistantOpen,
  onLocaleChange,
  onThemeCycle,
  onAssistantToggle,
  labels,
}: SiteControlDockProps) {
  const [isExpanded, setIsExpanded] = React.useState(() => readSiteControlState().expanded);
  const [triggerSpin, setTriggerSpin] = React.useState(0);
  const [panelWidth, setPanelWidth] = React.useState(0);
  const panelContentRef = React.useRef<HTMLDivElement>(null);

  const idleButtonClass = "pf-theme-5-1";

  const activeThemeClass = "pf-theme-5-2";

  const dividerClass = "pf-theme-5-3";

  const triggerClass = "pf-theme-5-4";

  const themeAriaLabel =
    themePreference === 'system'
      ? labels.themeSystem
      : themePreference === 'light'
        ? labels.themeLight
        : labels.themeDark;


  React.useEffect(() => {
    if (!panelContentRef.current) {
      return;
    }

    const observer = new ResizeObserver(([entry]) => setPanelWidth(entry.contentRect.width));
    observer.observe(panelContentRef.current);
    return () => observer.disconnect();
  }, []);

  const toggleExpanded = () => {
    const next = !isExpanded;
    writeSiteControlState({ expanded: next });
    setIsExpanded(next);
    if (next) recordExploration('controls.open');
    setTriggerSpin(spin => spin + (next ? 360 : -360));
  };

  React.useEffect(() => {
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) setIsExpanded(readSiteControlState().expanded);
    };
    window.addEventListener('pageshow', restore);
    return () => window.removeEventListener('pageshow', restore);
  }, []);

  const handleLocaleToggle = () => {
    onLocaleChange(getNextLocale(locale));
  };

  return (
    <div data-site-controls role="toolbar" aria-label={labels.open} className="pointer-events-none fixed bottom-4 right-4 z-40 flex items-end justify-end sm:bottom-5 sm:right-5">
      <div className="pointer-events-auto flex h-11 items-center justify-end sm:h-12">
        <motion.div
          data-native-controls-panel
          initial={false}
          animate={{ width: isExpanded ? panelWidth || 'auto' : 0 }}
          transition={panelTransition}
          className={`h-11 bg-transparent sm:h-12 ${isExpanded ? 'overflow-visible pointer-events-auto' : 'overflow-hidden pointer-events-none'}`}
          aria-hidden={!isExpanded}
          inert={!isExpanded}
        >
          <div ref={panelContentRef} className="flex h-full w-max items-center bg-transparent">
            <button
              type="button"
              data-theme-toggle
              data-label-system={labels.themeSystem}
              data-label-light={labels.themeLight}
              data-label-dark={labels.themeDark}
              onClick={onThemeCycle}
              className={`${baseButtonClass} ${idleButtonClass}`}
              aria-label={themeAriaLabel}
            >
              <Monitor className="theme-system-icon h-4 w-4" />
              <Sun className="theme-light-icon h-4 w-4" />
              <Moon className="theme-dark-icon h-4 w-4" />
            </button>

            <div className={`mx-1.5 h-6 w-px shrink-0 ${dividerClass}`} aria-hidden="true" />

            <button
              type="button"
              onClick={handleLocaleToggle}
              data-locale-toggle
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
              data-assistant-toggle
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
          data-site-controls-trigger
          data-open-label={labels.open}
          data-collapse-label={labels.collapse}
          type="button"
          onClick={toggleExpanded}
          animate={{ rotate: triggerSpin }}
          transition={spinTransition}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border transition hover:-translate-y-0.5 sm:h-12 sm:w-12 ${triggerClass}`}
          aria-label={isExpanded ? labels.collapse : labels.open}
          aria-expanded={isExpanded}
        >
          <X className="control-collapse-icon h-4 w-4" /><SlidersHorizontal className="control-open-icon h-4 w-4" />
        </motion.button>
      </div>
    </div>
  );
}
