import { lazy, Suspense, useMemo, useState } from 'react';
import { ArrowRight, Award, ChevronDown, ChevronUp, Medal, Search, Trophy } from 'lucide-react';
import { useSiteLocale } from '../../../i18n/locale-context';
import { getAchievementCategoryLabel, getAchievementScopeLabel, getAchievementsData } from '../../../i18n/localized-data';
import { achievementCategories, achievementSpotlightIds, compareAchievements } from './achievement-data';
import './achievements.css';

const ShowcaseDetailModal = lazy(() => import('../showcase/ShowcaseDetailModal').then(module => ({ default: module.ShowcaseDetailModal })));
const icons = [Medal, Trophy, Award];

export function AchievementVault() {
  const { locale, copy: { vault, hero } } = useSiteLocale();
  const awards = useMemo(() => getAchievementsData(locale), [locale]);
  const [selectedId, select] = useState<string>();
  const [expanded, setExpanded] = useState(false);
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const selected = awards.find(item => item.id === selectedId);
  const highlights = achievementSpotlightIds.map(id => awards.find(item => item.id === id)!);
  const labels = [vault.secondPlace, vault.firstPlace, 'CEFR C2'];
  const query = search.trim().toLocaleLowerCase(locale);
  const results = expanded ? awards.filter(item =>
    (!category || category === item.category) &&
    (!query || [item.title, item.description, item.yearLabel, item.issuer, getAchievementCategoryLabel(locale, item.category),
      ...item.tags, ...item.bullets ?? []].join(' ').toLocaleLowerCase(locale).includes(query))
  ).sort(compareAchievements) : awards.filter(item => item.featured && !highlights.includes(item));

  return <>
    <header className="award-heading">
      <h2 id="achievements-heading" data-section-heading tabIndex={-1}>{hero.awards}</h2>
      <button className="portfolio-button" type="button" aria-controls="award-results" aria-expanded={expanded}
        onClick={() => { setExpanded(!expanded); setCategory(''); setSearch(''); }}>
        {expanded ? hero.lessAwards : hero.moreAwards + ' (' + awards.length + ')'}
        {expanded ? <ChevronUp aria-hidden="true" size={16} /> : <ChevronDown aria-hidden="true" size={16} />}
      </button>
    </header>
    <div id="award-results">
      {expanded ? <div className="award-filters">
        <label><Search size={16} aria-hidden="true" />
          <input type="search" aria-label={vault.searchPlaceholder} placeholder={vault.searchPlaceholder}
            value={search} onChange={event => setSearch(event.currentTarget.value)} />
        </label>
        <select value={category} aria-label={vault.columnCategory} onChange={event => setCategory(event.currentTarget.value)}>
          <option value="">{vault.all}</option>
          {achievementCategories.map(key => <option key={key} value={key}>{getAchievementCategoryLabel(locale, key)}</option>)}
        </select>
      </div> : <ul className="award-highlights">
        {highlights.map((item, index) => {
          const Icon = icons[index];
          return <li key={item.id}>
            <button type="button" aria-haspopup="dialog" data-award={item.id} onClick={() => select(item.id)}>
              <span className="award-rank"><Icon aria-hidden="true" size={21} />{labels[index]}</span>
              <strong>{vault.spotlights[index].title}</strong>
              <span className="award-summary">{vault.spotlights[index].description}</span>
              <span className="award-details">{vault.viewDetails}<ArrowRight size={16} aria-hidden="true" /></span>
            </button>
          </li>;
        })}
      </ul>}
      {results.length ? <ul className="award-list">
        {results.map(item => <li key={item.id}>
          <button type="button" aria-haspopup="dialog" data-award={item.id} onClick={() => select(item.id)}>
            <span>{item.yearLabel}</span>
            <strong>{item.title}</strong>
            <span>{getAchievementCategoryLabel(locale, item.category)} · {getAchievementScopeLabel(locale, item.scope)}</span>
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        </li>)}
      </ul> : <p role="status">{vault.empty}</p>}
    </div>
    {selected && <Suspense fallback={null}><ShowcaseDetailModal key={selected.id} item={selected}
      icon={icons[highlights.indexOf(selected)] ?? Award} onClose={() => select(undefined)}
      descriptionTitle={vault.context} bulletsTitle={vault.notes} tagsTitle={vault.tags} primaryLinkLabel={vault.open}
    /></Suspense>}
  </>;
}
