import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { SiteControlDock } from './SiteControlDock';
import { ViniJrWidget } from '../assistant/ViniJrWidget';
import { languageNames, useSiteLocale } from '../../../i18n/locale-context';
import { useThemeMode, useThemePreferenceWriter } from '../../../hooks/useThemeMode';
import { getNextThemePreference, readThemePreference } from '../../../lib/theme-preference';
import type { AssistantUiAction } from '../../../types/assistant';

export function SiteControls() {
  const { locale, setLocale, copy } = useSiteLocale();
  const { themePreference, themeMode } = useThemeMode();
  const { applyThemePreference } = useThemePreferenceWriter();
  const [assistantOpen, setAssistantOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const pendingAction = useRef<AssistantUiAction | null>(null);

  useEffect(() => {
    const sync = () => applyThemePreference(readThemePreference());
    const media = window.matchMedia('(prefers-color-scheme: light)');
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    let timer: number | undefined;
    if (pathname === '/' && pendingAction.current) {
      const action = pendingAction.current;
      pendingAction.current = null;
      timer = window.setTimeout(() => window.dispatchEvent(new CustomEvent('lcc:assistant-action', { detail: action })), 150);
    }
    const onAction = (event: Event) => {
      const action = (event as CustomEvent<AssistantUiAction>).detail;
      if (!action) return;
      if (action.type === 'switch_language' && action.locale) {
        setLocale(action.locale);
        toast(copy.toasts.languageUpdated, { description: copy.toasts.languageDescription.replace('{language}', languageNames[action.locale]) });
      } else if (action.type === 'set_theme' && action.mode) {
        applyThemePreference(action.mode);
        toast(action.mode === 'dark' ? copy.toasts.darkMode : copy.toasts.lightMode);
      } else if (pathname !== '/') {
        pendingAction.current = action;
        navigate('/');
      }
    };
    window.addEventListener('lcc:assistant-action', onAction);
    return () => { window.removeEventListener('lcc:assistant-action', onAction); window.clearTimeout(timer); };
  }, [pathname, navigate, setLocale, copy.toasts]);

  return <>
    <ViniJrWidget isOpen={assistantOpen} onOpenChange={setAssistantOpen} showLauncher={false} themeMode={themeMode} />
    <SiteControlDock locale={locale} themePreference={themePreference} resolvedTheme={themeMode} isAssistantOpen={assistantOpen}
      onLocaleChange={setLocale} onThemeCycle={() => applyThemePreference(getNextThemePreference(themePreference))}
      onAssistantToggle={() => setAssistantOpen(open => !open)} labels={copy.controls} />
  </>;
}
