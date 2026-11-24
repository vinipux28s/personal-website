import { recordExploration } from '../../../lib/exploration';
import { useState } from 'react';
import { useSiteLocale } from '../../../i18n/locale-context';
import { getBackgroundTimelineItems } from '../../../i18n/localized-data';
import Timeline, { type TimelineExperience } from '../../ui/timeline-01';
import { TimelineFilter, type TimelineFilterValue } from './TimelineFilter';
import './background.css';

export function ExperienceEducation() {
  const { locale, copy } = useSiteLocale();
  const items = getBackgroundTimelineItems(locale);
  const [filter, setFilter] = useState<TimelineFilterValue>('all');
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);
  const workCount = items.filter((entry) => entry.category === 'work').length;
  const educationCount = items.length - workCount;
  const visible = filter === 'all' ? items : items.filter((entry) => entry.category === filter);
  const experiences: TimelineExperience[] = visible.map((entry) => ({
    id: entry.id,
    title: entry.title,
    company: entry.organization,
    period: entry.date,
    description: entry.summary,
    technologies: entry.skills,
    category: entry.category,
    details: entry.details,
  }));

  return (
    <section className="background-panel" aria-labelledby="background-heading">
      <header className="background-header">
        <div>
          <p className="background-eyebrow"><span>02</span><span aria-hidden="true" className="background-eyebrow-rule" />{copy.background.trajectory}</p>
          <h2 id="background-heading" data-section-heading tabIndex={-1}>{copy.background.title.split(/(&)/).map((part, index) => part === '&' ? <span key={index}>{part}</span> : part)}</h2>
          <dl className="background-counts">
            <div><span className="background-count-work" aria-hidden="true" /><dt>{copy.background.experienceBadge}</dt><dd>{workCount}</dd></div>
            <div><span className="background-count-education" aria-hidden="true" /><dt>{copy.background.educationTitle}</dt><dd>{educationCount}</dd></div>
          </dl>
        </div>
        <TimelineFilter value={filter} onChange={value => { if (value !== filter) { setFilter(value); recordExploration('background.filter'); } }} label={copy.background.filtersLabel} options={[
          { value: 'all', label: copy.background.allFilter, count: items.length },
          { value: 'work', label: copy.background.experienceBadge, count: workCount },
          { value: 'education', label: copy.background.educationTitle, count: educationCount },
        ]} />
      </header>
      <Timeline
        ariaLabel={copy.background.title}
        experiences={experiences}
        id="background-timeline"
        onToggle={(id) => { if (openId !== id) recordExploration('background.open'); setOpenId(current => current === id ? null : id); }}
        onReveal={id => setOpenId(id)}
        openId={openId}
        scrollHint={copy.background.scrollHint}
      />
      {visible.length === 0 && <p className="background-empty" role="status">{copy.background.empty}</p>}
    </section>
  );
}
