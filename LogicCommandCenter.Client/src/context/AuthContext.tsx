import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiConfig } from '../api/config';
import { AuthModal, type AuthMode } from '../components/features/auth/AuthModal';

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
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('auth_token'));
  const [isLoading, setIsLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthMode>('login');

  useEffect(() => {
    // Check for token in URL (callback)
    const urlParams = new URLSearchParams(window.location.search);
    const urlToken = urlParams.get('token');

    if (urlToken) {
      setToken(urlToken);
      localStorage.setItem('auth_token', urlToken);
      const targetPath = window.location.pathname.startsWith('/auth/callback') ? '/' : window.location.pathname;
      window.history.replaceState({}, document.title, targetPath);
    }
  }, []);

  useEffect(() => {
    const fetchUser = async () => {
      if (!token) {
        setUser(null);
        setIsLoading(false);
        return;
      }

      try {
        const response = await fetch(`${apiConfig.baseUrl}/api/auth/me`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (response.ok) {
          const userData = await response.json();
          setUser({
            id: userData.id,
            name: userData.name,
            email: userData.email,
            avatarUrl: userData.avatarUrl ?? userData.AvatarUrl ?? '',
            isAdmin: Boolean(userData.isAdmin ?? userData.IsAdmin),
          });
        } else {
          // Token invalid
          logout();
        }
      } catch (error) {
        console.error('Failed to fetch user', error);
        logout();
      } finally {
        setIsLoading(false);
      }
    };

    fetchUser();
  }, [token]);

  const login = useCallback((provider: 'github' | 'google') => {
    const returnUrl = `${window.location.pathname}${window.location.search}`;
    window.location.href = `${apiConfig.baseUrl}/api/auth/login/${provider}?returnUrl=${encodeURIComponent(returnUrl)}`;
  }, []);

  const openAuthModal = useCallback((mode: AuthMode = 'login') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('auth_token');
  }, []);

  return (
    <AuthContext.Provider value={{ user, isLoading, login, openAuthModal, logout, token }}>
      {children}
      <AuthModal
        open={authModalOpen}
        mode={authModalMode}
        onModeChange={setAuthModalMode}
        onClose={() => setAuthModalOpen(false)}
        onProvider={login}
      />
    </AuthContext.Provider>
  );
};
