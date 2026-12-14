import { explorationSteps, requiredSteps, type ExplorationStep } from './exploration-registry';

export const EXPLORATION_KEY = 'lcc-exploration-v1';
type Progress = { version: 1; completed: ExplorationStep[]; muted: boolean; celebrated: boolean };
const empty = (): Progress => ({ version: 1, completed: [], muted: false, celebrated: false });
let state: Progress | undefined;
let started = false;
let batch: ExplorationStep[] = [];
let batchTimer: ReturnType<typeof setTimeout>;
let lastNotice = -Infinity;
let assistantIntent: { expected: string; expires: number } | undefined;
export let explorationOpen = false;
const validIds = new Set<string>(explorationSteps.map(step => step[0]));
function parse(raw: string | null): Progress {
  try {
    const saved = JSON.parse(raw ?? 'null');
    if (saved?.version !== 1 || !Array.isArray(saved.completed)) return empty();
    return { version: 1, completed: [...new Set<string>(saved.completed.filter((id: unknown) => typeof id === 'string' && validIds.has(id)))] as ExplorationStep[], muted: saved.muted === true, celebrated: saved.celebrated === true };
  } catch { return empty(); }
}
export function explorationProgress(): Progress {
  if (!state) { try { state = parse(localStorage.getItem(EXPLORATION_KEY)); } catch { state = empty(); } }
  return state;
}
function save() {
  try { localStorage.setItem(EXPLORATION_KEY, JSON.stringify(state)); } catch { /* In-memory progress remains usable. */ }
  window.dispatchEvent(new Event('lcc:exploration-change'));
}
export function explorationCount() {
  const completed = explorationProgress().completed;
  return { done: requiredSteps.filter(id => completed.includes(id)).length, total: requiredSteps.length };
}
export function setExplorationMuted(muted: boolean) { state = { ...explorationProgress(), muted }; save(); }
export function resetExploration() {
  clearTimeout(batchTimer); batch = [];
  state = { ...empty(), muted: explorationProgress().muted }; save();
}
export function setExplorationOpen(open: boolean) { explorationOpen = open; }
export function beginAssistantExploration(expected: string | undefined) {
  if (!expected || !validIds.has(expected)) return;
  assistantIntent = { expected, expires: Date.now() + 15000 };
  try { sessionStorage.setItem('lcc-exploration-assistant', JSON.stringify(assistantIntent)); } catch {}
}
export function recordExploration(id: ExplorationStep, silent = false) {
  if (typeof window === 'undefined' || !validIds.has(id)) return;
  try {
    let intent = assistantIntent;
    try { intent = JSON.parse(sessionStorage.getItem('lcc-exploration-assistant') ?? 'null') ?? intent; } catch {}
    if (intent?.expected === id && intent.expires > Date.now()) {
      assistantIntent = undefined;
      try { sessionStorage.removeItem('lcc-exploration-assistant'); } catch {}
      recordExploration('assistant.action');
    }
  } catch {}
  const progress = explorationProgress();
  if (progress.completed.includes(id)) return;
  // Merge other-tab additions before writing; storage events never generate rewards.
  try { progress.completed = [...new Set([...parse(localStorage.getItem(EXPLORATION_KEY)).completed, ...progress.completed])]; } catch {}
  if (progress.completed.includes(id)) return;
  progress.completed.push(id); save();
  if (silent || progress.muted || explorationOpen) return;
  batch.push(id); clearTimeout(batchTimer);
  batchTimer = setTimeout(async () => {
    const steps = batch; batch = [];
    if (!steps.length || explorationProgress().muted || explorationOpen || document.hidden || document.querySelector('dialog[open], [aria-modal="true"], [data-exploration-blocking]') || Date.now() - lastNotice < 10000) return;
    const count = explorationCount();
    const finished = count.done === count.total && !explorationProgress().celebrated;
    if (finished) { explorationProgress().celebrated = true; save(); }
    lastNotice = Date.now();
    try { sessionStorage.setItem('lcc-exploration-last-notice', String(lastNotice)); } catch {}
    const { notifyExploration } = await import('./exploration-panel');
    if (!explorationOpen && !explorationProgress().muted && !document.hidden && !document.querySelector('dialog[open], [aria-modal="true"], [data-exploration-blocking]')) notifyExploration(steps.at(-1)!, finished, steps.length);
  }, 750);
}
export async function openExploration(trigger?: HTMLElement, group?: string) {
  const { showExploration } = await import('./exploration-panel');
  showExploration(trigger, group);
}
export function initExploration() {
  if (started) return;
  started = true;
  try { lastNotice = Number(sessionStorage.getItem('lcc-exploration-last-notice')) || -Infinity; } catch {}
  window.addEventListener('storage', event => {
    if (event.key === EXPLORATION_KEY || event.key === null) { state = parse(event.newValue); window.dispatchEvent(new Event('lcc:exploration-change')); }
  });
  document.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return;
    const trigger = event.target.closest<HTMLElement>('[data-explore-trigger]');
    if (trigger) void openExploration(trigger);
    const link = event.target.closest<HTMLAnchorElement>('a[href]');
    if (!link) return;
    const url = new URL(link.href, location.href);
    if (url.origin === location.origin && url.pathname === '/cv.html') recordExploration('contact.cv');
    else if (url.hostname === 'cal.com') recordExploration('contact.schedule');
    else if (url.protocol === 'mailto:' || (['github.com', 'gitlab.com', 'www.linkedin.com', 'linkedin.com'].includes(url.hostname) && link.closest('#about, #contact, [data-assistant-action-link]'))) recordExploration('contact.social');
  });
  let timer: ReturnType<typeof setTimeout>;
  let interacted = false;
  let initialAbout = true;
  const markInput = () => { interacted = true; };
  document.addEventListener('pointerdown', markInput, { once: true, passive: true });
  document.addEventListener('keydown', markInput, { once: true });
  document.addEventListener('wheel', markInput, { once: true, passive: true });
  document.addEventListener('touchmove', markInput, { once: true, passive: true });
  const observeSection = () => {
    clearTimeout(timer);
    const page = document.querySelector<HTMLElement>('.portfolio-page');
    const active = page?.dataset.activeSection;
    if (!page || !active || document.hidden || !validIds.has(`sections.${active}`)) return;
    timer = setTimeout(() => {
      if (!document.hidden && page.isConnected && page.dataset.activeSection === active) {
        recordExploration(`sections.${active}` as ExplorationStep, !interacted || (active === 'about' && initialAbout));
        initialAbout = false;
      }
    }, 2000);
  };
  window.addEventListener('lcc:section-change', observeSection);
  window.addEventListener('lcc:portfolio-ready', observeSection);
  document.addEventListener('visibilitychange', observeSection);
  observeSection();
  const updateTriggers = () => {
    // React owns its trigger text, including still-hydrating Suspense content.
    if (!document.documentElement?.hasAttribute('data-portfolio-native')) return;
    const { done, total } = explorationCount();
    document.querySelectorAll<HTMLElement>('[data-explore-progress]').forEach(el => {
      el.textContent = done === total ? '✓' : `${done}/${total}`;
      const trigger = el.closest<HTMLElement>('[data-explore-trigger]');
      if (trigger) {
        trigger.dataset.exploreComplete = String(done === total);
        const labelText = trigger.querySelector('.explore-trigger-label')?.textContent ?? el.previousElementSibling?.textContent ?? '';
        trigger.setAttribute('aria-label', `${labelText} ${done === total ? '✓ ' : ''}${done}/${total}`);
      }
    });
  };
  let glassLoading = false;
  const enhanceNativeTriggers = () => {
    if (glassLoading || !document.documentElement?.hasAttribute('data-portfolio-native')) return;
    const triggers = [...document.querySelectorAll<HTMLElement>('[data-explore-trigger]')].filter(el => !el.dataset.liquidGlass);
    if (!triggers.length) return;
    glassLoading = true;
    void import('./liquid-glass').then(({ attachLiquidGlass }) => {
      triggers.forEach(trigger => {
        if (trigger.isConnected) {
          attachLiquidGlass(trigger, {
            material: 'clear',
            refraction: 16,
            dispersion: 0.14,
            blur: 0.8,
            interactive: true,
            elastic: true,
          });
        }
      });
    }).catch(() => { glassLoading = false; });
  };
  const scheduleGlass = () => {
    if (!document.documentElement) return;
    if ('requestIdleCallback' in window) (window as Window & { requestIdleCallback: (cb: () => void, opt?: { timeout: number }) => void }).requestIdleCallback(enhanceNativeTriggers, { timeout: 1800 });
    else setTimeout(enhanceNativeTriggers, 250);
  };
  document.addEventListener('pointerenter', event => {
    if (event.target instanceof Element && event.target.closest('[data-explore-trigger]')) enhanceNativeTriggers();
  }, { capture: true, passive: true });
  window.addEventListener('lcc:portfolio-ready', scheduleGlass, { once: true });
  scheduleGlass();
  window.addEventListener('lcc:exploration-change', updateTriggers);
  window.addEventListener('lcc:locale-change', updateTriggers);
  window.addEventListener('pageshow', event => {
    if (event.persisted) {
      try { state = parse(localStorage.getItem(EXPLORATION_KEY)); } catch {}
      window.dispatchEvent(new Event('lcc:exploration-change'));
    } else updateTriggers();
  });
  updateTriggers();
}
