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
      <ol id="background-timeline" className="background-timeline" role="list" aria-label={copy.background.title}>
        {visibleItems.map((item) => (
          <li className="background-entry" data-category={item.category} data-entry-id={item.id} data-expanded={expandedIds.has(item.id)} key={item.id}>
            <button
              className="background-disclosure"
              type="button"
              aria-expanded={expandedIds.has(item.id)}
              aria-controls={`background-description-${item.id}`}
              aria-label={`${expandedIds.has(item.id) ? copy.background.hideDetails : copy.background.showDetails}: ${item.title}`}
              aria-describedby={`background-date-${item.id} background-metadata-${item.id} background-skills-${item.id}`}
              onClick={() => toggleEntry(item.id)}
            >
              <span className="background-date" id={`background-date-${item.id}`}>{item.date}</span>
              <span className="background-rail" aria-hidden="true">
                <span className="background-branch" />
                <span className="background-marker" />
              </span>
              <span className="background-content">
                <span className="background-summary">
                  <span className="background-entry-title">{item.title}</span>
                  <span className="background-metadata" id={`background-metadata-${item.id}`}>
                    <span className="background-organization">{item.organization}</span>
                    <span className="background-category">{item.category === 'work' ? copy.background.experienceBadge : copy.background.educationTitle}</span>
                    {item.focus && <span className="background-focus">{item.focus}</span>}
                  </span>
                </span>
                <span className="background-skills" id={`background-skills-${item.id}`}>
                  {item.skills.map((skill) => <span className="background-skill" key={skill}>{skill}</span>)}
                </span>
                <ChevronDown className="background-chevron" size={18} aria-hidden="true" />
              </span>
            </button>
            <div className="background-details" id={`background-description-${item.id}`} data-open={expandedIds.has(item.id)} aria-hidden={!expandedIds.has(item.id)} inert={!expandedIds.has(item.id)}>
              <div><p className="background-description">{item.description}</p></div>
            </div>
          </li>
        ))}
      </ol>
      {visibleItems.length === 0 && <p className="background-empty" role="status">{copy.background.empty}</p>}
    </motion.div>
  );
}
