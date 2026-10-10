import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { SiteControlDock } from './SiteControlDock';
import { languageNames, useSiteLocale } from '../../../i18n/locale-context';
import { useThemeMode, useThemePreferenceWriter } from '../../../hooks/useThemeMode';
import { getNextThemePreference, readThemePreference } from '../../../lib/theme-preference';
import type { AssistantUiAction } from '../../../types/assistant';

const ViniJrWidget = lazy(() => import('../assistant/ViniJrWidget').then(module => ({ default: module.ViniJrWidget })));

export function SiteControls() {
  const { locale, setLocale, copy } = useSiteLocale();
  const { themePreference, themeMode } = useThemeMode();
  const { applyThemePreference } = useThemePreferenceWriter();
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantLoaded, setAssistantLoaded] = useState(false);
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
    let cancelled = false;
    const flushPendingAction = () => {
      if (cancelled || pathname !== '/' || !pendingAction.current || !document.querySelector('.portfolio-page')) return;
      const action = pendingAction.current;
      pendingAction.current = null;
      window.dispatchEvent(new CustomEvent('lcc:assistant-action', { detail: action }));
    };
    window.addEventListener('lcc:portfolio-ready', flushPendingAction);
    queueMicrotask(flushPendingAction);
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
    return () => {
      cancelled = true;
      window.removeEventListener('lcc:assistant-action', onAction);
      window.removeEventListener('lcc:portfolio-ready', flushPendingAction);
    };
  }, [pathname, navigate, setLocale, copy.toasts]);

  return <>
    {assistantLoaded && <Suspense fallback={null}><ViniJrWidget isOpen={assistantOpen} onOpenChange={setAssistantOpen} showLauncher={false} themeMode={themeMode} /></Suspense>}
    <SiteControlDock locale={locale} themePreference={themePreference} resolvedTheme={themeMode} isAssistantOpen={assistantOpen}
      onLocaleChange={setLocale} onThemeCycle={() => applyThemePreference(getNextThemePreference(themePreference))}
      onAssistantToggle={() => { setAssistantLoaded(true); setAssistantOpen(open => !open); }} labels={copy.controls} />
  </>;
}
