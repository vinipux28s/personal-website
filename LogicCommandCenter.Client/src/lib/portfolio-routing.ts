import type { SiteLocale } from '../i18n/site-copy';

export const portfolioLocales: SiteLocale[] = ['en', 'bg', 'de', 'uk', 'ru'];
export function portfolioLocale(path: string): SiteLocale | undefined {
  const match = /^\/(en|bg|de|uk|ru)\/?$/.exec(path);
  return match?.[1] as SiteLocale | undefined;
}
export function isPortfolioPath(path: string) {
  return path === '/' || Boolean(portfolioLocale(path));
}
export function portfolioHref(locale: SiteLocale) { return `/${locale}/`; }

export function storedLocale(): SiteLocale {
  try {
    const value = localStorage.getItem('lcc-locale');
    if (portfolioLocales.includes(value as SiteLocale)) return value as SiteLocale;
  } catch { /* Storage can be blocked; the public default remains English. */ }
  return 'en';
}
