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
    let previousIndex = emblaApi.selectedScrollSnap();
    let previousOffset = scrollerRefs.current[previousIndex]?.scrollTop ?? 0;
    let downwardDistance = 0;
    let upwardDistance = 0;
    let downwardSince = 0;
    let collapseTimer: number | undefined;
    let collapseApplied = false;

    const cancelCollapse = () => {
      window.clearTimeout(collapseTimer);
      collapseTimer = undefined;
    };

    const readPosition = () => {
      const index = emblaApi.selectedScrollSnap();
      const offset = scrollerRefs.current[index]?.scrollTop ?? 0;
      return { index, offset, atTop: index === 0 && offset <= 8 };
    };

    const update = () => {
      const { index, offset, atTop } = readPosition();
      // A section can be taller than the viewport; changing slides still follows its index.
      const delta = index === previousIndex ? offset - previousOffset : Math.sign(index - previousIndex) * window.innerHeight;
      previousIndex = index;
      previousOffset = offset;
      setIsAtTop(atTop);

      if (atTop) {
        cancelCollapse();
        downwardDistance = 0;
        upwardDistance = 0;
        downwardSince = 0;
        collapseApplied = false;
        setCollapsed(false);
      } else if (delta < 0) {
        cancelCollapse();
        downwardDistance = 0;
        downwardSince = 0;
        upwardDistance -= delta;
        if (upwardDistance >= 8) {
          collapseApplied = false;
          setCollapsed(false);
        }
      } else if (delta > 0) {
        upwardDistance = 0;
        if (downwardDistance === 0) downwardSince = performance.now();
        downwardDistance += delta;
        if (downwardDistance >= COLLAPSE_DISTANCE && collapseTimer === undefined && !collapseApplied) {
          collapseTimer = window.setTimeout(() => {
            collapseTimer = undefined;
            collapseApplied = true;
            setCollapsed(true);
          }, Math.max(0, COLLAPSE_DELAY - (performance.now() - downwardSince)));
        }
      }
    };

    const onScroll = (event: Event) => {
      if (event.currentTarget === scrollerRefs.current[emblaApi.selectedScrollSnap()]) update();
    };

    const initial = readPosition();
    previousIndex = initial.index;
    previousOffset = initial.offset;
    collapseApplied = !initial.atTop;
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
