import { useEffect, useState, type RefObject } from 'react';
import type { EmblaCarouselType } from 'embla-carousel';

type Options = {
  emblaApi: EmblaCarouselType | undefined;
  scrollerRefs: RefObject<(HTMLDivElement | null)[]>;
};

const COLLAPSE_DISTANCE = 140;
const COLLAPSE_DELAY = 400;

export function useNavigationScroll({ emblaApi, scrollerRefs }: Options) {
  const [collapsed, setCollapsed] = useState(false);
  const [isAtTop, setIsAtTop] = useState(true);

  useEffect(() => {
    if (!emblaApi) return;
    let previousProgress = 0;
    let downwardDistance = 0;
    let downwardSince = 0;
    let collapseTimer: number | undefined;

    const cancelCollapse = () => {
      window.clearTimeout(collapseTimer);
      collapseTimer = undefined;
    };

    const readPosition = () => {
      const index = emblaApi.selectedScrollSnap();
      const offset = scrollerRefs.current[index]?.scrollTop ?? 0;
      return { progress: index * window.innerHeight + offset, atTop: index === 0 && offset <= 8 };
    };

    const update = () => {
      const { progress, atTop } = readPosition();
      const delta = progress - previousProgress;
      previousProgress = progress;
      setIsAtTop(atTop);

      if (atTop || delta < -3) {
        cancelCollapse();
        downwardDistance = 0;
        downwardSince = 0;
        setCollapsed(false);
      } else if (delta > 1) {
        if (downwardDistance === 0) downwardSince = performance.now();
        downwardDistance += delta;
        if (downwardDistance >= COLLAPSE_DISTANCE && collapseTimer === undefined) {
          collapseTimer = window.setTimeout(() => {
            collapseTimer = undefined;
            setCollapsed(true);
          }, Math.max(0, COLLAPSE_DELAY - (performance.now() - downwardSince)));
        }
      }
    };

    const onScroll = (event: Event) => {
      if (event.currentTarget === scrollerRefs.current[emblaApi.selectedScrollSnap()]) update();
    };

    const initial = readPosition();
    previousProgress = initial.progress;
    setIsAtTop(initial.atTop);
    setCollapsed(!initial.atTop);
    const scrollers = scrollerRefs.current.filter((scroller): scroller is HTMLDivElement => scroller !== null);
    scrollers.forEach(scroller => scroller.addEventListener('scroll', onScroll, { passive: true }));
    emblaApi.on('select', update);
    emblaApi.on('reInit', update);
    return () => {
      cancelCollapse();
      scrollers.forEach(scroller => scroller.removeEventListener('scroll', onScroll));
      emblaApi.off('select', update);
      emblaApi.off('reInit', update);
    };
  }, [emblaApi, scrollerRefs]);

  return { collapsed, isAtTop };
}
