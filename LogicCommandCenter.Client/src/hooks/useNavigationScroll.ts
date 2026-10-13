import { useEffect, useState, type RefObject } from 'react';
import type { EmblaCarouselType } from 'embla-carousel';

type Options = {
  emblaApi: EmblaCarouselType | undefined;
  scrollerRefs: RefObject<(HTMLDivElement | null)[]>;
};

export function useNavigationScroll({ emblaApi, scrollerRefs }: Options) {
  const [isAtTop, setIsAtTop] = useState(true);

  useEffect(() => {
    if (!emblaApi) return;
    const update = () => {
      const index = emblaApi.selectedScrollSnap();
      setIsAtTop(index === 0 && (scrollerRefs.current[index]?.scrollTop ?? 0) <= 8);
    };
    const onScroll = (event: Event) => {
      if (event.currentTarget === scrollerRefs.current[emblaApi.selectedScrollSnap()]) update();
    };
    const scrollers = scrollerRefs.current.filter((scroller): scroller is HTMLDivElement => scroller !== null);
    update();
    scrollers.forEach(scroller => scroller.addEventListener('scroll', onScroll, { passive: true }));
    emblaApi.on('select', update);
    emblaApi.on('reInit', update);
    return () => {
      scrollers.forEach(scroller => scroller.removeEventListener('scroll', onScroll));
      emblaApi.off('select', update);
      emblaApi.off('reInit', update);
    };
  }, [emblaApi, scrollerRefs]);

  return { isAtTop };
}
