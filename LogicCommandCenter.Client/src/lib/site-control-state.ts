export const SITE_CONTROL_STATE_KEY = 'lcc-site-controls';

interface SiteControlState {
  expanded: boolean;
  assistantOpen: boolean;
}

export function readSiteControlState(): SiteControlState {
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(SITE_CONTROL_STATE_KEY) ?? 'null');
    return { expanded: saved?.expanded === true, assistantOpen: saved?.assistantOpen === true };
  } catch {
    return { expanded: false, assistantOpen: false };
  }
}

export function writeSiteControlState(change: Partial<SiteControlState>): void {
  try {
    window.sessionStorage.setItem(SITE_CONTROL_STATE_KEY, JSON.stringify({ ...readSiteControlState(), ...change }));
  } catch { /* Keep the controls usable when tab storage is unavailable. */ }
}
