import { ExploreTrigger } from '../../ui/ExploreTrigger';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, LogIn, LogOut, PenSquare } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { useBlogAuth, useBlogView } from './BlogViewContext';
import { useThemeMode } from '../../../hooks/useThemeMode';
import { useBlogCopy } from '../../../i18n/blog-copy';
import type { ReactNode } from 'react';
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
    quiet: isLight ? 'text-slate-500' : 'text-gray-500',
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
  actions,
  wide = false,
  className = '',
}: {
  children: ReactNode;
  title?: string;
  actions?: ReactNode;
  wide?: boolean;
  className?: string;
}) {
  const theme = useBlogTheme();
  const { user, openAuthModal, logout } = useBlogAuth();
  const { user: admin } = useAuth();
  const { visitorView, setVisitorView } = useBlogView();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { t, locale } = useBlogCopy();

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
      <header className={`blog-shell-header sticky top-0 z-30 border-b backdrop-blur-xl ${theme.border}`} style={{ backgroundColor: theme.isLight ? 'rgba(247,250,252,0.9)' : 'rgba(10,10,15,0.9)' }}>
        <nav className="blog-shell-nav" aria-label={t('Blog')}>
          <div className="blog-shell-nav-brand">
            <a
              href={portfolioHref(locale)}
              className={`blog-nav-link inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${theme.ghost}`}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t('Portfolio')}
            </a>
            <Link to="/blog" aria-label={t('Blog home')} title={title} className={`blog-wordmark ${theme.heading}`}>
              <span>OV<span className="text-[#0070f3]">.</span></span>
              <span className={`blog-wordmark-label ${theme.quiet}`}>{t('Writing')}</span>
            </Link>
          </div>
          <div className="blog-shell-nav-explore"><ExploreTrigger /></div>
          <div className="blog-shell-nav-actions">
            {admin?.isAdmin && (
              <button
                type="button"
                aria-pressed={visitorView}
                onClick={() => {
                  setVisitorView(!visitorView);
                  if (pathname.startsWith('/blog/admin')) navigate('/blog');
                }}
                className={`blog-nav-link inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${theme.ghost}`}
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                {t(visitorView ? 'Return to admin view' : 'View as visitor')}
              </button>
            )}
            {actions}
            {user?.isAdmin && (
              <Link
                to="/blog/admin"
                className="blog-nav-link inline-flex items-center gap-1.5 rounded-full bg-[#0070f3] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0060d3]"
              >
                <PenSquare className="h-3.5 w-3.5" />
                {t('Editor')}
              </Link>
            )}
            {!user ? (
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className={`blog-nav-link inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${theme.ghost}`}
              >
                <LogIn className="h-3.5 w-3.5" />
                {t('Sign in')}
              </button>
            ) : (
              <button
                type="button"
                onClick={logout}
                className={`blog-nav-link inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${theme.ghost}`}
              >
                <LogOut className="h-3.5 w-3.5" />
                {t('Sign out')}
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
