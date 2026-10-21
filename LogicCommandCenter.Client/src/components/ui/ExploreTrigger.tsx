import { useEffect } from 'react';
import { useSiteLocale } from '../../i18n/locale-context';
import { exploreLabels, requiredSteps } from '../../lib/exploration-registry';
import { openExploration } from '../../lib/exploration';
import './exploration-trigger.css';

export function ExploreTrigger() {
  const { locale } = useSiteLocale();
  useEffect(() => { window.dispatchEvent(new Event('lcc:exploration-change')); }, []);
  return <button type="button" className="explore-trigger" data-explore-trigger aria-haspopup="dialog" aria-expanded="false"
    onClick={event => { event.stopPropagation(); void openExploration(event.currentTarget); }}>
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m3 6 2 2 4-4M12 6h9M3 12l2 2 4-4m3 2h9M3 18l2 2 4-4m3 2h9" /></svg>
    <span>{exploreLabels[locale]}</span><span data-explore-progress aria-hidden="true">0/{requiredSteps.length}</span>
  </button>;
}
