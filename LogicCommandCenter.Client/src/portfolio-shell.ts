import { initExploration, openExploration, recordExploration } from './lib/exploration';
import { afterPaint, whenIdle, yieldToMain } from './lib/task-scheduler';
import { observeScrollProgress } from './lib/scroll-progress';
import { observePortfolioNavigation, portfolioSectionIds } from './lib/portfolio-navigation';
import { portfolioHref, portfolioLocale, portfolioLocales } from './lib/portfolio-routing';
import { capturePortfolioCopy } from './lib/portfolio-copy';
import { readSiteControlState, writeSiteControlState } from './lib/site-control-state';
import { applyResolvedThemeToDocument, getNextThemePreference, readSystemThemeMode, readThemePreference, resolveThemeMode, THEME_STORAGE_KEY } from './lib/theme-preference';
import type { RenderState } from './lib/render-state';
import type { IslandName, IslandProps } from './lib/portfolio-island';

// The document owns the static shell; React owns only explicitly marked islands.
// No root is created over DOM already owned by another React root.
const state: RenderState = JSON.parse(document.getElementById('portfolio-state')!.textContent!);
const copyNodes = capturePortfolioCopy(document.getElementById('root')!);
const page = document.querySelector<HTMLElement>('.portfolio-page')!;
const boot = (window as any).__portfolioBoot;
initExploration();
const ids = portfolioSectionIds;
const hosts = new Map<IslandName, HTMLElement>();
// Register inert islands too, so locale changes update them before attachment.
function collectHosts(root: ParentNode) {
  root.querySelectorAll<HTMLElement>('[data-portfolio-island]').forEach(host => hosts.set(host.dataset.portfolioIsland as IslandName, host));
  root.querySelectorAll<HTMLTemplateElement>('template[data-deferred-section]').forEach(template => collectHosts(template.content));
}
collectHosts(document);
const controllers = new Map<string, { update: (props: IslandProps) => void; unmount: () => void }>();
const pending = new Map<string, Promise<void>>();
const hydrating = new Set<Promise<unknown>>();
let active = 'about';
let visibleSections = new Set<string>(['about']);
let chosen = 0;
let pinned = false;
let lastPointer = { x: 0, y: 0 };
let renderer: ReturnType<typeof importRenderer> | undefined;
const importRenderer = () => import('./portfolio-island-client');
let styles: Promise<void> | undefined;
function prepareStyles() {
  return styles ??= new Promise<void>((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = document.querySelector<HTMLElement>('[data-portfolio-styles]')!.dataset.portfolioStyles!;
    link.onload = () => resolve(); link.onerror = () => { styles = undefined; link.remove(); reject(new Error('Widget stylesheet unavailable')); };
    document.head.append(link);
  });
}
const loaders = {
  background: () => import('./components/features/background/ExperienceEducation').then(m => m.ExperienceEducation),
  projects: () => import('./components/features/projects/ProjectSlider').then(m => m.ProjectsSection),
  achievements: () => import('./components/features/dashboard/AchievementVault').then(m => m.AchievementVault),
  contact: () => import('./components/features/issues/FeedbackSection').then(m => m.FeedbackSection),
  map: () => import('./components/features/dashboard/MapCard').then(m => m.MapCard),
  precision: () => import('./components/features/projects/PrecisionCarousel').then(m => m.PrecisionCarousel),
};
function initialProps(name: IslandName): IslandProps {
  if (name === 'activity') return { isLightTheme: false };
  if (name === 'map') return { active: true };
  if (name === 'projects' || name === 'precision') return { active: false };
  return {};
}
function currentProps(name: IslandName): IslandProps {
  return { ...initialProps(name), active: !document.hidden && visibleSections.has(name === 'map' ? 'about' : name === 'precision' ? 'contact' : name) };
}
function attach(name: IslandName) {
  const existing = pending.get(name);
  if (existing) return existing;
  const host = hosts.get(name) ?? document.querySelector<HTMLElement>(`[data-portfolio-island="${name}"]`);
  if (!host) return Promise.resolve();
  hosts.set(name, host);
  const work = (async () => {
    await afterPaint();
    await whenIdle();
    if (name === 'activity') {
      await (await import('./lib/portfolio-activity')).activateActivity(host);
      return;
    }
    renderer ??= importRenderer();
    const [framework] = await Promise.all([renderer, prepareStyles()]);
    await yieldToMain();
    const Component = await loaders[name]();
    await yieldToMain();
    if (!host.isConnected) { pending.delete(name); return; }
    const hydration = framework.attach(host, Component, state, initialProps(name), true);
    hydrating.add(hydration);
    let controller;
    try { controller = await hydration; } finally { hydrating.delete(hydration); }
    controllers.set(name, controller);
    if (['projects', 'precision', 'map'].includes(name)) controller.update(currentProps(name));
    // Embla exposes its API in a follow-up render. Intent replay must wait for
    // that render, including the first click on the prerendered next button.
    if (name === 'projects') await afterPaint();
  })().catch(error => { pending.delete(name); console.error(`Cannot activate ${name}:`, error); });
  pending.set(name, work);
  return work;
}

