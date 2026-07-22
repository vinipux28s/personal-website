import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getCvHref, getSiteCopy, languageNames, siteLocales, type SiteCopy, type SiteLocale } from './site-copy';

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

  const storedLocale = window.localStorage.getItem('lcc-locale');
  return storedLocale === 'bg' || storedLocale === 'de' || storedLocale === 'uk' || storedLocale === 'ru' || storedLocale === 'en'
    ? storedLocale
    : 'en';
};

export function SiteLocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<SiteLocale>(readStoredLocale);
  const copy = useMemo(() => getSiteCopy(locale), [locale]);

  const setLocale = useCallback((nextLocale: SiteLocale) => {
    if (!siteLocales.includes(nextLocale)) {
      return;
    }

    setLocaleState(nextLocale);
    document.documentElement.lang = nextLocale;
    window.localStorage.setItem('lcc-locale', nextLocale);
    window.dispatchEvent(new CustomEvent('lcc:locale-change', { detail: { locale: nextLocale } }));
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    window.localStorage.setItem('lcc-locale', locale);
  }, [locale]);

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
