import { useSyncExternalStore } from 'react';
import { useSiteLocale } from '../../i18n/locale-context';
import { exploreLabels, requiredSteps } from '../../lib/exploration-registry';
import { explorationCount, openExploration } from '../../lib/exploration';
import './exploration-trigger.css';

function subscribeToProgress(update: () => void) {
  window.addEventListener('lcc:exploration-change', update);
  return () => window.removeEventListener('lcc:exploration-change', update);
}
const completedCount = () => explorationCount().done;
const serverCount = () => 0;

export function ExploreTrigger() {
  const { locale } = useSiteLocale();
  const done = useSyncExternalStore(subscribeToProgress, completedCount, serverCount);
  const total = requiredSteps.length;
  return <button type="button" className="explore-trigger" data-explore-trigger data-explore-complete={done === total}
    aria-label={`${exploreLabels[locale]} ${done === total ? '✓ ' : ''}${done}/${total}`} aria-haspopup="dialog" aria-expanded="false"
    onClick={event => { event.stopPropagation(); void openExploration(event.currentTarget); }}>
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m3 6 2 2 4-4M12 6h9M3 12l2 2 4-4m3 2h9M3 18l2 2 4-4m3 2h9" /></svg>
    <span>{exploreLabels[locale]}</span>{' '}<span data-explore-progress aria-hidden="true">{done === total ? '✓' : `${done}/${total}`}</span>
  </button>;
}
