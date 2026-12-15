import { ensurePortfolioSection } from './portfolio-section-content';

export const portfolioSectionIds = ['about', 'background', 'projects', 'achievements', 'contact'] as const;
export type PortfolioSectionId = typeof portfolioSectionIds[number];

// Both portfolio shells use the browser's document scroller and the same geometry.
export function observePortfolioNavigation(root: HTMLElement, callbacks: {
  onSectionChange: (id: PortfolioSectionId) => void;
  onVisibilityChange: (ids: Set<PortfolioSectionId>) => void;
  onTopChange: (atTop: boolean) => void;
}) {
  const sections = portfolioSectionIds.map(id => root.querySelector<HTMLElement>(`[data-section-id="${id}"]`)!);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const scrollRestoration = window.history.scrollRestoration;
  // Section history is restored below. Native absolute restoration races with
  // retained locale content whose height can change during translation.
  window.history.scrollRestoration = 'manual';
  let frame = 0;
  let instantFrame = 0;
  let active: PortfolioSectionId | undefined;
  let visibleKey = '';
  let wasAtTop: boolean | undefined;
  let navigating = false;
  let historyHash = location.hash;
  let destination: { element: HTMLElement; id: string; started: number; corrected: boolean } | undefined;
  let browsing = scrollY > 0;
  const nearby = new Set<string>();
  let movingFocus = false;
  let navigationPath: HTMLElement[] = [];
  const clearPath = () => {
    navigationPath.forEach(section => section.classList.remove('is-navigation-path'));
    navigationPath = [];
  };
  const dock = root.querySelector<HTMLElement>('.portfolio-navigation-dock')!;
  const focus = (element: HTMLElement) => {
    movingFocus = true;
    element.focus({ preventScroll: true });
    movingFocus = false;
  };
  const measureHeader = () => {
    // The fixed header's occupied viewport height includes its top inset.
    const value = `${Math.ceil(dock.getBoundingClientRect().bottom) + 8}px`;
    // Avoid invalidating inherited styles across the page when SSR's clearance
    // already matches the initial dock. Collapse/resize still measures exactly.
    if (getComputedStyle(root).getPropertyValue('--portfolio-nav-offset').trim() !== value) root.style.setProperty('--portfolio-nav-offset', value);
  };
  const update = () => {
    frame = 0;
    const viewport = document.documentElement.clientHeight;
    // Measuring a descendant would force layout inside content-visibility:auto.
    const positions = sections.map(section => section.closest('.portfolio-section')!.getBoundingClientRect());
    let index = 0;
    positions.forEach((rect, i) => { if (rect.top <= viewport * .35) index = i; });
    if (scrollY > 0 && scrollY + viewport >= document.documentElement.scrollHeight - 2) index = sections.length - 1;
    const id = portfolioSectionIds[index];
    if (active !== id) {
      active = id;
      if (root.dataset.activeSection !== id) root.dataset.activeSection = id;
      callbacks.onSectionChange(id);
      window.dispatchEvent(new CustomEvent('lcc:section-change', { detail: id }));
    }
    const visible = portfolioSectionIds.filter((_, i) => positions[i].bottom > 1 && positions[i].top < viewport - 1);
    if (scrollY > 0) browsing = true;
    if (browsing) nearby.forEach(id => ensurePortfolioSection(root, id));
    visible.forEach(id => ensurePortfolioSection(root, id));
    if (visible.join() !== visibleKey) {
      visibleKey = visible.join();
      sections.forEach((section, i) => {
        const value = String(visible.includes(portfolioSectionIds[i]));
        if (section.dataset.viewportVisible !== value) section.dataset.viewportVisible = value;
      });
      callbacks.onVisibilityChange(new Set(visible));
      window.dispatchEvent(new Event('lcc:section-visibility'));
    }
    const atTop = scrollY < 8;
    if (wasAtTop !== atTop) {
      wasAtTop = atTop;
      callbacks.onTopChange(atTop);
      window.dispatchEvent(new CustomEvent('lcc:top-change', { detail: atTop }));
    }
    if (destination && atDestination(destination)) { destination = undefined; clearPath(); }
  };
  const atDestination = (target: NonNullable<typeof destination>) => target.id === 'about' ? scrollY < 2
    : Math.abs(target.element.getBoundingClientRect().top - parseFloat(getComputedStyle(target.element).scrollMarginTop)) < 6;
  const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
  const navigate = (id: string, { instant = false, history = true } = {}) => {
    if (!portfolioSectionIds.some(sectionId => sectionId === id)) return;
    const section = ensurePortfolioSection(root, id);
    if (!section) return;
    interrupt();
    // A long native jump can cross the observer's preload margin in one frame.
    // Prepare the traversed content before movement, then restore auto skipping.
    const targetIndex = portfolioSectionIds.indexOf(id as PortfolioSectionId);
    const inView = sections.flatMap((section, index) => {
      const rect = section.closest('.portfolio-section')!.getBoundingClientRect();
      return rect.bottom > 0 && rect.top < innerHeight ? [index] : [];
    });
    const first = Math.min(targetIndex, ...inView);
    const last = Math.max(targetIndex, ...inView);
    navigationPath = sections.slice(first, last + 1).map(section => {
      ensurePortfolioSection(root, section.dataset.sectionId!);
      const wrapper = section.closest<HTMLElement>('.portfolio-section')!;
      wrapper.classList.add('is-navigation-path');
      return wrapper;
    });
    if (history && location.hash !== `#${id}`) window.history.pushState(window.history.state, '', `#${id}`);
    historyHash = location.hash;
    // Cancel any in-flight movement before measuring the next destination.
    const target = section.querySelector<HTMLElement>('[data-section-heading]') ?? section;
    navigating = !instant && !reducedMotion.matches;
    const move = () => {
      instantFrame = 0;
      destination = { element: target, id, started: performance.now(), corrected: false };
      focus(target);
      const behavior = instant || reducedMotion.matches ? 'instant' : 'smooth';
      if (id === 'about') window.scrollTo({ top: 0, behavior });
      else target.scrollIntoView({ block: 'start', inline: 'nearest', behavior });
      schedule();
    };
    // Chrome can apply a final compositor step after cancelling a smooth scroll.
    // Let cancellation settle before an immediate jump; new input cancels it.
    if (instant || reducedMotion.matches) {
      instantFrame = requestAnimationFrame(() => { instantFrame = requestAnimationFrame(move); });
    } else move();
    schedule();
  };
  // End only our pending destination; the passive event keeps native wheel/touch
  // scrolling intact. Chrome can otherwise finish scrollTo despite wheel input.
  const interrupt = () => {
    destination = undefined;
    clearPath();
    browsing = true;
    nearby.forEach(id => ensurePortfolioSection(root, id));
    cancelAnimationFrame(instantFrame);
    instantFrame = 0;
    if (!navigating) return;
    navigating = false;
    window.scrollTo({ top: scrollY, behavior: 'instant' });
  };
  // Keep cancellation armed until the next input. A queued scrollend can belong
  // to a previous destination and must not disarm a replacement navigation.
  const motionChanged = () => { if (reducedMotion.matches) interrupt(); };
  const scrollEnded = () => {
    // Resolving a cached intrinsic height can move the target during native
    // scrolling. Correct once after arrival; ignore a previous request's end.
    if (!destination || destination.corrected || performance.now() - destination.started < 100) return;
    if (atDestination(destination)) { destination = undefined; clearPath(); return; }
    destination.corrected = true;
    const behavior = reducedMotion.matches ? 'instant' : 'smooth';
    if (destination.id === 'about') window.scrollTo({ top: 0, behavior });
    else destination.element.scrollIntoView({ block: 'start', inline: 'nearest', behavior });
  };
  const keyboardInput = (event: KeyboardEvent) => {
    if (!event.defaultPrevented && ['PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) interrupt();
  };
  const restore = (event?: Event) => {
    const sameSection = location.hash === historyHash;
    historyHash = location.hash;
    // Locale changes announce their URL to React with a synthetic popstate.
    // Real language history with the same anchor also preserves reading position.
    if (event && (sameSection || event.type === 'popstate' && !event.isTrusted)) return;
    if (portfolioSectionIds.some(id => location.hash === `#${id}`)) navigate(location.hash.slice(1), { instant: true, history: false });
    else if (!location.hash) { interrupt(); window.scrollTo({ top: 0, behavior: 'instant' }); schedule(); }
  };
  const observer = new ResizeObserver(schedule);
  observer.observe(root, { box: 'border-box' });
  const headerObserver = new ResizeObserver(measureHeader);
  headerObserver.observe(dock);
  measureHeader();
  const attachmentObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const id = entry.target.querySelector<HTMLElement>('[data-section-id]')?.dataset.sectionId;
      if (!id) continue;
      if (entry.isIntersecting) {
        nearby.add(id);
        if (browsing || entry.boundingClientRect.top < innerHeight) ensurePortfolioSection(root, id);
      } else nearby.delete(id);
    }
  }, { rootMargin: '600px 0px' });
  sections.forEach(section => attachmentObserver.observe(section.closest('.portfolio-section')!));
  const focusIn = (event: FocusEvent) => {
    const target = event.target as HTMLElement;
    if (movingFocus) return;
    if (destination) interrupt();
    if (!target.closest('.portfolio-section')) return;
    if (target.dataset.sectionEntry) {
      const content = ensurePortfolioSection(root, target.closest<HTMLElement>('[data-section-id]')!.dataset.sectionId!);
      const controls = [...content!.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input,select,textarea,[tabindex="0"]')].filter(control => !control.closest('[inert]') && control.checkVisibility());
      const next = target.dataset.sectionEntry === 'end' ? controls.at(-1) : content!.querySelector<HTMLElement>('[data-section-heading]');
      if (next) { focus(next); next.scrollIntoView({ block: 'nearest', behavior: 'instant' }); }
      return;
    }
    const offset = parseFloat(getComputedStyle(root).getPropertyValue('--portfolio-nav-offset'));
    if (target.getBoundingClientRect().top < offset) target.scrollIntoView({ block: 'start', behavior: 'instant' });
  };
  root.addEventListener('focusin', focusIn);
  window.addEventListener('lcc:section-attached', schedule);
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('hashchange', restore);
  window.addEventListener('popstate', restore);
  window.addEventListener('pageshow', schedule);
  root.addEventListener('contentvisibilityautostatechange', schedule, true);
  window.addEventListener('wheel', interrupt, { passive: true });
  window.addEventListener('touchstart', interrupt, { passive: true });
  window.addEventListener('scrollend', scrollEnded);
  window.addEventListener('keydown', keyboardInput);
  reducedMotion.addEventListener('change', motionChanged);
  schedule();
  if (location.hash) restore();
  return { navigate, destroy() {
    window.history.scrollRestoration = scrollRestoration;
    clearPath();
    cancelAnimationFrame(frame);
    cancelAnimationFrame(instantFrame);
    observer.disconnect();
    headerObserver.disconnect();
    attachmentObserver.disconnect();
    root.removeEventListener('focusin', focusIn);
    window.removeEventListener('lcc:section-attached', schedule);
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', schedule);
    window.removeEventListener('hashchange', restore);
    window.removeEventListener('popstate', restore);
    window.removeEventListener('pageshow', schedule);
    root.removeEventListener('contentvisibilityautostatechange', schedule, true);
    window.removeEventListener('wheel', interrupt);
    window.removeEventListener('touchstart', interrupt);
    window.removeEventListener('scrollend', scrollEnded);
    window.removeEventListener('keydown', keyboardInput);
    reducedMotion.removeEventListener('change', motionChanged);
  } };
}
