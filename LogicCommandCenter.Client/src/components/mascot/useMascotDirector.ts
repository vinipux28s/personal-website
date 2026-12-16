import { useCallback, useEffect, useRef } from 'react';
import { pickScenario, scenarios } from './scenarios';
import { MASCOT_SIZE, SEAT_Y } from './types';
import { canPeek } from './mascotClips';
import type { PeekEdge } from './mascotClips';
import { scheduleInRealTime } from './mascotPlayback';
import type { MascotAnchor, Point, ScenarioRun } from './types';

export function seatOn(rect: Pick<DOMRect, 'left' | 'right' | 'top' | 'width'>): Point {
  return { x: Math.max(4, Math.min(innerWidth - MASCOT_SIZE - 4, rect.left + rect.width * 0.65 - MASCOT_SIZE / 2)), y: rect.top - SEAT_Y + 1 };
}

export function chatSeat(drawer: HTMLElement): Point {
  const rect = drawer.getBoundingClientRect();
  // The fixed frame has the final layout geometry even while its child is
  // scaling into view. Normalize child offsets out of that entrance transform.
  const frame = drawer.closest('[data-mascot-chat-frame]')?.getBoundingClientRect() ?? rect;
  const scale = rect.width / drawer.offsetWidth || 1;
  const layoutX = (screenX: number) => frame.left + (screenX - rect.left) / scale;
  const badge = drawer.querySelector('[data-chat-header] > div');
  const controls = drawer.querySelector('[data-chat-header] > div:last-child');
  const badgeRight = badge ? layoutX(badge.getBoundingClientRect().right) : frame.left + 110;
  const controlsLeft = controls ? layoutX(controls.getBoundingClientRect().left) : frame.right - 70;
  // Keep the whole bear between the badge and controls. The close button lies
  // beyond reset + an 8px gap, giving its hit target at least 48px clearance.
  const left = badgeRight + 8;
  const right = controlsLeft - MASCOT_SIZE - 8;
  return { x: Math.max(frame.left + 8, Math.min(right, left + Math.max(0, right - left) * 0.7)), y: frame.top - SEAT_Y + 1 };
}

export function adjacent(a: MascotAnchor, b: MascotAnchor) {
  return a.element !== b.element && Math.abs(a.rect.top - b.rect.top) < 48 && Math.abs(a.rect.left - b.rect.left) < Math.max(a.rect.width, b.rect.width) + 100;
}

export function useMascotDirector(enabled: boolean, onRun: (run: ScenarioRun) => void, trackAnchors = true, schedule = scheduleInRealTime) {
  const visible = useRef(new Set<HTMLElement>());
  const previous = useRef<string | null>(null);
  useEffect(() => {
    if (!trackAnchors) return;
    const observed = new Set<HTMLElement>();
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      const element = entry.target as HTMLElement;
      if (entry.isIntersecting) visible.current.add(element);
      else visible.current.delete(element);
    }), { threshold: 0.15 });
    const discover = () => {
      for (const element of observed) if (!element.isConnected) { observer.unobserve(element); observed.delete(element); visible.current.delete(element); }
      document.querySelectorAll<HTMLElement>('[data-mascot-anchor]').forEach(element => {
        if (!observed.has(element)) { observed.add(element); observer.observe(element); }
      });
    };
    discover();
    // Sections hydrate on demand; observe additions, never attributes or scroll.
    const mutation = new MutationObserver(discover);
    const page = document.getElementById('root');
    if (page) mutation.observe(page, { childList: true, subtree: true });
    return () => { observer.disconnect(); mutation.disconnect(); visible.current.clear(); };
  }, [trackAnchors]);

  const choose = useCallback((id?: string, peekEdge?: PeekEdge): ScenarioRun | undefined => {
    // One measurement per visible anchor at transition time, never in a loop
    // driven by scroll or animation frames. Filter horizontally clipped slides.
    const anchors = [...visible.current]
      .filter(element => element.isConnected
        && element.getAttribute('aria-hidden') !== 'true'
        && (!element.checkVisibility || element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })))
      .map(element => ({ element, rect: element.getBoundingClientRect() }))
      .filter(({ element, rect }) => {
        if (rect.width < 96 || rect.top < 82 || rect.top >= innerHeight - 32 || rect.left < 0 || rect.right > innerWidth) return false;
        const clip = element.closest('.embla__viewport')?.getBoundingClientRect();
        if (clip && (rect.left < clip.left - 4 || rect.right > clip.right + 4)) return false;
        return true;
      });
    const options = scenarios.filter(scenario => anchors.length >= scenario.minimumAnchors && (!scenario.adjacent || anchors.some(a => anchors.some(b => adjacent(a, b)))));
    const scenario = id ? options.find(item => item.id === id) : pickScenario(options, previous.current);
    if (!scenario) return;
    let firstPool = scenario.adjacent ? anchors.filter(a => anchors.some(b => adjacent(a, b))) : anchors;
    if (scenario.steps.some(step => step.action === 'hover')) {
      firstPool = firstPool.filter(({ element }) => {
        const heading = element.closest('section, footer')?.querySelector('h2')?.getBoundingClientRect();
        return heading && heading.top >= 82 && heading.bottom <= innerHeight;
      });
    }
    if (peekEdge) {
      const rects = anchors.map(anchor => anchor.rect);
      const clearPool = firstPool.filter(({ element, rect }) => canPeek(rect, peekEdge, innerWidth, rects, element));
      firstPool = clearPool.length ? clearPool : firstPool.filter(({ rect }) => canPeek(rect, peekEdge, innerWidth));
    }
    if (!firstPool.length) return;
    const first = firstPool[Math.floor(Math.random() * firstPool.length)];
    const secondPool = anchors.filter(a => a !== first && (!scenario.adjacent || adjacent(first, a)));
    const second = secondPool[Math.floor(Math.random() * secondPool.length)];
    previous.current = scenario.id;
    return { scenario, anchors: second ? [first, second] : [first], peekEdge };
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let cancel: () => void;
    const queue = () => { cancel = schedule(() => { const run = choose(); if (run) onRun(run); else queue(); }, 8000 + Math.random() * 6000); };
    queue();
    return () => cancel();
  }, [enabled, choose, onRun, schedule]);
  return choose;
}
