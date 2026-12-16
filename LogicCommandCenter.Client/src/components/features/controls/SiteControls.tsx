import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ControlsContext } from './SiteControlDock';
import { languageNames, useSiteLocale } from '../../../i18n/locale-context';
import { useThemeMode, useThemePreferenceWriter } from '../../../hooks/useThemeMode';
import { readThemePreference } from '../../../lib/theme-preference';
import type { AssistantUiAction } from '../../../types/assistant';
import { isPortfolioPath, portfolioHref, portfolioLocale, portfolioLocales } from '../../../lib/portfolio-routing';
import { portfolioMetadata } from '../../../lib/portfolio-metadata';
import { preparePortfolioSections } from '../../../lib/portfolio-sections';
import { MascotLoader } from '../../mascot/MascotLoader';
import type { MascotChatState } from '../../mascot/types';

const ViniJrWidget = lazy(() => import('../assistant/ViniJrWidget').then(module => ({ default: module.ViniJrWidget })));

// On phones the software keyboard can shrink the visible viewport without
// changing the layout viewport used by position: fixed and media queries.
function useChatViewport(open: boolean) {
  const [viewport, setViewport] = useState({ height: 0, bottom: 0, compact: true });
  useLayoutEffect(() => {
    if (!open) return;
    const view = window.visualViewport;
    const measure = () => {
      const height = Math.round(view?.height ?? innerHeight);
      const bottom = Math.max(0, Math.round(innerHeight - height - (view?.offsetTop ?? 0)));
      const compact = innerWidth < 768 || height < 760;
      setViewport(current => current.height === height && current.bottom === bottom && current.compact === compact
        ? current : { height, bottom, compact });
    };
    measure();
    window.addEventListener('resize', measure);
    view?.addEventListener('resize', measure);
    view?.addEventListener('scroll', measure);
    return () => {
      window.removeEventListener('resize', measure);
      view?.removeEventListener('resize', measure);
      view?.removeEventListener('scroll', measure);
    };
  }, [open]);
  return viewport;
}

export function SiteControls({ children }: { children: ReactNode }) {
  const [mascotChat, setMascotChat] = useState<MascotChatState>({ busy: false, completed: 0 });
  const { locale, setLocale, copy } = useSiteLocale();
  const { themeMode } = useThemeMode();
  const { applyThemePreference } = useThemePreferenceWriter();
  // Conversation drafts can survive navigation. An open overlay never survives a reload.
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantLoaded, setAssistantLoaded] = useState(false);
  const viewport = useChatViewport(assistantOpen);
  const [mascotDebug] = useState(() => import.meta.env.VITE_APP_ENV === 'development' && typeof window !== 'undefined'
    && new URLSearchParams(location.search).get('mascotDebug') === '1');
  const [announcement, announce] = useState('');
  const setAssistantVisibility = useCallback((open: boolean) => {
    setAssistantOpen(open);
    if (open) setAssistantLoaded(true);
    else document.querySelector<HTMLElement>('[data-assistant-toggle]')?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const open = () => setAssistantVisibility(true);
    const close = () => setAssistantVisibility(false);
    const restore = (event: PageTransitionEvent) => { if (event.persisted) setAssistantOpen(false); };
    const escape = (event: KeyboardEvent) => {
      if (assistantOpen && event.key === 'Escape' && !event.defaultPrevented && !document.querySelector('dialog[open]')) close();
    };
    window.addEventListener('lcc:assistant-open', open);
    window.addEventListener('lcc:assistant-close', close);
    window.addEventListener('pageshow', restore);
    window.addEventListener('keydown', escape);
    return () => {
      window.removeEventListener('lcc:assistant-open', open);
      window.removeEventListener('lcc:assistant-close', close);
      window.removeEventListener('pageshow', restore);
      window.removeEventListener('keydown', escape);
    };
  }, [setAssistantVisibility, assistantOpen]);
  const { pathname } = useLocation();
  const previousPath = useRef(pathname);
  useEffect(() => {
    const previous = previousPath.current;
    previousPath.current = pathname;
    if (previous === pathname || window.location.hash) return;
    // A translated portfolio keeps its place. A new article starts at the title.
    if (!isPortfolioPath(previous) || !isPortfolioPath(pathname)) window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  const navigate = useNavigate();
  const pendingAction = useRef<AssistantUiAction | null>(null);
  const changeLocale = useCallback((next: typeof locale) => {
    setLocale(next);
    if (isPortfolioPath(pathname)) {
      const active = document.querySelector<HTMLElement>('.portfolio-page')?.dataset.activeSection;
      navigate(portfolioHref(next) + window.location.search + (active && active !== 'about' ? '#' + active : ''), { preventScrollReset: true });
    }
  }, [pathname, navigate, setLocale]);
  useEffect(() => {
    document.querySelectorAll('[data-portfolio-seo]').forEach(element => element.remove());
    if (!isPortfolioPath(pathname)) return;
    const { title, description, properties } = portfolioMetadata(locale);
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', description);
    for (const [property, value] of Object.entries(properties)) {
      const tag = document.createElement('meta');
      tag.dataset.portfolioSeo = '';
      tag.setAttribute('property', property);
      tag.content = value;
      document.head.appendChild(tag);
    }
    const add = (rel: string, path: string, language?: string) => {
      const link = document.createElement('link');
      link.dataset.portfolioSeo = '';
      link.rel = rel;
      link.href = `https://oleksandr-vinichenko.com${path}`;
      if (language) link.hreflang = language;
      document.head.appendChild(link);
    };
    add('canonical', portfolioHref(locale));
    for (const language of portfolioLocales) add('alternate', portfolioHref(language), language);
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
      if (!action || typeof action.type !== 'string') return;
      if (action.type.startsWith('scroll_to_')) setAssistantOpen(false);
      if (action.type === 'switch_language' && action.locale) {
        changeLocale(action.locale);
        announce(copy.toasts.languageDescription.replace('{language}', languageNames[action.locale]));
      } else if (action.type === 'set_theme' && action.mode) {
        applyThemePreference(action.mode);
        announce(action.mode === 'dark' ? copy.toasts.darkMode : copy.toasts.lightMode);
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

  return <ControlsContext.Provider value={{
    assistantOpen, onLocaleChange: changeLocale, onAssistantToggle: () => setAssistantVisibility(!assistantOpen),
    onNavigation: event => {
      // Hand focus to the menu or destination without clearing the conversation.
      if (event.button === 0 && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey) setAssistantOpen(false);
    },
  }}>
    {children}
    <span role="status" className="sr-only">{announcement}</span>
    <MascotLoader active={mascotDebug || (assistantOpen && !viewport.compact)}
      open={assistantOpen} chat={mascotChat} label={copy.assistant.mascotReact} />
    {assistantLoaded && <Suspense fallback={null}>
      <ViniJrWidget isOpen={assistantOpen} onOpenChange={setAssistantVisibility} showLauncher={false}
        viewport={viewport} inlineAvatar={!mascotDebug && viewport.compact}
        themeMode={themeMode} onMascotStateChange={setMascotChat} />
    </Suspense>}
  </ControlsContext.Provider>;
}
