import { RefObject, useEffect } from 'react';
import type { EmblaCarouselType } from 'embla-carousel';

const EDGE_THRESHOLD_PX = 8;
const WHEEL_THRESHOLD_PX = 48;
const TOUCH_THRESHOLD_PX = 72;

type Options = {
  emblaApi: EmblaCarouselType | undefined;
  scrollerRefs: RefObject<(HTMLDivElement | null)[]>;
  onSectionNavigate?: (index: number) => void;
};

type TouchState = {
  startY: number;
  lastY: number;
};

const SCROLLABLE_OVERFLOW_VALUES = new Set(['auto', 'scroll', 'overlay']);

function isScrollableY(element: HTMLElement) {
  const style = window.getComputedStyle(element);
  return (
    SCROLLABLE_OVERFLOW_VALUES.has(style.overflowY) &&
    element.scrollHeight > element.clientHeight
  );
}

function canScrollInDirection(element: HTMLElement, deltaY: number) {
  if (deltaY > 0) {
    return element.scrollTop + element.clientHeight < element.scrollHeight - EDGE_THRESHOLD_PX;
  }

  return element.scrollTop > EDGE_THRESHOLD_PX;
}

function hasNestedScrollableTarget(
  scroller: HTMLDivElement,
  target: EventTarget | null,
  deltaY: number
) {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  let current: HTMLElement | null = target;
  while (current && current !== scroller) {
    if (isScrollableY(current) && canScrollInDirection(current, deltaY)) {
      return true;
    }

    current = current.parentElement;
  }

  return false;
}

function isEditableTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return Boolean(target.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]'));
}

export function useEmblaSectionScroll({ emblaApi, scrollerRefs, onSectionNavigate }: Options) {
  useEffect(() => {
    if (!emblaApi) {
      return;
    }

    const cleanupCallbacks: Array<() => void> = [];

    const registerScroller = (scroller: HTMLDivElement | null, index: number) => {
      if (!scroller) {
        return;
      }

      let wheelCarry = 0;
      let touchState: TouchState | null = null;

      const atTop = () => scroller.scrollTop <= EDGE_THRESHOLD_PX;
      const atBottom = () =>
        scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop <= EDGE_THRESHOLD_PX;

      const scrollToNeighbor = (direction: -1 | 1) => {
        const targetIndex = index + direction;

        if (targetIndex < 0 || targetIndex >= emblaApi.scrollSnapList().length) {
          return;
        }

        emblaApi.scrollTo(targetIndex);
      };

      const handleWheel = (event: WheelEvent) => {
        if (Math.abs(event.deltaY) < Math.abs(event.deltaX)) {
          return;
        }

        if (hasNestedScrollableTarget(scroller, event.target, event.deltaY)) {
          wheelCarry = 0;
          return;
        }

        const tryingNext = event.deltaY > 0;
        const edgeReached = tryingNext ? atBottom() : atTop();

        if (!edgeReached) {
          wheelCarry = 0;
          return;
        }

        wheelCarry += event.deltaY;
        if (Math.abs(wheelCarry) < WHEEL_THRESHOLD_PX) {
          return;
        }

        event.preventDefault();
        scrollToNeighbor(tryingNext ? 1 : -1);
        wheelCarry = 0;
      };

      const handleTouchStart = (event: TouchEvent) => {
        const touch = event.touches[0];
        touchState = {
          startY: touch.clientY,
          lastY: touch.clientY,
        };
      };

      const handleTouchMove = (event: TouchEvent) => {
        if (!touchState) {
          return;
        }

        touchState.lastY = event.touches[0].clientY;
      };

      const handleTouchEnd = () => {
        if (!touchState) {
          return;
        }

        const deltaY = touchState.lastY - touchState.startY;
        const tryingNext = deltaY < 0;
        const edgeReached = tryingNext ? atBottom() : atTop();

        if (edgeReached && Math.abs(deltaY) >= TOUCH_THRESHOLD_PX) {
          scrollToNeighbor(tryingNext ? 1 : -1);
        }

        touchState = null;
      };

      scroller.addEventListener('wheel', handleWheel, { passive: false });
      scroller.addEventListener('touchstart', handleTouchStart, { passive: true });
      scroller.addEventListener('touchmove', handleTouchMove, { passive: true });
      scroller.addEventListener('touchend', handleTouchEnd, { passive: true });
      scroller.addEventListener('touchcancel', handleTouchEnd, { passive: true });

      cleanupCallbacks.push(() => {
        scroller.removeEventListener('wheel', handleWheel);
        scroller.removeEventListener('touchstart', handleTouchStart);
        scroller.removeEventListener('touchmove', handleTouchMove);
        scroller.removeEventListener('touchend', handleTouchEnd);
        scroller.removeEventListener('touchcancel', handleTouchEnd);
      });
    };

    scrollerRefs.current.forEach(registerScroller);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || isEditableTarget(event.target)) {
        return;
      }

      if (event.target instanceof HTMLElement && event.target.closest('[data-section-toc]')) {
        return;
      }

      const selectedIndex = emblaApi.selectedScrollSnap();
      const scroller = scrollerRefs.current[selectedIndex];
      const sectionCount = emblaApi.scrollSnapList().length;

      let targetIndex: number | null = null;

      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        const tryingNext = event.key === 'ArrowDown';
        if (scroller) {
          const atTop = scroller.scrollTop <= EDGE_THRESHOLD_PX;
          const atBottom =
            scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop <= EDGE_THRESHOLD_PX;
          const edgeReached = tryingNext ? atBottom : atTop;

          if (!edgeReached) {
            return;
          }
        }

        targetIndex = tryingNext
          ? Math.min(selectedIndex + 1, sectionCount - 1)
          : Math.max(selectedIndex - 1, 0);
      } else if (event.key === 'Home') {
        targetIndex = 0;
      } else if (event.key === 'End') {
        targetIndex = sectionCount - 1;
      } else {
        return;
      }

      if (targetIndex === null || targetIndex === selectedIndex) {
        return;
      }

      event.preventDefault();
      onSectionNavigate?.(targetIndex);
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      cleanupCallbacks.forEach((cleanup) => cleanup());
    };
  }, [emblaApi, onSectionNavigate, scrollerRefs]);
}
