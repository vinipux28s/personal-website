import { useSiteLocale } from '../../../i18n/locale-context';
import { getBackgroundItems, type BackgroundCategory } from '../../../i18n/data/background';
import './background.css';

export type ExperienceProps = { category: BackgroundCategory; setCategory: (value: BackgroundCategory) => void };

export function ExperienceEducation({ category, setCategory }: ExperienceProps) {
  const { locale, copy: { background } } = useSiteLocale();
  const groups = {
    work: getBackgroundItems(locale, 'work'),
    education: getBackgroundItems(locale, 'education'),
  };
  return <>
    <header className="background-header">
      <h2 id="background-heading" data-section-heading tabIndex={-1}>{background.title}</h2>
      <div role="group" aria-label={background.filtersLabel} className="background-filters">
        {(['work', 'education'] as const).map(key =>
          <button type="button" key={key} aria-pressed={key === category} aria-controls="background-list" onClick={() => setCategory(key)}>
            {key === 'work' ? background.experienceBadge : background.educationTitle} <span>{groups[key].length}</span>
          </button>)}
      </div>
    </header>
    <ol className="background-list" id="background-list">
      {groups[category].map(item => <li data-entry={item.id} key={item.id}>
        <div className="work-period">
          <span>{item.date}</span>
          {item.context && <span className="work-context">{item.context}</span>}
        </div>
        <div className="work-description">
          <h3>{item.title} <i aria-hidden="true">· </i><span>{item.organization}</span></h3>
          <ul>{item.details.map(line => <li key={line}>{line}</li>)}</ul>
        </div>
      </li>)}
    </ol>
  </>;
}
