import { useSiteLocale } from './locale-context';

// Small shared-shell copy keeps the full blog/editor dictionary off the home route.
const translations = {
  en: ["Loading…", "Blog", "Skip to content"],
  bg: ["Зареждане…", "Блог", "Към съдържанието"],
  de: ["Laden…", "Blog", "Zum Inhalt springen"],
  uk: ["Завантаження…", "Блог", "Перейти до вмісту"],
  ru: ["Загрузка…", "Блог", "Перейти к содержимому"],
};

export function useInterfaceCopy() {
  const { locale } = useSiteLocale();
  const t = (text: string) => translations[locale][translations.en.indexOf(text)] ?? text;
  const intlLocale = { en: 'en-US', bg: 'bg-BG', de: 'de-DE', uk: 'uk-UA', ru: 'ru-RU' }[locale];
  return { t, intlLocale };
}
