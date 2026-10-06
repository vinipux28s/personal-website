import { Link } from 'react-router-dom';
import { ArrowLeft, LogIn, LogOut, PenSquare } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import {
  applyResolvedThemeToDocument,
  readSystemThemeMode,
  readThemePreference,
  resolveThemeMode,
  type ResolvedThemeMode,
} from '../../../lib/theme-preference';
import { useEffect, useState, type ReactNode } from 'react';
import './blog-layout.css';

const sectionContainerClass = 'mx-auto w-full max-w-[1080px] px-5 sm:px-8 lg:px-9';

export function useBlogTheme() {
  const [themeMode, setThemeMode] = useState<ResolvedThemeMode>(() =>
    resolveThemeMode(readThemePreference(), readSystemThemeMode()),
  );

  useEffect(() => {
    const preference = readThemePreference();
    const resolved = resolveThemeMode(preference, readSystemThemeMode());
    setThemeMode(resolved);
    applyResolvedThemeToDocument(resolved, preference);

    const onTheme = (event: Event) => {
      const detail = (event as CustomEvent<{ themeMode: ResolvedThemeMode }>).detail;
      if (detail?.themeMode) {
        setThemeMode(detail.themeMode);
      }
    };
    window.addEventListener('lcc:theme-change', onTheme);
    return () => window.removeEventListener('lcc:theme-change', onTheme);
  }, []);

  const isLight = themeMode === 'light';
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
}: {
  children: ReactNode;
  title?: string;
  actions?: ReactNode;
  wide?: boolean;
}) {
  const theme = useBlogTheme();
  const { user, openAuthModal, logout } = useAuth();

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
      <header className={`sticky top-0 z-30 border-b backdrop-blur-xl ${theme.border}`} style={{ backgroundColor: theme.isLight ? 'rgba(247,250,252,0.85)' : 'rgba(10,10,15,0.85)' }}>
        <div className="blog-shell-nav flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${theme.ghost}`}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Portfolio
            </Link>
            <Link to="/blog" aria-label="Blog home" title={title} className={`blog-wordmark ${theme.heading}`}>
              <span>OV<span className="text-[#0070f3]">.</span></span>
              <span className={`blog-wordmark-label ${theme.quiet}`}>Writing</span>
            </Link>
          </div>
          <div className="flex items-center gap-2">
            {actions}
            {user?.isAdmin && (
              <Link
                to="/blog/admin"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0070f3] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0060d3]"
              >
                <PenSquare className="h-3.5 w-3.5" />
                Editor
              </Link>
            )}
            {!user ? (
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${theme.ghost}`}
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign in
              </button>
            ) : (
              <button
                type="button"
                onClick={logout}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${theme.ghost}`}
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            )}
          </div>
        </div>
      </header>
      <main className={wide ? 'blog-wide-container' : `${sectionContainerClass} py-8 sm:py-14`}>{children}</main>
    </div>
  );
}

export { sectionContainerClass };
