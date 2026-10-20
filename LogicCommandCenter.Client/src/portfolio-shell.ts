import { afterPaint, whenIdle, yieldToMain } from './lib/task-scheduler';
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
const ids = ['about', 'background', 'projects', 'achievements', 'contact'] as const;
const templates = [...document.querySelectorAll<HTMLTemplateElement>('template[data-portfolio-pane]')];
const hosts = new Map([document, ...templates.map(template => template.content)]
  .flatMap(root => [...root.querySelectorAll<HTMLElement>('[data-portfolio-island]')])
  .map(host => [host.dataset.portfolioIsland as IslandName, host]));
const controllers = new Map<string, { update: (props: IslandProps) => void; unmount: () => void }>();
const pending = new Map<string, Promise<void>>();
const hydrating = new Set<Promise<unknown>>();
let active = 'about';
let initialized = false;
let chosen = 0;
let pinned = false;
let lastPointer = { x: 0, y: 0 };
let renderer: ReturnType<typeof importRenderer> | undefined;
const importRenderer = () => import('./portfolio-island-client');
let styles: Promise<void> | undefined;
let sectionSettled: Promise<unknown> = Promise.resolve();
let sectionAnimations: Animation[] = [];
let switching = false;
let queuedSelection: { id: string; reset: boolean } | undefined;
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
  return { ...initialProps(name), active: name === 'map' ? active === 'about' : name === 'precision' ? active === 'contact' : active === name };
}
function attach(name: IslandName) {
  const existing = pending.get(name);
  if (existing) return existing;
  const host = hosts.get(name);
  if (!host) return Promise.resolve();
  const work = (async () => {
    await afterPaint();
    await whenIdle();
    await sectionSettled;
    if (name === 'activity') {
      await (await import('./lib/portfolio-activity')).activateActivity(host);
      return;
    }
    renderer ??= importRenderer();
    const [framework] = await Promise.all([renderer, prepareStyles()]);
    await sectionSettled;
    await yieldToMain();
    const Component = await loaders[name]();
    await sectionSettled;
    await yieldToMain();
    if (!host.isConnected) { pending.delete(name); return; }
    const hydration = framework.attach(host, Component, state, initialProps(name), true);
    hydrating.add(hydration);
    let controller;
    try { controller = await hydration; } finally { hydrating.delete(hydration); }
    controllers.set(name, controller);
    if (['projects', 'precision', 'map'].includes(name)) controller.update(currentProps(name));
  })().catch(error => { pending.delete(name); console.error(`Cannot activate ${name}:`, error); });
  pending.set(name, work);
  return work;
}

