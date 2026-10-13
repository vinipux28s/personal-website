import { useSiteLocale } from './locale-context';

// Small shared-shell copy keeps the full blog/editor dictionary off the home route.
const translations = {
  en: ["Loading…", "Blog", "Recent articles and engineering notes.", "Latest activity", "Recent posts are unavailable.", "No published articles yet"],
  bg: ["Зареждане…", "Блог", "Последни статии и бележки за разработка.", "Последна активност", "Последните статии не са достъпни в момента.", "Все още няма публикувани статии"],
  de: ["Laden…", "Blog", "Aktuelle Artikel und Entwicklungsnotizen.", "Neueste Aktivitäten", "Aktuelle Artikel sind gerade nicht verfügbar.", "Noch keine veröffentlichten Artikel"],
  uk: ["Завантаження…", "Блог", "Останні статті та нотатки про розробку.", "Остання активність", "Останні статті зараз недоступні.", "Ще немає опублікованих статей"],
  ru: ["Загрузка…", "Блог", "Последние статьи и заметки о разработке.", "Последняя активность", "Последние статьи сейчас недоступны.", "Пока нет опубликованных статей"],
};

export function useInterfaceCopy() {
  const { locale } = useSiteLocale();
  const t = (text: string) => translations[locale][translations.en.indexOf(text)] ?? text;
  const intlLocale = { en: 'en-US', bg: 'bg-BG', de: 'de-DE', uk: 'uk-UA', ru: 'ru-RU' }[locale];
  return { t, intlLocale };
}
