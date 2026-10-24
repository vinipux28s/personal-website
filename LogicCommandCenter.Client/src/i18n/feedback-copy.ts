import type { SiteLocale } from './site-copy';

// Supplemental states for the shared portfolio feedback surface.
const states = {
  en: ['Search feedback…', 'No feedback yet', 'Found a bug or have an idea? Start the conversation.', 'Feedback could not be loaded.', 'Try again', 'Loading feedback…', 'by'],
  bg: ['Търси отзиви…', 'Все още няма отзиви', 'Откри бъг или имаш идея? Започни разговор.', 'Отзивите не можаха да бъдат заредени.', 'Опитай отново', 'Зареждане на отзивите…', 'от'],
  de: ['Feedback suchen…', 'Noch kein Feedback', 'Einen Fehler entdeckt oder eine Idee? Starte ein Gespräch.', 'Feedback konnte nicht geladen werden.', 'Erneut versuchen', 'Feedback wird geladen…', 'von'],
  uk: ['Шукати відгуки…', 'Відгуків ще немає', 'Знайшли помилку чи маєте ідею? Почніть розмову.', 'Не вдалося завантажити відгуки.', 'Спробувати знову', 'Завантаження відгуків…', 'від'],
  ru: ['Искать отзывы…', 'Отзывов пока нет', 'Нашли ошибку или есть идея? Начните разговор.', 'Не удалось загрузить отзывы.', 'Попробовать снова', 'Загрузка отзывов…', 'от'],
} satisfies Record<SiteLocale, string[]>;

export function feedbackCopy(locale: SiteLocale) {
  const [search, empty, emptyHint, error, retry, loading, by] = states[locale];
  return { search, empty, emptyHint, error, retry, loading, by };
}
