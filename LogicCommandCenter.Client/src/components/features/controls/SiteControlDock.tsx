import * as React from 'react';
import { Globe, MessageCircle, Moon, SlidersHorizontal, Sun, X } from 'lucide-react';
import { getNextLocale, type SiteLocale } from '../../../i18n/site-copy';

type ThemeMode = 'light' | 'dark';

interface SiteControlDockProps {
  locale: SiteLocale;
  themeMode: ThemeMode;
  isAssistantOpen?: boolean;
  onLocaleChange: (locale: SiteLocale) => void;
  onThemeChange: (mode: ThemeMode) => void;
  onAssistantOpen: () => void;
  labels: {
    open: string;
    collapse: string;
    theme: string;
    language: string;
    assistant: string;
  };
}

const baseButtonClass =
  'flex h-10 w-10 items-center justify-center rounded-xl border transition duration-200 sm:h-11 sm:w-11';

export function SiteControlDock({
  locale,
  themeMode,
  isAssistantOpen = false,
  onLocaleChange,
  onThemeChange,
  onAssistantOpen,
  labels,
}: SiteControlDockProps) {
  const [isExpanded, setIsExpanded] = React.useState(false);
  const isLightTheme = themeMode === 'light';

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

  const toggleExpanded = () => {
    setIsExpanded((current) => !current);
  };

  const handleAssistantOpen = () => {
    onAssistantOpen();
    setIsExpanded(false);
  };

  const handleThemeToggle = () => {
    onThemeChange(themeMode === 'dark' ? 'light' : 'dark');
  };

  const handleLocaleToggle = () => {
    onLocaleChange(getNextLocale(locale));
  };

  if (isAssistantOpen) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[55] flex items-end gap-2 sm:bottom-5 sm:right-5">
      {isExpanded && (
        <div
          className={`pointer-events-auto flex items-center gap-1.5 rounded-2xl border p-2 backdrop-blur-xl sm:gap-2 ${panelClass}`}
        >
          <button
            type="button"
            onClick={handleThemeToggle}
            className={`${baseButtonClass} ${
              themeMode === 'dark' ? activeThemeClass : idleButtonClass
            }`}
            aria-label={labels.theme}
          >
            {themeMode === 'light' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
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
        </div>
      )}

      {!isExpanded && (
        <button
          type="button"
          onClick={toggleExpanded}
          className={`pointer-events-auto flex h-11 w-11 items-center justify-center rounded-2xl border backdrop-blur-xl transition hover:-translate-y-0.5 sm:h-12 sm:w-12 ${
            isLightTheme
              ? 'border-slate-200/80 bg-white/90 text-[#0070f3] shadow-[0_18px_54px_rgba(15,23,42,0.12)] hover:border-[#0070f3]/35 hover:bg-white'
              : 'border-white/10 bg-gradient-to-br from-[#0a0a0f] to-[#14141c] text-[#66b3ff] shadow-[0_18px_54px_rgba(0,0,0,0.45)] hover:border-[#0070f3]/40'
          }`}
          aria-label={labels.open}
        >
          <SlidersHorizontal className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
