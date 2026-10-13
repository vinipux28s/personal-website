import { useState } from 'react';
import { useSiteLocale } from '../../../i18n/locale-context';
import { getBackgroundTimelineItems } from '../../../i18n/localized-data';
import { useThemeMode } from '../../../hooks/useThemeMode';
import { TimelineEntry } from './TimelineEntry';
import { TimelineFilter, type TimelineFilterValue } from './TimelineFilter';
import './background.css';

export function ExperienceEducation() {
  const { locale, copy } = useSiteLocale();
  const { isLightTheme } = useThemeMode();
  const items = getBackgroundTimelineItems(locale);
  const [filter, setFilter] = useState<TimelineFilterValue>('all');
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);
  const workCount = items.filter((entry) => entry.category === 'work').length;
  const educationCount = items.length - workCount;
  const visible = filter === 'all' ? items : items.filter((entry) => entry.category === filter);

  return (
    <section className="background-panel" data-theme={isLightTheme ? 'light' : 'dark'} aria-labelledby="background-heading">
      <header className="background-header">
        <div>
          <p className="background-eyebrow"><span>02</span><span aria-hidden="true" className="background-eyebrow-rule" />{copy.background.trajectory}</p>
          <h2 id="background-heading">{copy.background.title.split(/(&)/).map((part, index) => part === '&' ? <span key={index}>{part}</span> : part)}</h2>
          <dl className="background-counts">
            <div><span className="background-count-work" aria-hidden="true" /><dt>{copy.background.experienceBadge}</dt><dd>{workCount}</dd></div>
            <div><span className="background-count-education" aria-hidden="true" /><dt>{copy.background.educationTitle}</dt><dd>{educationCount}</dd></div>
          </dl>
        </div>
        <TimelineFilter value={filter} onChange={setFilter} label={copy.background.filtersLabel} options={[
          { value: 'all', label: copy.background.allFilter, count: items.length },
          { value: 'work', label: copy.background.experienceBadge, count: workCount },
          { value: 'education', label: copy.background.educationTitle, count: educationCount },
        ]} />
      </header>
      <ol key={filter} id="background-timeline" className="background-timeline" role="list" aria-live="polite" aria-label={copy.background.title}>
        {visible.map((entry, index) => <li className="background-list-item" key={entry.id} style={{ animationDelay: `${index * 60}ms` }}>
          <TimelineEntry entry={entry} open={openId === entry.id} onToggle={() => setOpenId((id) => id === entry.id ? null : entry.id)} isLast={index === visible.length - 1} locale={locale} copy={copy.background} />
        </li>)}
      </ol>
      {visible.length === 0 && <p className="background-empty" role="status">{copy.background.empty}</p>}
    </section>
  );
}
