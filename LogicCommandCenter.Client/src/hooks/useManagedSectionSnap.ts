import { RefObject, useEffect } from 'react';

const MOBILE_SNAP_QUERY = '(max-width: 1024px) and (pointer: coarse)';
const SETTLE_DELAY_MS = 180;
const SNAP_ANIMATION_MS = 260;
const POST_SNAP_HOLD_MS = 720;
const SNAP_THRESHOLD_PX = 56;
const EXIT_THRESHOLD_PX = 72;
const TALL_SECTION_BUFFER_PX = 24;

type Options = {
  containerRef: RefObject<HTMLElement | null>;
  sectionIds: readonly string[];
};

type SectionMetrics = {
  id: string;
  top: number;
  height: number;
};

export function useManagedSectionSnap({ containerRef, sectionIds }: Options) {
  useEffect(() => {
    const root = containerRef.current;
    if (!root) {
      return;
    }

    const mediaQuery = window.matchMedia(MOBILE_SNAP_QUERY);
    let touchActive = false;
    let lastDirection = 0;
    let lastScrollTop = root.scrollTop;
    let settleTimer: number | undefined;
    let restoreTimer: number | undefined;

    const setSnapType = (value: string) => {
      root.style.scrollSnapType = value;
    };

    const clearTimers = () => {
      if (settleTimer !== undefined) {
        window.clearTimeout(settleTimer);
      }

      if (restoreTimer !== undefined) {
        window.clearTimeout(restoreTimer);
      }
    };

    const getSections = (): SectionMetrics[] =>
      sectionIds
        .map((id) => document.getElementById(id))
        .filter((section): section is HTMLElement => section !== null)
        .map((section) => ({
          id: section.id,
          top: section.offsetTop,
          height: section.offsetHeight,
        }));

    const restoreManagedSnap = () => {
      if (mediaQuery.matches) {
        setSnapType('y proximity');
      } else {
        setSnapType('');
      }
    };

    const scheduleManagedSnapRestore = (delayMs: number) => {
      if (restoreTimer !== undefined) {
        window.clearTimeout(restoreTimer);
      }

      restoreTimer = window.setTimeout(restoreManagedSnap, delayMs);
    };

    const snapToSection = (sectionTop: number, holdAfterSnap: boolean) => {
      root.scrollTo({ top: sectionTop, behavior: 'smooth' });

      if (holdAfterSnap) {
        scheduleManagedSnapRestore(SNAP_ANIMATION_MS + POST_SNAP_HOLD_MS);
        setSnapType('none');
        return;
      }

      scheduleManagedSnapRestore(SNAP_ANIMATION_MS);
      setSnapType('y proximity');
    };

    const settleScroll = () => {
      if (!mediaQuery.matches || touchActive) {
        return;
      }

      const sections = getSections();
      if (sections.length === 0) {
        restoreManagedSnap();
        return;
      }

      const scrollTop = root.scrollTop;
      const viewportHeight = root.clientHeight;
      const sectionIndex = sections.findIndex((section, index) => {
        const nextTop = sections[index + 1]?.top ?? Number.POSITIVE_INFINITY;
        return scrollTop >= section.top && scrollTop < nextTop;
      });

      const currentIndex = sectionIndex === -1 ? sections.length - 1 : sectionIndex;
      const currentSection = sections[currentIndex];
      const previousSection = sections[currentIndex - 1];
      const nextSection = sections[currentIndex + 1];
      const sectionBottom = currentSection.top + currentSection.height;
      const maxScrollWithinSection = Math.max(currentSection.top, sectionBottom - viewportHeight);
      const isTallSection = currentSection.height > viewportHeight + TALL_SECTION_BUFFER_PX;
      const nearSectionStart = Math.abs(scrollTop - currentSection.top) <= SNAP_THRESHOLD_PX;
      const canAdvanceToNext =
        Boolean(nextSection) &&
        lastDirection > 0 &&
        scrollTop >= maxScrollWithinSection - EXIT_THRESHOLD_PX;
      const canRetreatToPrevious =
        Boolean(previousSection) &&
        lastDirection < 0 &&
        scrollTop <= currentSection.top + EXIT_THRESHOLD_PX;

      if (!isTallSection) {
        snapToSection(currentSection.top, false);
        return;
      }

      if (canRetreatToPrevious && previousSection) {
        snapToSection(previousSection.top, previousSection.height > viewportHeight + TALL_SECTION_BUFFER_PX);
        return;
      }

      if (canAdvanceToNext && nextSection) {
        snapToSection(nextSection.top, nextSection.height > viewportHeight + TALL_SECTION_BUFFER_PX);
        return;
      }

      if (nearSectionStart) {
        snapToSection(currentSection.top, true);
        return;
      }

      setSnapType('none');
      scheduleManagedSnapRestore(POST_SNAP_HOLD_MS);
    };

    const scheduleSettle = () => {
      if (settleTimer !== undefined) {
        window.clearTimeout(settleTimer);
      }

      settleTimer = window.setTimeout(settleScroll, SETTLE_DELAY_MS);
    };

    const handleScroll = () => {
      const nextScrollTop = root.scrollTop;
      const delta = nextScrollTop - lastScrollTop;

      if (Math.abs(delta) > 1) {
        lastDirection = delta > 0 ? 1 : -1;
        lastScrollTop = nextScrollTop;
      }

      if (mediaQuery.matches) {
        scheduleSettle();
      }
    };

    const handleTouchStart = () => {
      if (!mediaQuery.matches) {
        return;
      }

      touchActive = true;
      setSnapType('none');
      if (restoreTimer !== undefined) {
        window.clearTimeout(restoreTimer);
      }
    };

    const handleTouchEnd = () => {
      if (!mediaQuery.matches) {
        return;
      }

      touchActive = false;
      scheduleSettle();
    };

    const handleMediaChange = () => {
      clearTimers();
      touchActive = false;
      restoreManagedSnap();
    };

    restoreManagedSnap();
    root.addEventListener('scroll', handleScroll, { passive: true });
    root.addEventListener('touchstart', handleTouchStart, { passive: true });
    root.addEventListener('touchend', handleTouchEnd, { passive: true });
    root.addEventListener('touchcancel', handleTouchEnd, { passive: true });
    mediaQuery.addEventListener('change', handleMediaChange);

    return () => {
      clearTimers();
      root.style.removeProperty('scroll-snap-type');
      root.removeEventListener('scroll', handleScroll);
      root.removeEventListener('touchstart', handleTouchStart);
      root.removeEventListener('touchend', handleTouchEnd);
      root.removeEventListener('touchcancel', handleTouchEnd);
      mediaQuery.removeEventListener('change', handleMediaChange);
    };
  }, [containerRef, sectionIds]);
}
