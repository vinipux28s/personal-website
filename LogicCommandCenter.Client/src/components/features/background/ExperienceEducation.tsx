import { motion, useReducedMotion } from 'motion/react';
import { useSiteLocale } from '../../../i18n/locale-context';
import { getBackgroundTimelineItems } from '../../../i18n/localized-data';
import { useThemeMode } from '../../../hooks/useThemeMode';
import './background.css';

export function ExperienceEducation() {
  const { locale, copy } = useSiteLocale();
  const { isLightTheme } = useThemeMode();
  const reduceMotion = useReducedMotion();
  const items = getBackgroundTimelineItems(locale);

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
        <h2 id="background-heading">{copy.background.title}</h2>
      </header>
      <ol className="background-timeline" aria-label={copy.background.title}>
        {items.map((item) => (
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
    </motion.div>
  );
}