const nav = document.querySelector<HTMLElement>('[data-section-toc]')!;
const links = [...nav.querySelectorAll<HTMLAnchorElement>('[data-toc-index]')];
const dock = document.querySelector<HTMLElement>('.portfolio-navigation-dock')!;
const wordmark = document.querySelector<HTMLElement>('.portfolio-wordmark')!;
const container = document.querySelector<HTMLElement>('.section-embla__container')!;
const scrollers = [...page.querySelectorAll<HTMLElement>('[data-section-id]')];
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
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
  sectionAnimations.forEach(animation => animation.finish());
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
function storePane(id: string) {
  const pane = scrollers[ids.indexOf(id as typeof ids[number])];
  let store = pane.querySelector<HTMLTemplateElement>('template[data-portfolio-pane]');
  if (!store) { store = document.createElement('template'); store.dataset.portfolioPane = id; pane.append(store); }
  for (const child of [...pane.childNodes]) if (child !== store && !(child instanceof HTMLElement && child.tagName === 'NOSCRIPT')) store.content.append(child);
}
function select(id: string, reset = true) {
  const index = ids.indexOf(id as typeof ids[number]);
  if (index < 0) return;
  // Complete the current movement before taking the latest navigation intent.
  // Wheel momentum must not repeatedly restart a slide between paint frames.
  if (switching) { queuedSelection = { id, reset }; return; }
  const old = initialized && id !== active ? active : undefined;
  if (old) page.dataset.previousSection = old;
  const template = scrollers[index].querySelector<HTMLTemplateElement>('template[data-portfolio-pane]');
  if (template) scrollers[index].append(template.content);
  if (!initialized) {
    for (const scroller of scrollers) if (scroller.dataset.sectionId !== id && !scroller.dataset.palette) scroller.dataset.palette = document.documentElement.dataset.theme;
    initialized = true;
  } else if (id !== active) scrollers[ids.indexOf(active as typeof ids[number])].dataset.palette = document.documentElement.dataset.theme;
  scrollers[index].removeAttribute('data-palette');
  active = id;
  page.dataset.activeSection = id;
  container.style.setProperty('--portfolio-index', String(index));
  if (old && !motionPreference.matches) {
    const previousIndex = ids.indexOf(old as typeof ids[number]);
    const direction = Math.sign(index - previousIndex);
    const offset = (index - previousIndex) * 100;
    const timing = { duration: 420, easing: 'cubic-bezier(.4,0,.2,1)' };
    // Move just two adjacent viewport surfaces, even on About -> Contact.
    // Moving the entire strip crosses detached/hidden panes and paints a gap.
    sectionAnimations = [
      scrollers[previousIndex].parentElement!.animate([
        { transform: `translate3d(0,${offset}%,0)` },
        { transform: `translate3d(0,${offset - direction * 100}%,0)` },
      ], { ...timing, fill: 'both' }),
      scrollers[index].parentElement!.animate([
        { transform: `translate3d(0,${direction * 100}%,0)` },
        { transform: 'translate3d(0,0,0)' },
      ], timing),
    ];
    switching = true;
    sectionSettled = Promise.all(sectionAnimations.map(animation => animation.finished.catch(() => {}))).then(() => {
      storePane(old);
      delete page.dataset.previousSection;
      sectionAnimations.forEach(animation => animation.cancel());
      sectionAnimations = [];
      switching = false;
      const next = queuedSelection;
      queuedSelection = undefined;
      if (next) select(next.id, next.reset);
    });
  } else if (old) {
    storePane(old);
    delete page.dataset.previousSection;
  }
  if (reset) scrollers[index].scrollTop = 0;
  for (const link of links) {
    if (link.id === `section-toc-${id}`) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  syncWordmark();
  chosen = index;
  if (!pinned) closeDescription();
  void sectionSettled.then(afterPaint).then(() => {
    if (active !== id) return;
    for (const [name, controller] of controllers) if (['projects', 'precision', 'map'].includes(name)) controller.update(currentProps(name as IslandName));
    // Keep module evaluation and hydration out of the section's animation.
    if (id !== 'about') void attach(id as IslandName);
    if (id === 'contact') void attach('precision');
  });
  window.dispatchEvent(new CustomEvent('lcc:section-change', { detail: id }));
}
let selectionRequest = 0;
function requestSelection(id: string) {
  if (!ids.includes(id as typeof ids[number])) return;
  const request = ++selectionRequest;
  // Paint the selected control before doing the pane's first layout. Existing
  // content stays visible until the compositor transition begins.
  for (const link of links) {
    if (link.id === `section-toc-${id}`) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  if (!pinned) closeDescription(id);
  void afterPaint().then(() => { if (request === selectionRequest) select(id); });
}
function syncWordmark(hovered = false) {
  const scroller = scrollers[ids.indexOf(active as typeof ids[number])];
  dock.dataset.wordmarkExpanded = String(hovered || scroller.scrollTop < 8);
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
for (const scroller of scrollers) {
  let wheel = 0;
  let startY = 0;
  const neighbor = (delta: number, target: EventTarget | null) => {
    if (scroller.dataset.sectionId !== active) return false;
    if (switching) return true;
    for (let node = target instanceof HTMLElement ? target : null; node && node !== scroller; node = node.parentElement) {
      if (node.scrollHeight > node.clientHeight && ['auto', 'scroll'].includes(getComputedStyle(node).overflowY) && (delta > 0 ? node.scrollTop + node.clientHeight < node.scrollHeight - 8 : node.scrollTop > 8)) return false;
    }
    const atEdge = delta > 0 ? scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 8 : scroller.scrollTop <= 8;
    if (!atEdge) { wheel = 0; return false; }
    wheel += delta;
    if (Math.abs(wheel) < 48) return false;
    const next = ids[ids.indexOf(active as typeof ids[number]) + (delta > 0 ? 1 : -1)];
    wheel = 0;
    if (!next) return false;
    select(next);
    return true;
  };
  scroller.addEventListener('wheel', event => { if (Math.abs(event.deltaY) >= Math.abs(event.deltaX) && neighbor(event.deltaY, event.target)) event.preventDefault(); }, { passive: false });
  scroller.addEventListener('touchstart', event => { startY = event.touches[0].clientY; }, { passive: true });
  scroller.addEventListener('touchend', event => { const delta = startY - event.changedTouches[0].clientY; if (Math.abs(delta) >= 72) neighbor(delta, event.target); }, { passive: true });
  scroller.addEventListener('scroll', () => { if (scroller.dataset.sectionId === active) syncWordmark(); }, { passive: true });
}

function syncTheme() {
  const preference = readThemePreference();
  applyResolvedThemeToDocument(resolveThemeMode(preference, readSystemThemeMode()), preference);
  const button = document.querySelector<HTMLElement>('[data-theme-toggle]')!;
  button.setAttribute('aria-label', button.dataset[`label${preference[0].toUpperCase()}${preference.slice(1)}`]!);
  window.dispatchEvent(new CustomEvent('lcc:theme-change', { detail: { themeMode: document.documentElement.dataset.theme, themePreference: preference } }));
  const assistant = panels.get('assistant');
  if (assistant) { assistant.props.themeMode = document.documentElement.dataset.theme; assistant.controller.update(assistant.props); }
}
function expandControls(open: boolean, persist = true) {
  boot.controlsOpen = open;
  if (persist) writeSiteControlState({ expanded: open });
  document.documentElement.dataset.controlsOpen = String(open);
  const trigger = document.querySelector<HTMLElement>('[data-site-controls-trigger]')!;
  trigger.setAttribute('aria-expanded', String(open));
  trigger.setAttribute('aria-label', trigger.dataset[open ? 'collapseLabel' : 'openLabel']!);
  document.querySelector('[data-native-controls-panel]')!.setAttribute('aria-hidden', String(!open));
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
    void afterPaint().then(syncTheme);
  } else if (target.matches('[data-site-controls-trigger]')) {
    expandControls(!boot.controlsOpen);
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
window.addEventListener('hashchange', () => select(location.hash.slice(1), false));
window.addEventListener('popstate', () => {
  const next = portfolioLocale(location.pathname);
  if (next && (next !== state.locale || requestedLocale !== next)) void changeLocale(next, false);
  const section = location.hash.slice(1) || 'about';
  if (section !== active) select(section, false);
});
window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', syncTheme);
window.addEventListener('lcc:assistant-action', event => {
  const action = (event as CustomEvent).detail;
  if (action.type === 'switch_language' && portfolioLocales.includes(action.locale)) void changeLocale(action.locale);
  else if (action.type === 'set_theme' && ['system', 'light', 'dark'].includes(action.mode)) { try { localStorage.setItem(THEME_STORAGE_KEY, action.mode); } catch {} document.documentElement.dataset.themePreference = action.mode; syncTheme(); }
  else if (action.type === 'open_contact_modal') void openPanel('contact');
  else if (action.type === 'open_metric_drawer') void openPanel('status');
  else if (action.type === 'scroll_to_background') select('background');
  else if (action.type === 'scroll_to_vault') select('achievements');
  else if (action.type === 'scroll_to_feedback') select('contact');
  else if (action.type === 'scroll_to_project') {
    select('projects'); void attach('projects').then(() => window.dispatchEvent(new CustomEvent('lcc:open-project', { detail: action })));
  } else if (action.type === 'scroll_to_section') select(action.target);
});
document.addEventListener('visibilitychange', () => { page.dataset.pageVisible = String(!document.hidden); });
void whenIdle().then(async () => (await import('./lib/site-analytics')).loadSiteAnalytics());

document.documentElement.dataset.portfolioNative = 'true';
boot.ready = true;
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
if (initialSection === 'about' && page.dataset.activeSection === 'about') {
  // Static HTML already has the correct pane, palette and navigation state.
  // Avoid writing styles then reading scroll geometry to lay it out again.
  initialized = true;
} else {
  document.querySelector<HTMLElement>('.section-embla')!.scrollTop = 0;
  select(initialSection, false);
}
// Restore deep-link state even when an explicit fragment selects another pane.
// Keep the destination root connected so modal animation has a window/document.
for (const name of ['projects', 'contact'] as const) {
  const requested = name === 'projects' ? initialQuery.has('project') : initialQuery.has('issue') || initialQuery.has('q');
  if (!requested || name === initialSection) continue;
  const pane = scrollers[ids.indexOf(name)];
  const template = pane.querySelector<HTMLTemplateElement>('template[data-portfolio-pane]');
  if (template) pane.append(template.content);
  void attach(name);
}
window.dispatchEvent(new Event('lcc:portfolio-ready'));
if (boot.action) { void openPanel(boot.action); boot.action = null; }
void attach('activity');
let mapObserver: IntersectionObserver | undefined;
function observeMap() {
  mapObserver?.disconnect();
  if (controllers.has('map')) return;
  const map = hosts.get('map')?.querySelector<HTMLElement>('.portfolio-map-preview');
  if (!map) return;
  mapObserver = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) {
      // A quick section change may detach the preview while its module loads.
      // Keep observing until attachment succeeds so returning can retry it.
      void attach('map').then(() => { if (controllers.has('map')) mapObserver?.disconnect(); });
    }
  }, { rootMargin: '120px' });
  mapObserver.observe(map);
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
    if (active === 'about' && !document.hidden) stop = startParticleMesh(canvas, media.matches);
  };
  sync();
  window.addEventListener('lcc:section-change', sync);
  document.addEventListener('visibilitychange', sync);
  media.addEventListener('change', sync);
});