const nav = document.querySelector<HTMLElement>('[data-section-toc]')!;
const links = [...nav.querySelectorAll<HTMLAnchorElement>('[data-toc-index]')];
const dock = document.querySelector<HTMLElement>('.portfolio-navigation-dock')!;
const wordmark = document.querySelector<HTMLElement>('.portfolio-wordmark')!;
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const progressFill = page.querySelector<HTMLElement>('.site-scroll-progress-fill')!;
observeScrollProgress(progressFill);
let visibleActivation = 0;
const widgetScrollIdleMs = 1000;
function scheduleVisibleWidgets() {
  clearTimeout(visibleActivation);
  visibleActivation = window.setTimeout(() => {
    for (const id of visibleSections) if (id !== 'about') void attach(id as IslandName);
    if (visibleSections.has('contact')) void attach('precision');
  }, widgetScrollIdleMs);
}
// Prerendered content remains readable during a gesture. Hydrate it when the
// viewport settles; the existing pointer/focus handlers still activate on intent.
for (const event of ['scroll', 'wheel', 'touchmove']) window.addEventListener(event, scheduleVisibleWidgets, { passive: true });
const navigation = observePortfolioNavigation(page, {
  onSectionChange: id => {
    active = id;
    if (!pinned) chosen = ids.indexOf(id);
    for (const link of links) {
      if (link.id === `section-toc-${id}`) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    if (!pinned) closeDescription();
  },
  onVisibilityChange: visible => {
    visibleSections = visible;
    updateWidgetVisibility();
    scheduleVisibleWidgets();
  },
  onTopChange: () => syncWordmark(),
});
function updateWidgetVisibility() {
  for (const [name, controller] of controllers) if (['projects', 'precision', 'map'].includes(name)) controller.update(currentProps(name as IslandName));
}
// The shell has no React owner, so carry the existing shared highlight between
// links with a compositor animation instead of leaving Motion's layoutId inert.
const highlight = nav.querySelector<HTMLElement>('.portfolio-toc-highlight')!;
highlight.classList.add('portfolio-native-highlight');
nav.append(highlight);
let highlightFrame = 0;
let highlightIndex = 0;
let highlightPosition: { x: number; width: number } | undefined;
let highlightAnimation: Animation | undefined;
function moveHighlight(index: number, animate = true) {
  highlightIndex = index;
  cancelAnimationFrame(highlightFrame);
  highlightFrame = requestAnimationFrame(() => {
    const target = links[highlightIndex].getBoundingClientRect();
    const origin = nav.getBoundingClientRect();
    const x = target.left - origin.left;
    if (highlightPosition?.x === x && highlightPosition.width === target.width) return;
    const previous = highlightPosition && highlight.getBoundingClientRect();
    highlightAnimation?.cancel();
    highlight.style.width = `${target.width}px`;
    highlight.style.transform = `translate3d(${x}px,0,0)`;
    highlightPosition = { x, width: target.width };
    nav.dataset.highlightReady = 'true';
    if (previous && animate && !motionPreference.matches) {
      highlightAnimation = highlight.animate([
        { transform: `translate3d(${previous.left - origin.left}px,0,0) scaleX(${previous.width / target.width})` },
        { transform: `translate3d(${x}px,0,0) scaleX(1)` },
      ], { duration: 320, easing: 'cubic-bezier(.25,.8,.25,1)' });
    }
  });
}
new ResizeObserver(() => moveHighlight(highlightIndex)).observe(nav);
motionPreference.addEventListener('change', () => {
  if (!motionPreference.matches) return;
  highlightAnimation?.cancel();
  description?.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
  document.querySelector('[data-site-controls-trigger]')?.getAnimations().forEach(animation => animation.cancel());
});
let description: HTMLElement | undefined;
function describe(index: number) {
  const changed = chosen !== index;
  chosen = Math.max(0, Math.min(links.length - 1, index));
  if (!description) {
    description = document.createElement('div');
    description.className = 'portfolio-toc-description portfolio-native-description';
    description.append(document.createElement('span'), document.createElement('span'));
    description.firstElementChild!.className = 'portfolio-toc-description-title';
    description.lastElementChild!.id = 'section-toc-description';
    document.querySelector('.portfolio-section-nav')!.append(description);
  }
  description.firstElementChild!.textContent = links[chosen].getAttribute('aria-label');
  description.lastElementChild!.textContent = links[chosen].dataset.description || '';
  if (changed && description.dataset.open === 'true' && !motionPreference.matches) {
    for (const child of description.children) {
      child.getAnimations().forEach(animation => animation.cancel());
      child.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 150, easing: 'ease-out' });
    }
  }
  description.dataset.open = 'true';
  description.setAttribute('aria-hidden', 'false');
  moveHighlight(chosen);
  nav.setAttribute('aria-activedescendant', links[chosen].id);
  for (const [i, link] of links.entries()) {
    link.toggleAttribute('data-chosen', i === chosen);
    if (i === chosen) link.setAttribute('aria-describedby', 'section-toc-description');
    else link.removeAttribute('aria-describedby');
  }
}
function closeDescription(selected = active) {
  if (description) { description.dataset.open = 'false'; description.setAttribute('aria-hidden', 'true'); }
  links.forEach(link => { link.removeAttribute('data-chosen'); link.removeAttribute('aria-describedby'); });
  moveHighlight(Math.max(0, ids.indexOf(selected as typeof ids[number])));
}
function select(id: string, smooth = true) {
  navigation.navigate(id, { instant: !smooth, history: smooth });
}
function requestSelection(id: string) {
  if (!ids.includes(id as typeof ids[number])) return;
  select(id);
}
function syncWordmark(hovered = false) {
  dock.dataset.wordmarkExpanded = String(hovered || scrollY < 8);
}
nav.addEventListener('keydown', event => {
  if (['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
    event.preventDefault(); pinned = true;
    describe(event.key === 'Home' ? 0 : event.key === 'End' ? links.length - 1 : chosen + (event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1));
  } else if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault(); links[chosen].click();
  } else if (event.key === 'Escape') { pinned = false; closeDescription(); nav.blur(); }
});
nav.addEventListener('focus', () => { pinned = true; describe(chosen); });
nav.addEventListener('blur', event => { if (!nav.contains(event.relatedTarget as Node)) { pinned = false; closeDescription(); } });
nav.addEventListener('pointermove', event => {
  if (Math.abs(event.clientX - lastPointer.x) + Math.abs(event.clientY - lastPointer.y) < 2) return;
  lastPointer = { x: event.clientX, y: event.clientY };
  const link = (event.target as Element).closest<HTMLElement>('[data-toc-index]');
  if (link) { pinned = false; describe(Number(link.dataset.tocIndex)); }
});
nav.addEventListener('pointerenter', event => { lastPointer = { x: event.clientX, y: event.clientY }; });
nav.addEventListener('pointerleave', () => { if (!pinned) closeDescription(); });
wordmark.addEventListener('pointerenter', () => syncWordmark(true));
wordmark.addEventListener('pointerleave', () => syncWordmark());
wordmark.addEventListener('focus', () => syncWordmark(true));
wordmark.addEventListener('blur', () => syncWordmark());
links.forEach(link => {
  link.tabIndex = -1;
  link.addEventListener('pointerenter', () => { pinned = false; describe(Number(link.dataset.tocIndex)); });
});
function syncTheme() {
  const preference = readThemePreference();
  applyResolvedThemeToDocument(resolveThemeMode(preference, readSystemThemeMode()), preference);
  const button = document.querySelector<HTMLElement>('[data-theme-toggle]')!;
  const label = button.dataset[`label${preference[0].toUpperCase()}${preference.slice(1)}`]!;
  button.setAttribute('aria-label', label);
  const tooltip = button.querySelector<HTMLElement>('[data-dock-label]');
  if (tooltip) tooltip.textContent = label;
  window.dispatchEvent(new CustomEvent('lcc:theme-change', { detail: { themeMode: document.documentElement.dataset.theme, themePreference: preference } }));
  const assistant = panels.get('assistant');
  if (assistant) { assistant.props.themeMode = document.documentElement.dataset.theme; assistant.controller.update(assistant.props); }
}
function expandControls(open: boolean, persist = true) {
  boot.controlsOpen = open;
  if (persist) writeSiteControlState({ expanded: open });
  document.documentElement.dataset.controlsOpen = String(open);
  const trigger = document.querySelector<HTMLElement>('[data-site-controls-trigger]')!;
  const triggerLabel = trigger.dataset[open ? 'collapseLabel' : 'openLabel']!;
  trigger.setAttribute('aria-expanded', String(open));
  trigger.setAttribute('aria-label', triggerLabel);
  const tooltip = trigger.querySelector<HTMLElement>('[data-dock-label]');
  if (tooltip) tooltip.textContent = triggerLabel;
  const panel = document.querySelector<HTMLElement>('[data-native-controls-panel]')!;
  panel.setAttribute('aria-hidden', String(!open));
  panel.inert = !open;
}
const panels = new Map<string, { controller: { update: (props: IslandProps) => void }; ref?: { current: any }; props: IslandProps }>();
const panelWork = new Map<string, Promise<void>>();
let localeRequest = 0;
let requestedLocale = state.locale;
async function changeLocale(next: typeof state.locale, push = true) {
  const request = ++localeRequest;
  requestedLocale = next;
  const button = document.querySelector<HTMLElement>('[data-locale-toggle]')!;
  document.querySelector('[data-locale-error]')?.remove();
  if (next === state.locale) { button.removeAttribute('aria-busy'); return; }
  button.setAttribute('aria-busy', 'true');
  try {
    const language = await import('./lib/portfolio-locale');
    const translated = await language.loadPortfolioLocale(next);
    // Finish only roots already hydrating. Loading or offscreen widgets remain
    // deferred; their next hydration reads the newly translated static markup.
    while (hydrating.size) await Promise.all(hydrating);
    if (request !== localeRequest) return;
    language.applyPortfolioLocale(copyNodes, hosts, state, translated);
    if (push) {
      recordExploration('controls.language');
      const suffix = location.search + (active !== 'about' ? `#${active}` : '');
      history.replaceState(history.state, '', location.pathname + suffix);
      history.pushState(null, '', portfolioHref(next) + suffix);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
    expandControls(boot.controlsOpen, false);
    syncTheme();
    if (description?.dataset.open === 'true') describe(chosen);
    moveHighlight(highlightIndex, false);
    observeMap();
  } catch (error) {
    if (request !== localeRequest) return;
    requestedLocale = state.locale;
    if (!push) history.replaceState(history.state, '', portfolioHref(state.locale) + location.search + (active !== 'about' ? `#${active}` : ''));
    const messages = { en: 'Language could not be changed. Try again.', bg: 'Езикът не можа да бъде променен. Опитайте отново.', de: 'Die Sprache konnte nicht geändert werden. Bitte erneut versuchen.', uk: 'Не вдалося змінити мову. Спробуйте ще раз.', ru: 'Не удалось изменить язык. Попробуйте ещё раз.' };
    const status = document.createElement('p');
    status.dataset.localeError = '';
    status.setAttribute('role', 'alert');
    status.className = 'portfolio-locale-error';
    status.textContent = messages[state.locale];
    document.querySelector('[data-site-controls]')!.append(status);
    console.warn('Cannot change language:', error);
  } finally {
    if (request === localeRequest) button.removeAttribute('aria-busy');
  }
}
function setAssistantVisibility(open: boolean) {
  boot.assistantOpen = open;
  writeSiteControlState({ assistantOpen: open });
  const toggle = document.querySelector<HTMLElement>('[data-assistant-toggle]')!;
  toggle.setAttribute('aria-pressed', String(open));
  toggle.classList.toggle('pf-theme-5-2', open);
  toggle.classList.toggle('pf-theme-5-1', !open);
  const panel = panels.get('assistant');
  if (panel) {
    panel.props = { ...panel.props, isOpen: open };
    panel.controller.update(panel.props);
  }
}
async function openPanel(name: 'contact' | 'status' | 'assistant') {
  if (name === 'assistant') setAssistantVisibility(true);
  document.querySelectorAll(`[data-portfolio-action="${name}"]`).forEach(el => el.setAttribute('aria-busy', 'true'));
  const old = panels.get(name);
  if (old) {
    if (name === 'status') old.ref!.current?.openMetricDrawer();
    else if (name !== 'assistant') old.controller.update({ ...old.props, isOpen: true });
    document.querySelectorAll(`[data-portfolio-action="${name}"]`).forEach(el => el.removeAttribute('aria-busy'));
    return;
  }
  if (panelWork.has(name)) return panelWork.get(name);
  const work = (async () => {
    await afterPaint();
    renderer ??= importRenderer();
    const [framework] = await Promise.all([renderer, prepareStyles()]);
    await yieldToMain();
    const Component = name === 'contact' ? (await import('./components/features/contact/QuickContactModal')).QuickContactModal
      : name === 'status' ? (await import('./components/features/dashboard/SystemStatus')).SystemStatus
      : (await import('./components/features/assistant/ViniJrWidget')).ViniJrWidget;
    await yieldToMain();
    const host = document.createElement('div');
    host.dataset.portfolioPanel = name;
    host.style.fontFamily = 'Inter, Geist, -apple-system, BlinkMacSystemFont, sans-serif';
    document.body.append(host);
    const ref = { current: null as any };
    const props = name === 'status' ? { ref, showLauncher: false, initiallyOpen: true }
      : name === 'assistant' ? { isOpen: readSiteControlState().assistantOpen, showLauncher: false, onOpenChange: setAssistantVisibility, themeMode: document.documentElement.dataset.theme }
      : { isOpen: true, onClose: () => { const panel = panels.get(name); panel?.controller.update({ ...panel.props, isOpen: false }); } };
    const hydration = framework.attach(host, Component, state, props, false);
    hydrating.add(hydration);
    let controller;
    try { controller = await hydration; } finally { hydrating.delete(hydration); }
    panels.set(name, { controller, ref, props });
    if (name === 'assistant') setAssistantVisibility(readSiteControlState().assistantOpen);
    document.querySelectorAll(`[data-portfolio-action="${name}"]`).forEach(el => el.removeAttribute('aria-busy'));
  })().catch(error => { panelWork.delete(name); console.error(`Cannot open ${name}:`, error); document.querySelectorAll(`[data-portfolio-action="${name}"]`).forEach(el => el.removeAttribute('aria-busy')); });
  panelWork.set(name, work);
  return work;
}

document.addEventListener('click', event => {
  const target = (event.target as Element).closest<HTMLElement>('a,button');
  if (!target) return;
  if (target.matches('[data-theme-toggle]')) {
    const next = getNextThemePreference(readThemePreference());
    try { localStorage.setItem(THEME_STORAGE_KEY, next); } catch {}
    document.documentElement.dataset.themePreference = next;
    target.setAttribute('aria-label', target.dataset[`label${next[0].toUpperCase()}${next.slice(1)}`]!);
    // Give the changed icon/label a frame before the palette needs raster work.
    void afterPaint().then(() => { syncTheme(); recordExploration('controls.theme'); });
  } else if (target.matches('[data-site-controls-trigger]')) {
    expandControls(!boot.controlsOpen);
    if (boot.controlsOpen) recordExploration('controls.open');
    if (!motionPreference.matches) {
      target.getAnimations().forEach(animation => animation.cancel());
      target.animate([{ rotate: '0deg' }, { rotate: boot.controlsOpen ? '360deg' : '-360deg' }], { duration: 240, easing: 'linear' });
    }
  }
  else if (target.matches('[data-locale-toggle]')) {
    void changeLocale(portfolioLocales[(portfolioLocales.indexOf(requestedLocale) + 1) % portfolioLocales.length]);
  } else if (target.matches('[data-assistant-toggle]')) {
    if (readSiteControlState().assistantOpen) setAssistantVisibility(false);
    else void openPanel('assistant');
  }
  else if (target.dataset.portfolioAction) void openPanel(target.dataset.portfolioAction as 'contact' | 'status');
  else if ((target.matches('[data-toc-index]') || target === wordmark) && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    const hash = (target as HTMLAnchorElement).hash;
    if (hash) { event.preventDefault(); requestSelection(hash.slice(1)); }
  }
});
// Hydration-on-intent replays the first click against retained server nodes.
document.addEventListener('click', event => {
  const element = event.target instanceof Element ? event.target.closest<HTMLElement>('button,input,[role=button]') : null;
  const host = element?.closest<HTMLElement>('[data-portfolio-island]');
  if (!element || !host || host.dataset.islandReady === 'true') return;
  event.preventDefault(); event.stopImmediatePropagation();
  void attach(host.dataset.portfolioIsland as IslandName).then(() => { if (host.dataset.islandReady === 'true' && element.isConnected) element.click(); });
}, true);
document.addEventListener('focusin', event => {
  const host = (event.target as Element).closest<HTMLElement>('[data-portfolio-island]');
  if (host && host.dataset.islandReady !== 'true') void attach(host.dataset.portfolioIsland as IslandName);
});
document.addEventListener('keydown', event => {
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || !(event.target instanceof HTMLElement)) return;
  const element = event.target;
  if (element.closest('input,textarea,select,[contenteditable=true]')) return;
  const host = element.closest<HTMLElement>('[data-portfolio-island="projects"]');
  if (!host || host.dataset.islandReady === 'true') return;
  event.preventDefault(); event.stopImmediatePropagation();
  void attach('projects').then(async () => {
    if (host.dataset.islandReady === 'true' && element.isConnected && document.activeElement === element) {
      element.dispatchEvent(new KeyboardEvent('keydown', { key: event.key, bubbles: true, cancelable: true }));
    }
  });
}, true);
window.addEventListener('popstate', () => {
  const next = portfolioLocale(location.pathname);
  if (next && (next !== state.locale || requestedLocale !== next)) void changeLocale(next, false);
});
window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', syncTheme);
window.addEventListener('lcc:assistant-action', event => {
  const action = (event as CustomEvent).detail;
  if (action.type === 'switch_language' && portfolioLocales.includes(action.locale)) void changeLocale(action.locale);
  else if (action.type === 'set_theme' && ['system', 'light', 'dark'].includes(action.mode)) { try { localStorage.setItem(THEME_STORAGE_KEY, action.mode); } catch {} const changed = document.documentElement.dataset.themePreference !== action.mode; document.documentElement.dataset.themePreference = action.mode; syncTheme(); if (changed) recordExploration('controls.theme'); }
  else if (action.type === 'open_contact_modal') void openPanel('contact');
  else if (action.type === 'open_metric_drawer') void openPanel('status');
  else if (action.type === 'scroll_to_background') select('background');
  else if (action.type === 'scroll_to_vault') select('achievements');
  else if (action.type === 'scroll_to_feedback') select('contact');
  else if (action.type === 'scroll_to_project') {
    select('projects'); void attach('projects').then(() => window.dispatchEvent(new CustomEvent('lcc:open-project', { detail: action })));
  } else if (action.type === 'scroll_to_section') select(action.target);
});
document.addEventListener('visibilitychange', () => { page.dataset.pageVisible = String(!document.hidden); updateWidgetVisibility(); });
void whenIdle().then(async () => (await import('./lib/site-analytics')).loadSiteAnalytics());

