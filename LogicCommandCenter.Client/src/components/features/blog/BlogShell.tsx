import { ControlsContext, SiteControlDock } from '../controls/SiteControlDock';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ArrowLeft, Eye, LogIn, LogOut, PenSquare } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { useBlogAuth, useBlogView } from './BlogViewContext';
import { useThemeMode } from '../../../hooks/useThemeMode';
import { useLiquidGlassRef } from '../../../hooks/useLiquidGlass';
import { useBlogCopy } from '../../../i18n/blog-copy';
import { useContext, useEffect, type ReactNode } from 'react';
import './blog-layout.css';
import { portfolioHref } from '../../../lib/portfolio-routing';

const sectionContainerClass = 'mx-auto w-full max-w-[1080px] px-5 sm:px-8 lg:px-9';

export function useBlogTheme() {
  const { themeMode, isLightTheme: isLight } = useThemeMode();
  return {
    themeMode,
    isLight,
    pageBg: isLight ? '#f7fafc' : '#0a0a0f',
    pageFg: isLight ? '#0f172a' : '#ffffff',
    border: isLight ? 'border-slate-200/80' : 'border-white/10',
    card: isLight
      ? 'border-slate-200/80 bg-white text-slate-950'
      : 'border-white/10 bg-[#111116] text-white',
    muted: isLight ? 'text-slate-600' : 'text-gray-400',
    quiet: isLight ? 'text-slate-600' : 'text-gray-400',
    heading: isLight ? 'text-slate-950' : 'text-white',
    chip: isLight ? 'border-slate-200 bg-white/75 text-slate-700' : 'border-white/10 bg-white/5 text-gray-300',
    ghost: isLight
      ? 'border-slate-200 bg-slate-950/[0.03] text-slate-800 hover:bg-slate-950/[0.06]'
      : 'border-white/10 bg-white/5 text-white hover:bg-white/10',
  };
}

export function BlogShell({
  children,
  title,
  description,
  actions,
  wide = false,
  className = '',
}: {
  children: ReactNode;
  title?: string;
  description?: string;
  actions?: ReactNode;
  wide?: boolean;
  className?: string;
}) {
  const theme = useBlogTheme();
  const controls = useContext(ControlsContext);
  const { user, openAuthModal, logout } = useBlogAuth();
  const { user: admin } = useAuth();
  const { visitorView, setVisitorView } = useBlogView();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { t, locale } = useBlogCopy();
  const pageTitle = title || t('Blog');
  const summary = description || t('Practical notes on .NET, React, operations, and the bits I keep relearning.');
  useEffect(() => {
    document.title = pageTitle + ' · Oleksandr Vinichenko';
    document.querySelector('meta[name="description"]')?.setAttribute('content', summary);
  }, [pageTitle, summary]);
  const pillGlass = { material: 'clear' as const, refraction: 14, dispersion: 0.12, blur: 0.8, interactive: true, elastic: true };
  const portfolioGlassRef = useLiquidGlassRef<HTMLAnchorElement>(pillGlass);
  const visitorGlassRef = useLiquidGlassRef<HTMLButtonElement>(pillGlass, Boolean(admin?.isAdmin));
  const editorGlassRef = useLiquidGlassRef<HTMLAnchorElement>(pillGlass, Boolean(user?.isAdmin));
  const authGlassRef = useLiquidGlassRef<HTMLButtonElement>(pillGlass);

  return (
    <div
      className="blog-shell min-h-screen transition-colors duration-300"
      data-theme={theme.themeMode}
      style={{
        fontFamily: 'Inter, Geist, -apple-system, BlinkMacSystemFont, sans-serif',
        backgroundColor: theme.pageBg,
        color: theme.pageFg,
      }}
    >
      <Toaster position="bottom-left" theme={theme.themeMode} />
      <header className={`blog-shell-header sticky top-0 z-30 border-b backdrop-blur-xl ${theme.border}`} style={{ backgroundColor: theme.isLight ? 'rgba(247,250,252,0.9)' : 'rgba(10,10,15,0.9)' }}>
        <nav className="blog-shell-nav" data-admin={Boolean(admin?.isAdmin)} aria-label={t('Blog')}>
          <div className="blog-shell-nav-brand">
            <Link
              ref={portfolioGlassRef}
              to={portfolioHref(locale)}
              onClick={controls?.onNavigation}
              aria-label={t('Portfolio')}
              className="blog-nav-link liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="blog-portfolio-label">{t('Portfolio')}</span>
            </Link>
            <Link to="/blog" onClick={controls?.onNavigation} aria-label={"OV. " + t('Writing') + ' · ' + t('Blog home')} title={title} className={`blog-wordmark ${theme.heading}`}>
              <span>OV<span className="text-[#0070f3]">.</span></span>
              <span className={`blog-wordmark-label ${theme.quiet}`}>{t('Writing')}</span>
            </Link>
          </div>
          <SiteControlDock />
          <div className="blog-shell-nav-actions">
            {admin?.isAdmin && (
              <button
                ref={visitorGlassRef}
                type="button"
                aria-pressed={visitorView}
                onClick={() => {
                  setVisitorView(!visitorView);
                  if (pathname.startsWith('/blog/admin')) navigate('/blog');
                }}
                className="blog-nav-link liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium"
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                {t(visitorView ? 'Return to admin view' : 'View as visitor')}
              </button>
            )}
            {actions}
            {user?.isAdmin && (
              <Link
                ref={editorGlassRef}
                to="/blog/admin"
                className="blog-nav-link liquid-glass-pill liquid-glass-pill-accent inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold"
              >
                <PenSquare className="h-3.5 w-3.5" />
                {t('Editor')}
              </Link>
            )}
            {!user ? (
              <button
                ref={authGlassRef}
                type="button"
                aria-label={t('Sign in')}
                onClick={() => openAuthModal('login')}
                className="blog-nav-link liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span className="blog-auth-label">{t('Sign in')}</span>
              </button>
            ) : (
              <button
                ref={authGlassRef}
                type="button"
                aria-label={t('Sign out')}
                onClick={logout}
                className="blog-nav-link liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="blog-auth-label">{t('Sign out')}</span>
              </button>
            )}
          </div>
        </nav>
      </header>
      <main className={`${wide ? 'blog-wide-container' : `${sectionContainerClass} py-8 sm:py-14`} ${className}`}>{children}</main>
    </div>
  );
}

export { sectionContainerClass };
