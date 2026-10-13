import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { BackgroundCategory } from '../../../i18n/data/background';
import { useSiteLocale } from '../../../i18n/locale-context';
import { getBackgroundTimelineItems } from '../../../i18n/localized-data';
import { useThemeMode } from '../../../hooks/useThemeMode';
import './background.css';

export function ExperienceEducation() {
  const { locale, copy } = useSiteLocale();
  const { isLightTheme } = useThemeMode();
  const reduceMotion = useReducedMotion();
  const items = getBackgroundTimelineItems(locale);
  const [filter, setFilter] = useState<'all' | BackgroundCategory>('all');
  const visibleItems = items.filter((item) => filter === 'all' || item.category === filter);
  const filters = [
    { value: 'all', label: copy.background.allFilter },
    { value: 'work', label: copy.background.experienceBadge },
    { value: 'education', label: copy.background.educationTitle },
  ] as const;

  return (
    <motion.div
      className="background-panel"
      data-theme={isLightTheme ? 'light' : 'dark'}
      aria-labelledby="background-heading"
      initial={reduceMotion ? false : { y: 8 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.25 }}
    >
      <header className="background-header">
        <div>
          <h2 id="background-heading">{copy.background.title}</h2>
          <p className="background-subtitle">{copy.background.timelineSubtitle}</p>
        </div>
        <div className="background-filters" role="group" aria-label={copy.background.filtersLabel}>
          {filters.map(({ value, label }) => (
            <button key={value} type="button" aria-pressed={filter === value} aria-controls="background-timeline" onClick={() => setFilter(value)}>
              {label}
            </button>
          ))}
        </div>
      </header>
      <ol id="background-timeline" className="background-timeline" aria-label={copy.background.title}>
        {visibleItems.map((item) => (
          <li className="background-entry" data-category={item.category} data-entry-id={item.id} key={item.id}>
            <p className="background-date">{item.date}</p>
            <div className="background-rail" aria-hidden="true">
              <span className="background-marker" />
            </div>
            <article className="background-content">
              <span className="background-category">
                {item.category === 'work' ? copy.background.experienceBadge : copy.background.educationTitle}
              </span>
              <h3 className="background-entry-title">{item.title}</h3>
              <p className="background-organization">{item.organization}</p>
              <p className="background-description">{item.description}</p>
            </article>
          </li>
        ))}
      </ol>
      {visibleItems.length === 0 && <p className="background-empty" role="status">{copy.background.empty}</p>}
    </motion.div>
  );
}
