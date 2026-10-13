import { Plus } from 'lucide-react';
import type { BackgroundTimelineItem } from '../../../i18n/data/background';
import type { SiteLocale } from '../../../i18n/site-copy';
import type { ExtendedSiteCopy } from '../../../i18n/sections';
import { formatDuration, formatMonth } from './timeline-format';

export function TimelineEntry({ entry, open, onToggle, isLast, locale, copy }: {
  entry: BackgroundTimelineItem;
  open: boolean;
  onToggle: () => void;
  isLast: boolean;
  locale: SiteLocale;
  copy: ExtendedSiteCopy['background'];
}) {
  const panelId = `background-description-${entry.id}`;
  const buttonId = `background-trigger-${entry.id}`;
  const duration = formatDuration(entry.startDate, entry.endDate, locale);
  return (
    <article className="background-entry" data-entry-id={entry.id} data-category={entry.category} data-expanded={open} data-last={isLast}>
      <div className="background-date" id={`background-date-${entry.id}`}>
        {entry.startDate ? <>
          <span className="background-date-start">{formatMonth(entry.startDate, locale)}</span>
          <span>{formatMonth(entry.endDate, locale)}</span>
          {duration && <span className="background-duration">{duration}</span>}
        </> : <span className="background-date-start">{entry.date}</span>}
      </div>
      <div className="background-rail" aria-hidden="true"><span className="background-marker" /></div>
      <div className="background-content">
        <div className="background-entry-card">
          <span className="background-card-highlight" aria-hidden="true" />
          <h3>
            <button id={buttonId} className="background-disclosure" type="button" aria-expanded={open} aria-controls={panelId}
              aria-label={`${open ? copy.hideDetails : copy.showDetails}: ${entry.title}`} aria-describedby={`background-date-${entry.id}`} onClick={onToggle}>
              <span className="background-summary">
                <span className="background-metadata">
                  <span className="background-category">{entry.category === 'work' ? copy.experienceBadge : copy.educationShort}</span>
                  <span className="background-mobile-date">{entry.date}</span>
                </span>
                <span className="background-entry-title">{entry.title}</span>
                <span className="background-organization">{entry.organization}{entry.focus && <><span aria-hidden="true" className="background-separator">/</span><span className="background-focus">{entry.focus}</span></>}</span>
                <span className="background-entry-summary">{entry.summary}</span>
              </span>
              <span aria-hidden="true" className="background-toggle"><Plus className="background-plus" size={14} strokeWidth={1.5} /></span>
            </button>
          </h3>
          <div id={panelId} className="background-details" role="region" aria-labelledby={buttonId} data-open={open} aria-hidden={!open} inert={!open}>
            <div>
              <div className="background-details-divider" />
              <ul className="background-detail-list">
                {entry.details.map((detail, index) => <li key={detail}><span className="background-detail-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span><span>{detail}</span></li>)}
              </ul>
            </div>
          </div>
          <ul className="background-skills" id={`background-skills-${entry.id}`} aria-label={copy.skillsLabel}>
            {entry.skills.map((skill) => <li className="background-skill" key={skill}>{skill}</li>)}
          </ul>
        </div>
      </div>
    </article>
  );
}
