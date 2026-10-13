import type { SiteLocale } from '../../../i18n/site-copy';

export function formatMonth(value: string, locale: SiteLocale): string {
  if (value.length === 4) return value;
  const [year, month] = value.split('-').map(Number);
  return new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(Date.UTC(year, month - 1, 1)));
}

export function formatDuration(start: string | undefined, end: string, locale: SiteLocale): string | null {
  if (!start || start.length !== 7 || end.length !== 7) return null;
  const [startYear, startMonth] = start.split('-').map(Number);
  const [endYear, endMonth] = end.split('-').map(Number);
  const months = (endYear - startYear) * 12 + endMonth - startMonth;
  if (months <= 0) return null;
  return new Intl.NumberFormat(locale, { style: 'unit', unit: 'month', unitDisplay: 'short' }).format(months);
}
