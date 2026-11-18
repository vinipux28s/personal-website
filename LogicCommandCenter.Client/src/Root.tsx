import { initExploration } from './lib/exploration';
import { lazy, Suspense, StrictMode, useContext, useEffect, type ReactNode } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { useInterfaceCopy } from './i18n/interface-copy';
import { portfolioLocales, portfolioHref } from './lib/portfolio-routing';
import { AuthProvider } from './context/AuthContext';
import { SiteLocaleProvider, useSiteLocale } from './i18n/locale-context';
import { BlogViewProvider } from './components/features/blog/BlogViewContext';
import { SiteControls } from './components/features/controls/SiteControls';
import { Toaster } from 'sonner';
import { useThemeMode } from './hooks/useThemeMode';
import { RenderStateContext, type RenderState } from './lib/render-state';
import { PortfolioSectionsContext, type PortfolioSections } from './lib/portfolio-sections';

function ThemeToaster() {
  const { themeMode } = useThemeMode();
  return <Toaster position="bottom-left" theme={themeMode} />;
}
export function Providers({ state, children, sections }: { state: RenderState | null; children: ReactNode; sections?: PortfolioSections }) {
  const defaults = useContext(PortfolioSectionsContext);
  return <StrictMode><RenderStateContext.Provider value={state}>
    <SiteLocaleProvider initialLocale={state?.locale}><AuthProvider>
      <PortfolioSectionsContext.Provider value={sections ?? defaults}>{children}</PortfolioSectionsContext.Provider>
    </AuthProvider></SiteLocaleProvider>
  </RenderStateContext.Provider></StrictMode>;
}
export function Shell({ children }: { children: ReactNode }) {
  useEffect(() => {
    const boot = (window as any).__portfolioBoot;
    // Allow all child effects to install their handlers before replaying intent.
    const ready = setTimeout(() => {
      if (boot) {
        boot.ready = true;
        for (const target of boot.clicks.splice(0)) if (target.isConnected) target.click();
      }
      document.documentElement.dataset.hydrated = 'true';
    }, 0);
    return () => clearTimeout(ready);
  }, []);
  useEffect(() => { initExploration(); }, []);
  return <BlogViewProvider><ThemeToaster /><SiteControls />{children}</BlogViewProvider>;
}

const BlogIndexPage = lazy(() => import('./components/features/blog/BlogIndexPage').then(module => ({ default: module.BlogIndexPage })))
const BlogPostPage = lazy(() => import('./components/features/blog/BlogPostPage').then(module => ({ default: module.BlogPostPage })))
const BlogAdminPage = lazy(() => import('./components/features/blog/BlogAdminPage').then(module => ({ default: module.BlogAdminPage })))


function LegacyIssueRedirect() {
  const { locale } = useSiteLocale();
  const { pathname, search } = useLocation();
  useEffect(() => {
    const query = new URLSearchParams(search);
    const target = pathname.split('/')[2];
    if (target === 'new') query.set('compose', 'feedback');
    else if (target && /^\d+$/.test(target)) query.set('issue', target);
    window.location.replace(`${portfolioHref(locale)}${query.size ? `?${query}` : ''}#contact`);
  }, [locale, pathname, search]);
  return <RouteLoading />;
}

function RouteLoading() {
  const { themeMode } = useThemeMode()
  const { t } = useInterfaceCopy()
  return <div role="status" className="grid min-h-screen place-items-center" style={{ backgroundColor: themeMode === 'light' ? '#f7fafc' : '#0a0a0f', color: themeMode === 'light' ? '#64748b' : '#9ca3af' }}>{t('Loading…')}</div>
}

export function ApplicationRoutes({ Portfolio }: { Portfolio: React.ComponentType }) {
  return (
    <>
      <Suspense fallback={<RouteLoading />}>
      <Routes>
        <Route path="/" element={<Portfolio />} />
        {portfolioLocales.map(locale => <Route key={locale} path={`/${locale}/`} element={<Portfolio />} />)}
        <Route path="/auth/callback" element={<Portfolio />} />
        <Route path="/issues/*" element={<LegacyIssueRedirect />} />
        <Route path="/blog" element={<BlogIndexPage />} />
        <Route path="/blog/admin" element={<BlogAdminPage />} />
        <Route path="/blog/admin/:id" element={<BlogAdminPage />} />
        <Route path="/blog/:slug" element={<BlogPostPage />} />
      </Routes>
      </Suspense>
    </>
  )
}
