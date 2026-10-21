import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getCvHref, getSiteCopy, languageNames, siteLocales, type SiteCopy, type SiteLocale } from './site-copy';
import { portfolioLocale, storedLocale } from '../lib/portfolio-routing';

interface SiteLocaleContextValue {
  locale: SiteLocale;
  setLocale: (locale: SiteLocale) => void;
  copy: SiteCopy;
  getCvHref: () => string;
}

const SiteLocaleContext = createContext<SiteLocaleContextValue | null>(null);

const readStoredLocale = (): SiteLocale => {
  if (typeof window === 'undefined') {
    return 'en';
  }

  return portfolioLocale(window.location.pathname) ?? storedLocale();
};

export function SiteLocaleProvider({ children, initialLocale }: { children: ReactNode; initialLocale?: SiteLocale }) {
  const [locale, setLocaleState] = useState<SiteLocale>(() => initialLocale ?? readStoredLocale());
  const copy = useMemo(() => getSiteCopy(locale), [locale]);

  const setLocale = useCallback((nextLocale: SiteLocale) => {
    if (!siteLocales.includes(nextLocale)) {
      return;
    }

    setLocaleState(nextLocale);
    document.documentElement.lang = nextLocale;
    try { window.localStorage.setItem('lcc-locale', nextLocale); } catch {}
    window.dispatchEvent(new CustomEvent('lcc:locale-change', { detail: { locale: nextLocale } }));
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    try { window.localStorage.setItem('lcc-locale', locale); } catch {}
  }, [locale]);

  useEffect(() => {
    const sync = (event: Event) => {
      const next = (event as CustomEvent<{ locale: SiteLocale }>).detail?.locale;
      if (siteLocales.includes(next)) setLocaleState(next);
    };
    window.addEventListener('lcc:locale-change', sync);
    return () => window.removeEventListener('lcc:locale-change', sync);
  }, []);

  const value = useMemo(
    () => ({
      locale,
      setLocale,
      copy,
      getCvHref: () => getCvHref(locale),
    }),
    [copy, locale, setLocale],
  );

  return <SiteLocaleContext.Provider value={value}>{children}</SiteLocaleContext.Provider>;
}

export function useSiteLocale() {
  const context = useContext(SiteLocaleContext);
  if (!context) {
    throw new Error('useSiteLocale must be used within SiteLocaleProvider');
  }

  return context;
}

export { languageNames, siteLocales, type SiteLocale };
