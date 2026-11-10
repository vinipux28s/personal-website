import { recordExploration } from '../../../lib/exploration';
import * as React from 'react';
import { motion } from 'motion/react';
import { Globe, MessageCircle, Monitor, Moon, SlidersHorizontal, Sun, X } from 'lucide-react';
import { Dock, DockIcon, DockItem, DockLabel } from '../../ui/dock';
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
  const idleButtonClass = 'pf-theme-5-1';
  const activeButtonClass = 'pf-theme-5-2';
  const triggerClass = 'pf-theme-5-4';
  const themeAriaLabel = themePreference === 'system'
    ? labels.themeSystem
    : themePreference === 'light'
      ? labels.themeLight
      : labels.themeDark;

  const toggleExpanded = () => {
    const next = !isExpanded;
    writeSiteControlState({ expanded: next });
    setIsExpanded(next);
    if (next) recordExploration('controls.open');
    setTriggerSpin((spin) => spin + (next ? 360 : -360));
  };

  React.useEffect(() => {
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) setIsExpanded(readSiteControlState().expanded);
    };
    window.addEventListener('pageshow', restore);
    return () => window.removeEventListener('pageshow', restore);
  }, []);

  return (
    <div className="pointer-events-none fixed right-4 bottom-4 z-40 sm:right-5 sm:bottom-5" data-site-controls>
      <Dock
        ariaLabel={labels.open}
        className="gap-0 rounded-2xl border border-[var(--pf-theme-5-4-0)] bg-[var(--pf-theme-5-4-2)] p-2 shadow-[0_12px_36px_rgba(0,0,0,0.22)] backdrop-blur-xl"
        distance={110}
        magnification={68}
        panelHeight={60}
        spring={{ mass: 0.12, stiffness: 180, damping: 16 }}
      >
        <motion.div
          animate={{ width: isExpanded ? 156 : 0 }}
          aria-hidden={!isExpanded}
          className={isExpanded ? 'overflow-visible pointer-events-auto' : 'overflow-hidden pointer-events-none'}
          data-native-controls-panel
          inert={!isExpanded}
          initial={false}
          transition={panelTransition}
        >
          <div className="flex h-11 w-[156px] items-center gap-2 pr-2">
            <DockItem
              aria-label={themeAriaLabel}
              className={`h-11 rounded-xl border ${idleButtonClass}`}
              data-label-dark={labels.themeDark}
              data-label-light={labels.themeLight}
              data-label-system={labels.themeSystem}
              data-theme-toggle
              onClick={onThemeCycle}
            >
              <DockLabel>{themeAriaLabel}</DockLabel>
              <DockIcon>
                <Monitor className="theme-system-icon h-full w-full" />
                <Sun className="theme-light-icon h-full w-full" />
                <Moon className="theme-dark-icon h-full w-full" />
              </DockIcon>
            </DockItem>

            <DockItem
              aria-label={labels.language}
              className={`h-11 rounded-xl border ${idleButtonClass}`}
              data-locale-toggle
              onClick={() => onLocaleChange(getNextLocale(locale))}
            >
              <DockLabel>{labels.language}</DockLabel>
              <DockIcon className="flex-col leading-none">
                <Globe className="h-full w-full" />
                <span className="mt-0.5 text-[7px] font-semibold uppercase tracking-[0.14em]">{locale}</span>
              </DockIcon>
            </DockItem>

            <DockItem
              aria-label={labels.assistant}
              aria-pressed={isAssistantOpen}
              className={`h-11 rounded-xl border ${isAssistantOpen ? activeButtonClass : idleButtonClass}`}
              data-assistant-toggle
              onClick={onAssistantToggle}
            >
              <DockLabel>{labels.assistant}</DockLabel>
              <DockIcon><MessageCircle className="h-full w-full" /></DockIcon>
            </DockItem>
          </div>
        </motion.div>

        <DockItem
          animate={{ rotate: triggerSpin }}
          aria-expanded={isExpanded}
          aria-label={isExpanded ? labels.collapse : labels.open}
          className={`h-11 rounded-xl border ${triggerClass}`}
          data-collapse-label={labels.collapse}
          data-open-label={labels.open}
          data-site-controls-trigger
          onClick={toggleExpanded}
          transition={spinTransition}
        >
          <DockLabel>{isExpanded ? labels.collapse : labels.open}</DockLabel>
          <DockIcon>
            <X className="control-collapse-icon h-full w-full" />
            <SlidersHorizontal className="control-open-icon h-full w-full" />
          </DockIcon>
        </DockItem>
      </Dock>
    </div>
  );
}
