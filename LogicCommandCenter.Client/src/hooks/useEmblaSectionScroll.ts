import { RefObject, useEffect } from 'react';
import type { EmblaCarouselType } from 'embla-carousel';

const EDGE_THRESHOLD_PX = 8;
const WHEEL_THRESHOLD_PX = 48;
const TOUCH_THRESHOLD_PX = 72;

type Options = {
  emblaApi: EmblaCarouselType | undefined;
  scrollerRefs: RefObject<(HTMLDivElement | null)[]>;
};

type TouchState = {
  startY: number;
  lastY: number;
};

export function useEmblaSectionScroll({ emblaApi, scrollerRefs }: Options) {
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

    return () => {
      cleanupCallbacks.forEach((cleanup) => cleanup());
    };
  }, [emblaApi, scrollerRefs]);
}
