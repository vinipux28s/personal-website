import { recordExploration } from '../../../lib/exploration';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { SiteControlDock } from './SiteControlDock';
import { languageNames, useSiteLocale } from '../../../i18n/locale-context';
import { useThemeMode, useThemePreferenceWriter } from '../../../hooks/useThemeMode';
import { getNextThemePreference, readThemePreference } from '../../../lib/theme-preference';
import type { AssistantUiAction } from '../../../types/assistant';
import { isPortfolioPath, portfolioHref, portfolioLocale } from '../../../lib/portfolio-routing';
import { preparePortfolioSections } from '../../../lib/portfolio-sections';
import { readSiteControlState, writeSiteControlState } from '../../../lib/site-control-state';
import { useHydrated } from '../../../lib/render-state';

const ViniJrWidget = lazy(() => import('../assistant/ViniJrWidget').then(module => ({ default: module.ViniJrWidget })));
const MascotOverlay = lazy(() => import('../../mascot/MascotOverlay').then(module => ({ default: module.MascotOverlay })));

export function SiteControls() {
  const hydrated = useHydrated();
  const { locale, setLocale, copy } = useSiteLocale();
  const { themeMode } = useThemeMode();
  const { applyThemePreference } = useThemePreferenceWriter();
  const [assistantOpen, setAssistantOpen] = useState(() => hydrated && readSiteControlState().assistantOpen);
  const [assistantLoaded, setAssistantLoaded] = useState(() => hydrated && readSiteControlState().assistantOpen);
  const [mascotLoaded, setMascotLoaded] = useState(false);
  useEffect(() => {
    const open = readSiteControlState().assistantOpen;
    setAssistantOpen(open);
    if (open) setAssistantLoaded(true);
  }, []);
  useEffect(() => {
    const open = () => { writeSiteControlState({ assistantOpen: true }); setAssistantOpen(true); setAssistantLoaded(true); };
    const close = () => { writeSiteControlState({ assistantOpen: false }); setAssistantOpen(false); };
    window.addEventListener('lcc:assistant-open', open);
    window.addEventListener('lcc:assistant-close', close);
    return () => {
      window.removeEventListener('lcc:assistant-open', open);
      window.removeEventListener('lcc:assistant-close', close);
    };
  }, []);
  useEffect(() => {
    if (mascotLoaded) return;
    if (assistantOpen || new URLSearchParams(window.location.search).get('mascotDebug') === '1') {
      setMascotLoaded(true);
      return;
    }
    const win = window as Window & {
      requestIdleCallback?: (callback: IdleRequestCallback, options?: IdleRequestOptions) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    let cancelled = false;
    let idleId: number | undefined;
    let timeoutId: number | undefined;
    const loadMascot = () => {
      if (!cancelled) setMascotLoaded(true);
    };
    if (typeof win.requestIdleCallback === 'function') {
      idleId = win.requestIdleCallback(loadMascot, { timeout: 1500 });
    } else {
      timeoutId = window.setTimeout(loadMascot, 1500);
    }
    return () => {
      cancelled = true;
      if (idleId !== undefined && typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(idleId);
      }
      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
    };
  }, [assistantOpen, mascotLoaded]);
  const setAssistantVisibility = useCallback((open: boolean) => {
    writeSiteControlState({ assistantOpen: open });
    setAssistantOpen(open);
    if (open) setAssistantLoaded(true);
  }, []);
  useEffect(() => {
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) setAssistantVisibility(readSiteControlState().assistantOpen);
    };
    window.addEventListener('pageshow', restore);
    return () => window.removeEventListener('pageshow', restore);
  }, [setAssistantVisibility]);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const pendingAction = useRef<AssistantUiAction | null>(null);
  const changeLocale = useCallback((next: typeof locale) => {
    setLocale(next);
    if (next !== locale) recordExploration('controls.language');
    if (isPortfolioPath(pathname)) {
      const active = document.querySelector<HTMLElement>('.portfolio-page')?.dataset.activeSection;
      navigate(portfolioHref(next) + window.location.search + (active && active !== 'about' ? '#' + active : ''), { preventScrollReset: true });
    }
  }, [pathname, navigate, setLocale]);
  useEffect(() => {
    document.querySelectorAll('[data-portfolio-seo]').forEach(element => element.remove());
    if (!isPortfolioPath(pathname)) return;
    const add = (rel: string, path: string, language?: string) => {
      const link = document.createElement('link');
      link.dataset.portfolioSeo = '';
      link.rel = rel;
      link.href = `https://oleksandr-vinichenko.xyz${path}`;
      if (language) link.hreflang = language;
      document.head.appendChild(link);
    };
    add('canonical', portfolioHref(locale));
    for (const language of ['en', 'bg', 'de', 'uk', 'ru'] as const) add('alternate', portfolioHref(language), language);
    add('alternate', '/en/', 'x-default');
  }, [pathname, locale]);
  useEffect(() => {
    const explicit = portfolioLocale(pathname);
    // Restore locale on actual route/history changes. A locale update can paint
    // before Router commits its transition; the previous path must not undo it.
    if (explicit) setLocale(explicit);
  }, [pathname, setLocale]);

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
      if (cancelled || !isPortfolioPath(pathname) || !pendingAction.current || !document.querySelector('.portfolio-page')) return;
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
        changeLocale(action.locale);
        toast(copy.toasts.languageUpdated, { description: copy.toasts.languageDescription.replace('{language}', languageNames[action.locale]) });
      } else if (action.type === 'set_theme' && action.mode) {
        const changed = readThemePreference() !== action.mode;
        applyThemePreference(action.mode);
        if (changed) recordExploration('controls.theme');
        toast(action.mode === 'dark' ? copy.toasts.darkMode : copy.toasts.lightMode);
      } else if (!isPortfolioPath(pathname)) {
        pendingAction.current = action;
        preparePortfolioSections().then(() => navigate(portfolioHref(locale)));
      }
    };
    window.addEventListener('lcc:assistant-action', onAction);
    return () => {
      cancelled = true;
      window.removeEventListener('lcc:assistant-action', onAction);
      window.removeEventListener('lcc:portfolio-ready', flushPendingAction);
    };
  }, [pathname, navigate, changeLocale, copy.toasts]);

  return <>
    {assistantLoaded && <Suspense fallback={null}><ViniJrWidget isOpen={assistantOpen} onOpenChange={setAssistantVisibility} showLauncher={false} themeMode={themeMode} /></Suspense>}
    {mascotLoaded && <Suspense fallback={null}><MascotOverlay /></Suspense>}
    <SiteControlDock locale={locale} resolvedTheme={themeMode} isAssistantOpen={assistantOpen}
      onLocaleChange={changeLocale} onThemeCycle={() => { applyThemePreference(getNextThemePreference(readThemePreference())); recordExploration('controls.theme'); }}
      onAssistantToggle={() => setAssistantVisibility(!assistantOpen)} labels={copy.controls} />
  </>;
}
