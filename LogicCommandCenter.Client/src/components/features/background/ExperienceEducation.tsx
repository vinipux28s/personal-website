import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ChevronDown } from 'lucide-react';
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
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const toggleEntry = (id: string) => setExpandedIds((current) => {
    const next = new Set(current);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  });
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
              <svg className="background-branch" viewBox="0 0 64 64" preserveAspectRatio="none" fill="none">
                <path d={item.category === 'work' ? 'M0 0V12C0 32 48 16 48 40' : 'M0 0V16C0 32 28 22 28 40'} />
              </svg>
              <span className="background-marker" />
            </div>
            <article className="background-content">
              <span className="background-category">
                {item.category === 'work' ? copy.background.experienceBadge : copy.background.educationTitle}
              </span>
              <h3 className="background-entry-title">
                <button
                  className="background-disclosure"
                  type="button"
                  aria-expanded={expandedIds.has(item.id)}
                  aria-controls={`background-description-${item.id}`}
                  aria-label={`${expandedIds.has(item.id) ? copy.background.hideDetails : copy.background.showDetails}: ${item.title}`}
                  onClick={() => toggleEntry(item.id)}
                >
                  <span>{item.title}</span>
                  <ChevronDown className="background-chevron" size={18} aria-hidden="true" />
                </button>
              </h3>
              <p className="background-organization">{item.organization}</p>
              <div className="background-details" id={`background-description-${item.id}`} data-open={expandedIds.has(item.id)} aria-hidden={!expandedIds.has(item.id)} inert={!expandedIds.has(item.id)}>
                <div><p className="background-description">{item.description}</p></div>
              </div>
            </article>
          </li>
        ))}
      </ol>
      {visibleItems.length === 0 && <p className="background-empty" role="status">{copy.background.empty}</p>}
    </motion.div>
  );
}
