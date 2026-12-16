import { createContext, useContext, type MouseEvent } from 'react';
import { ChevronDown, Globe, MessageCircle, Moon, Sun } from 'lucide-react';
import { siteLocales, useSiteLocale, type SiteLocale } from '../../../i18n/locale-context';
import { useThemeMode, useThemePreferenceWriter } from '../../../hooks/useThemeMode';
import { getNextThemePreference, readThemePreference } from '../../../lib/theme-preference';

export const ControlsContext = createContext<{
  assistantOpen: boolean;
  onLocaleChange: (locale: SiteLocale) => void;
  onAssistantToggle: () => void;
  onNavigation: (event: MouseEvent) => void;
} | null>(null);

const nativeNames: Record<SiteLocale, string> = {
  en: 'English', bg: 'Български', de: 'Deutsch', uk: 'Українська', ru: 'Русский',
};

export function SiteControlDock() {
  const { locale, copy } = useSiteLocale();
  const { themeMode } = useThemeMode();
  const { applyThemePreference } = useThemePreferenceWriter();
  const controls = useContext(ControlsContext);
  if (!controls) return null;
  const { assistantOpen, onLocaleChange, onAssistantToggle } = controls;

  return (
    <div role="group" aria-label={copy.controls.open} data-site-controls>
      <button type="button" aria-label={themeMode === 'light' ? copy.controls.themeDark : copy.controls.themeLight}
        data-theme-toggle onClick={() => applyThemePreference(getNextThemePreference(readThemePreference()))}>
        <Moon className="theme-light-icon" aria-hidden="true" size={18} />
        <Sun className="theme-dark-icon" aria-hidden="true" size={18} />
      </button>
      <label className="language-control">
        <Globe aria-hidden="true" size={15} /><span aria-hidden="true">{locale.toUpperCase()}</span>
        <ChevronDown aria-hidden="true" size={13} />
        <select data-locale-toggle aria-label={copy.controls.language} value={locale}
          onChange={event => onLocaleChange(event.currentTarget.value as SiteLocale)}>
          {siteLocales.map(code => <option key={code} value={code} lang={code}>{nativeNames[code]}</option>)}
        </select>
      </label>
      <button type="button" aria-label={assistantOpen ? copy.assistant.close : copy.controls.assistant}
        aria-expanded={assistantOpen} aria-controls={assistantOpen ? 'assistant-panel' : undefined}
        data-assistant-toggle onClick={onAssistantToggle}>
        <MessageCircle aria-hidden="true" size={18} />
      </button>
    </div>
  );
}
