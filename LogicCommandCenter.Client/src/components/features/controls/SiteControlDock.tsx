import * as React from 'react';
import { Globe, MessageCircle, Moon, SlidersHorizontal, Sun, X } from 'lucide-react';
import { getNextLocale, type SiteLocale } from '../../../i18n/site-copy';

type ThemeMode = 'light' | 'dark';

interface SiteControlDockProps {
  locale: SiteLocale;
  themeMode: ThemeMode;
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
  'flex h-10 w-10 items-center justify-center rounded-full border shadow-[0_10px_26px_rgba(0,0,0,0.26)] transition duration-200 sm:h-11 sm:w-11';

export function SiteControlDock({
  locale,
  themeMode,
  onLocaleChange,
  onThemeChange,
  onAssistantOpen,
  labels,
}: SiteControlDockProps) {
  const [isExpanded, setIsExpanded] = React.useState(false);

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

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[55] flex items-end gap-2 sm:bottom-5 sm:right-5">
      {isExpanded && (
        <div className="pointer-events-auto flex items-center gap-2 rounded-[24px] border border-white/12 bg-[#07111f]/95 p-2 text-white shadow-[0_18px_44px_rgba(0,0,0,0.36)] backdrop-blur-xl sm:rounded-[26px]">
            <button
              type="button"
              onClick={handleThemeToggle}
              className={`${baseButtonClass} ${
                themeMode === 'dark'
                  ? 'border-cyan-300/45 bg-cyan-300/14 text-cyan-100'
                  : 'border-white/12 bg-white/8 text-white/78 hover:border-white/22 hover:bg-white/12'
              }`}
              aria-label={labels.theme}
            >
              {themeMode === 'light' ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
            </button>

            <button
              type="button"
              onClick={handleLocaleToggle}
              className={`${baseButtonClass} border-white/12 bg-white/8 text-white/78 hover:border-white/22 hover:bg-white/12`}
              aria-label={labels.language}
            >
              <div className="flex flex-col items-center leading-none">
                <Globe className="h-4 w-4" />
                <span className="mt-0.5 text-[8px] font-semibold uppercase tracking-[0.18em]">{locale}</span>
              </div>
            </button>

            <button
              type="button"
              onClick={handleAssistantOpen}
              className={`${baseButtonClass} border-cyan-300/45 bg-cyan-300/14 text-cyan-100 hover:bg-cyan-300/18`}
              aria-label={labels.assistant}
            >
              <MessageCircle className="h-4.5 w-4.5" />
            </button>

            <button
              type="button"
              onClick={toggleExpanded}
              className={`${baseButtonClass} border-white/12 bg-white/8 text-white/70 hover:border-white/22 hover:bg-white/12`}
              aria-label={labels.collapse}
            >
              <X className="h-4.5 w-4.5" />
            </button>
        </div>
      )}

      {!isExpanded && (
        <button
          type="button"
          onClick={toggleExpanded}
          className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-cyan-300/30 bg-[#07111f]/95 text-cyan-100 shadow-[0_18px_44px_rgba(0,0,0,0.36)] backdrop-blur-xl transition hover:-translate-y-0.5 hover:bg-[#0b1c31] sm:h-12 sm:w-12"
          aria-label={labels.open}
        >
          <SlidersHorizontal className="h-4.5 w-4.5" />
        </button>
      )}
    </div>
  );
}
