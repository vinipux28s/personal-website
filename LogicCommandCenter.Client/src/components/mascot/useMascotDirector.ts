import { useCallback, useEffect, useRef } from 'react';
import { ROBO_BEAR_SEAT_RATIO } from './RoboBearSvg';
import type { AnchorBox, ChatPerchTarget, ScenarioContext } from './types';

function isElementVisuallyReady(element: HTMLElement): boolean {
  if (!element.isConnected) return false;
  // Experience timeline cards stay invisible until data-revealed="true".
  if (element.classList.contains('background-entry-card') && element.dataset.revealed !== 'true') {
    return false;
  }
  const section = element.closest<HTMLElement>('[data-section-id]');
  if (section?.closest('.portfolio-section[data-deferred]')) {
    return false;
  }
  const style = getComputedStyle(element);
  if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) {
    return false;
  }
  return true;
}

function measureAnchor(element: HTMLElement, kind: 'card' | 'heading'): AnchorBox | null {
  if (!isElementVisuallyReady(element)) return null;
  const rect = element.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  if (rect.bottom <= 0 || rect.top >= window.innerHeight) return null;
  if (rect.right <= 0 || rect.left >= window.innerWidth) return null;

  return {
    id:
      kind === 'card'
        ? element.dataset.mascotAnchor || 'card'
        : element.id || 'heading',
    kind,
    element,
    left: rect.left,
    top: rect.top,
    right: rect.right,
    bottom: rect.bottom,
    width: rect.width,
    height: rect.height,
  };
}

export function solveChatPerchTarget(mascotSize: number): ChatPerchTarget | null {
  const host = document.querySelector<HTMLElement>('[data-mascot-chat-host]');
  const card = document.querySelector<HTMLElement>('[data-mascot-chat-card]');
  if (!host && !card) return null;

  // Prefer the unscaled host wrapper so target coordinates remain stable while chatPanel springs open.
  const hostRect = (host ?? card)!.getBoundingClientRect();
  if (hostRect.width <= 0 || hostRect.height <= 0) return null;

  const badge = card?.querySelector<HTMLElement>('[data-mascot-chat-badge]');
  const closeBtn = card?.querySelector<HTMLElement>('[data-mascot-chat-close]');

  const visualHalf = (25 / 96) * mascotSize;
  const fullHalf = mascotSize / 2;

  const badgeWidth = badge ? badge.offsetWidth : 104;
  const badgeRight = hostRect.left + (badge ? badge.offsetLeft + badgeWidth : 20 + badgeWidth);
  const closeLeft = closeBtn
    ? hostRect.left + closeBtn.offsetLeft
    : hostRect.right - 50;

  // Leave >= 48px horizontal clearance from the close button and avoid overlapping left title/status badge.
  const minCenterVisual = Math.max(hostRect.left + 26 + visualHalf, badgeRight + 8 + visualHalf);
  const maxCenterFull = closeLeft - 48 - fullHalf;
  const maxCenterVisual = closeLeft - 48 - visualHalf;

  const preferredCenter = hostRect.left + hostRect.width * 0.6;
  let centerX: number;
  if (minCenterVisual <= maxCenterFull) {
    centerX = Math.max(minCenterVisual, Math.min(preferredCenter, maxCenterFull));
  } else {
    centerX = Math.max(hostRect.left + 24 + visualHalf, Math.min(preferredCenter, maxCenterVisual));
  }

  const seatOffsetY = ROBO_BEAR_SEAT_RATIO * mascotSize;
  return {
    x: centerX - fullHalf,
    y: hostRect.top - seatOffsetY + 1,
    size: mascotSize,
    cardRect: {
      left: hostRect.left,
      top: hostRect.top,
      right: hostRect.right,
      bottom: hostRect.bottom,
      width: hostRect.width,
      height: hostRect.height,
    },
  };
}

export function useMascotDirector() {
  const visibleCardsRef = useRef<Set<HTMLElement>>(new Set());
  const visibleHeadingsRef = useRef<Set<HTMLElement>>(new Set());

  useEffect(() => {
    const observed = new Set<HTMLElement>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const el = entry.target as HTMLElement;
          const isHeading = el.hasAttribute('data-section-heading');
          const targetSet = isHeading ? visibleHeadingsRef.current : visibleCardsRef.current;
          if (entry.isIntersecting) {
            targetSet.add(el);
          } else {
            targetSet.delete(el);
          }
        }
      },
      { threshold: 0.05 },
    );

    const syncObservedElements = () => {
      const elements = document.querySelectorAll<HTMLElement>(
        '[data-mascot-anchor], [data-section-heading]',
      );
      const currentSet = new Set(elements);

      for (const el of observed) {
        if (!currentSet.has(el) || !el.isConnected) {
          observer.unobserve(el);
          observed.delete(el);
          visibleCardsRef.current.delete(el);
          visibleHeadingsRef.current.delete(el);
        }
      }

      for (const el of elements) {
        if (!observed.has(el)) {
          observed.add(el);
          observer.observe(el);
        }
      }
    };

    syncObservedElements();

    let mutationTimer: number | undefined;
    const mutationObserver = new MutationObserver(() => {
      if (mutationTimer !== undefined) return;
      mutationTimer = window.setTimeout(() => {
        mutationTimer = undefined;
        syncObservedElements();
      }, 150);
    });

    const observeRoot = document.querySelector('.portfolio-page') ?? document.body;
    mutationObserver.observe(observeRoot, { childList: true, subtree: true });

    return () => {
      if (mutationTimer !== undefined) window.clearTimeout(mutationTimer);
      mutationObserver.disconnect();
      observer.disconnect();
      observed.clear();
      visibleCardsRef.current.clear();
      visibleHeadingsRef.current.clear();
    };
  }, []);

  const buildScenarioContext = useCallback((mascotSize: number): ScenarioContext => {
    const cardAnchors: AnchorBox[] = [];
    for (const el of visibleCardsRef.current) {
      const measured = measureAnchor(el, 'card');
      if (measured) cardAnchors.push(measured);
    }

    const headingAnchors: AnchorBox[] = [];
    for (const el of visibleHeadingsRef.current) {
      const measured = measureAnchor(el, 'heading');
      if (measured) headingAnchors.push(measured);
    }

    return {
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      mascotSize,
      seatOffsetY: ROBO_BEAR_SEAT_RATIO * mascotSize,
      cardAnchors,
      headingAnchors,
    };
  }, []);

  return {
    buildScenarioContext,
    getVisibleCounts: useCallback(
      () => ({
        cards: visibleCardsRef.current.size,
        headings: visibleHeadingsRef.current.size,
      }),
      [],
    ),
  };
}
