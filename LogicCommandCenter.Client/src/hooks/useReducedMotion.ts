import { useSyncExternalStore } from 'react';

let media: MediaQueryList | undefined;
const query = () => media ??= window.matchMedia('(prefers-reduced-motion: reduce)');
const snapshot = () => query().matches;
const serverSnapshot = () => false;
const subscribe = (notify: () => void) => {
  const preference = query();
  preference.addEventListener('change', notify);
  return () => preference.removeEventListener('change', notify);
};

// Motion 12.23's hook snapshots the preference only at mount. Keep portfolio
// effects reactive while matching the server's first render during hydration.
export function useReducedMotion() {
  return useSyncExternalStore(subscribe, snapshot, serverSnapshot);
}
