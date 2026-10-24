import { recordExploration } from '../lib/exploration';
import React, { createContext, lazy, Suspense, startTransition, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { apiConfig } from '../api/config';
import type { AuthMode } from '../components/features/auth/AuthModal';
import { useSiteLocale } from '../i18n/locale-context';
import { portfolioHref } from '../lib/portfolio-routing';
import { normalizeOwnerAvatar } from '../types/guestbook';

const AuthModal = lazy(() => import('../components/features/auth/AuthModal').then(module => ({ default: module.AuthModal })));

interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl: string;
  isAdmin: boolean;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (provider: 'github' | 'google') => void;
  /** Opens the OAuth login/signup modal instead of redirecting immediately. */
  openAuthModal: (mode?: AuthMode) => void;
  logout: () => void;
  token: string | null;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isLoading: true,
  login: () => {},
  openAuthModal: () => {},
  logout: () => {},
  token: null,
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { locale } = useSiteLocale();
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const restoringToken = useRef(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalLoaded, setAuthModalLoaded] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthMode>('login');

  useEffect(() => {
    // Check for token in URL (callback)
    const urlParams = new URLSearchParams(window.location.search);
    const urlToken = urlParams.get('token');
    if (!urlToken) {
      try {
        const saved = localStorage.getItem('auth_token');
        restoringToken.current = Boolean(saved);
        startTransition(() => setToken(saved));
      } catch {}
    }

    if (urlToken) {
      restoringToken.current = true;
      startTransition(() => setToken(urlToken));
      try { localStorage.setItem('auth_token', urlToken); } catch {}
      const targetPath = window.location.pathname.startsWith('/auth/callback') ? portfolioHref(locale) : window.location.pathname;
      const cleaned = new URL(window.location.href);
      cleaned.searchParams.delete('token');
      window.history.replaceState(window.history.state, document.title, targetPath + cleaned.search + cleaned.hash);
      // Keep BrowserRouter and its homepage controls in sync after OAuth cleanup.
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const fetchUser = async () => {
      if (!token) {
        if (restoringToken.current) return;
        startTransition(() => { setUser(null); setIsLoading(false); });
        return;
      }

      restoringToken.current = false;
      setIsLoading(true);

      try {
        const response = await fetch(`${apiConfig.baseUrl}/api/auth/me`, {
          signal: controller.signal,
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (response.ok) {
          const userData = await response.json();
          if (controller.signal.aborted) return;
          recordExploration('community.signin', true);
          startTransition(() => setUser(normalizeOwnerAvatar({
            id: userData.id,
            name: userData.name,
            email: userData.email,
            avatarUrl: userData.avatarUrl ?? userData.AvatarUrl ?? '',
            isAdmin: Boolean(userData.isAdmin ?? userData.IsAdmin),
          })));
        } else {
          // Token invalid
          logout();
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error('Failed to fetch user', error);
        logout();
      } finally {
        if (!controller.signal.aborted) startTransition(() => setIsLoading(false));
      }
    };

    fetchUser();
    return () => controller.abort();
  }, [token]);

  const login = useCallback((provider: 'github' | 'google') => {
    const returnUrl = `${window.location.pathname}${window.location.search}`;
    window.location.href = `${apiConfig.baseUrl}/api/auth/login/${provider}?returnUrl=${encodeURIComponent(returnUrl)}`;
  }, []);

  const openAuthModal = useCallback((mode: AuthMode = 'login') => {
    setAuthModalLoaded(true);
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    try { localStorage.removeItem('auth_token'); } catch {}
  }, []);

  const value = useMemo(() => ({ user, isLoading, login, openAuthModal, logout, token }),
    [user, isLoading, login, openAuthModal, logout, token]);
  return (
    <AuthContext.Provider value={value}>
      {children}
      {authModalLoaded && <Suspense fallback={null}><AuthModal
        open={authModalOpen}
        mode={authModalMode}
        onModeChange={setAuthModalMode}
        onClose={() => setAuthModalOpen(false)}
        onProvider={login}
      /></Suspense>}
    </AuthContext.Provider>
  );
};