document.documentElement.dataset.portfolioNative = 'true';
boot.ready = true;
for (const step of boot.exploration ?? []) recordExploration(step);
boot.exploration = [];
if (boot.explore) { boot.explore = false; void openExploration(document.querySelector<HTMLElement>('[data-explore-trigger]')!); }
document.documentElement.dataset.hydrated = 'true';
expandControls(boot.controlsOpen, false);
if (boot.assistantOpen) void openPanel('assistant');
window.addEventListener('pageshow', event => {
  if (!event.persisted) return;
  const saved = readSiteControlState();
  expandControls(saved.expanded, false);
  if (saved.assistantOpen) void openPanel('assistant');
  else setAssistantVisibility(false);
  syncTheme();
});
syncTheme();
const initialQuery = new URLSearchParams(location.search);
// Modal animation needs a connected ownerDocument, not a template fragment.
const hashSection = location.hash.slice(1);
const initialSection = ids.includes(hashSection as typeof ids[number]) ? hashSection
  : initialQuery.has('issue') || initialQuery.has('q') ? 'contact'
  : initialQuery.has('project') ? 'projects' : 'about';
if (initialSection !== 'about' && !location.hash) select(initialSection, false);
// Query-driven dialogs may be requested independently of the visible section.
for (const name of ['projects', 'contact'] as const) {
  if (name === 'projects' ? initialQuery.has('project') : initialQuery.has('issue') || initialQuery.has('q')) void attach(name);
}
window.addEventListener('lcc:exploration-destination', event => {
  const action = (event as CustomEvent<string>).detail;
  if (!action.startsWith('section:')) requestSelection(action === 'controls' || action === 'panel:status' ? 'about' : 'contact');
  if (action.startsWith('section:')) requestSelection(action.slice(8));
  else if (action === 'controls') { if (!boot.controlsOpen) { expandControls(true); recordExploration('controls.open'); } document.querySelector<HTMLElement>('[data-theme-toggle]')?.focus(); }
  else if (action.startsWith('panel:')) void openPanel(action.slice(6) as 'status' | 'assistant' | 'contact');
});
window.dispatchEvent(new Event('lcc:portfolio-ready'));
const exploreDestination = new URL(location.href);
const exploreTarget = exploreDestination.searchParams.get('explore');
if (exploreTarget && ['contact', 'assistant', 'status', 'controls'].includes(exploreTarget)) {
  exploreDestination.searchParams.delete('explore'); history.replaceState(history.state, '', exploreDestination);
  window.dispatchEvent(new CustomEvent('lcc:exploration-destination', { detail: exploreTarget === 'controls' ? 'controls' : `panel:${exploreTarget}` }));
}
if (boot.action) { void openPanel(boot.action); boot.action = null; }
void attach('activity');
let stopMapObservation = () => {};
function observeMap() {
  stopMapObservation();
  if (controllers.has('map')) return;
  const map = hosts.get('map')?.querySelector<HTMLElement>('.portfolio-map-preview');
  if (!map) return;
  const mapHost = hosts.get('map')!;
  let settled = 0;
  let hoverIntent = 0;
  let lastInput = -Infinity;
  const activate = () => {
    void attach('map').then(() => {
      if (controllers.has('map')) stopMapObservation();
    });
  };
  const onScroll = () => {
    lastInput = performance.now();
    clearTimeout(hoverIntent);
    clearTimeout(settled);
    settled = window.setTimeout(() => {
      const rect = map.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < innerHeight) activate();
    }, widgetScrollIdleMs);
  };
  const onPointerEnter = () => {
    clearTimeout(hoverIntent);
    hoverIntent = window.setTimeout(activate, Math.max(500, widgetScrollIdleMs - (performance.now() - lastInput)));
  };
  const onPointerLeave = () => clearTimeout(hoverIntent);
  mapHost.addEventListener('pointerenter', onPointerEnter);
  mapHost.addEventListener('pointerleave', onPointerLeave);
  mapHost.addEventListener('focusin', activate, { once: true });
  // Keep Leaflet evaluation/hydration out of an active scroll gesture. The
  // preview remains readable; pointer and keyboard intent still activate now.
  for (const event of ['scroll', 'wheel', 'touchmove']) window.addEventListener(event, onScroll, { passive: true });
  stopMapObservation = () => {
    for (const event of ['scroll', 'wheel', 'touchmove']) window.removeEventListener(event, onScroll);
    clearTimeout(settled);
    clearTimeout(hoverIntent);
    mapHost.removeEventListener('pointerenter', onPointerEnter);
    mapHost.removeEventListener('pointerleave', onPointerLeave);
    mapHost.removeEventListener('focusin', activate);
  };
}
observeMap();

// Reuse the existing canvas engine without importing React/Motion for decoration.
void whenIdle().then(async () => {
  const { startParticleMesh } = await import('./components/ui/particle-mesh-engine');
  const canvas = document.querySelector<HTMLCanvasElement>('#about canvas')!;
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  let stop: (() => void) | undefined;
  const sync = () => {
    stop?.(); stop = undefined;
    if (visibleSections.has('about') && !document.hidden) stop = startParticleMesh(canvas, media.matches);
  };
  sync();
  window.addEventListener('lcc:section-visibility', sync);
  document.addEventListener('visibilitychange', sync);
  media.addEventListener('change', sync);
});
