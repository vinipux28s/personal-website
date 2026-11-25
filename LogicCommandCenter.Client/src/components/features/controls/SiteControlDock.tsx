import { Globe, MessageCircle, Moon, Sun } from 'lucide-react';
import { Dock, DockIcon, DockItem, DockLabel } from '../../ui/dock';
import { getNextLocale, type SiteLocale } from '../../../i18n/site-copy';
import type { ResolvedThemeMode } from '../../../lib/theme-preference';

interface SiteControlDockProps {
  locale: SiteLocale;
  resolvedTheme: ResolvedThemeMode;
  isAssistantOpen: boolean;
  onLocaleChange: (locale: SiteLocale) => void;
  onThemeCycle: () => void;
  onAssistantToggle: () => void;
  labels: {
    open: string;
    theme: string;
    themeLight: string;
    themeDark: string;
    language: string;
    assistant: string;
  };
}

export function SiteControlDock({
  locale,
  resolvedTheme,
  isAssistantOpen,
  onLocaleChange,
  onThemeCycle,
  onAssistantToggle,
  labels,
}: SiteControlDockProps) {
  const idleButtonClass = 'pf-theme-5-1';
  const activeButtonClass = 'pf-theme-5-2';
  const themeAriaLabel = resolvedTheme === 'light' ? labels.themeDark : labels.themeLight;

  return (
    <div className="pointer-events-none fixed right-4 bottom-4 z-40 sm:right-5 sm:bottom-5" data-site-controls>
      <Dock
        ariaLabel={labels.open}
        className="gap-2 rounded-2xl border border-[var(--pf-theme-5-4-0)] bg-[var(--pf-theme-5-4-2)] p-2 shadow-[0_12px_36px_rgba(0,0,0,0.22)] backdrop-blur-xl"
        distance={110}
        magnification={68}
        panelHeight={60}
        spring={{ mass: 0.12, stiffness: 180, damping: 16 }}
      >
        <DockItem
          aria-label={themeAriaLabel}
          className={`aspect-square rounded-xl border ${idleButtonClass}`}
          data-label-dark={labels.themeDark}
          data-label-light={labels.themeLight}
          data-theme-toggle
          onClick={onThemeCycle}
        >
          <DockLabel>{themeAriaLabel}</DockLabel>
          <DockIcon>
            <Sun className="theme-light-icon h-full w-full" />
            <Moon className="theme-dark-icon h-full w-full" />
          </DockIcon>
        </DockItem>

        <DockItem
          aria-label={`${labels.language} (${locale.toUpperCase()})`}
          className={`aspect-square rounded-xl border ${idleButtonClass}`}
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
          className={`aspect-square rounded-xl border ${isAssistantOpen ? activeButtonClass : idleButtonClass}`}
          data-assistant-toggle
          onClick={onAssistantToggle}
        >
          <DockLabel>{labels.assistant}</DockLabel>
          <DockIcon><MessageCircle className="h-full w-full" /></DockIcon>
        </DockItem>
      </Dock>
    </div>
  );
}
