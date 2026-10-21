import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import { usePageVisibility } from '../../../hooks/usePageVisibility';
import { useSiteLocale } from '../../../i18n/locale-context';
import { useViewportVisibility } from '../../../hooks/useViewportVisibility';

export function PrecisionCarousel({ active = true }: { active?: boolean }) {
  const viewport = useViewportVisibility<HTMLSpanElement>();
  const { copy } = useSiteLocale();
  const values = copy.carousel.values;
  const [currentIndex, setCurrentIndex] = useState(0);
  const visible = usePageVisibility();
  const reducedMotion = useReducedMotion();
  const animating = active && visible && viewport.visible && !reducedMotion;
  const wordClass = 'portfolio-precision-word absolute left-0 top-0.5 font-medium leading-[1.1]';

  useEffect(() => {
    if (!animating) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % values.length);
    }, 2500);

    return () => clearInterval(interval);
  }, [values.length, animating]);

  return (
    <span ref={viewport.ref} className="inline-flex items-baseline gap-1">
      <span>{copy.carousel.prefix}</span>
      <span className="relative inline-block w-[90px] h-[1.1em]" style={{ verticalAlign: 'text-bottom' }}>
        {!animating ? <span className={wordClass}>{values[currentIndex]}</span> : <AnimatePresence initial={false} mode="wait">
          <motion.span
            key={currentIndex}
            initial={reducedMotion ? false : { y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: reducedMotion ? 0 : -20, opacity: 0 }}
            transition={{
              duration: reducedMotion ? 0 : 0.4,
              ease: [0.4, 0, 0.2, 1],
            }}
            className={wordClass}
          >
            {values[currentIndex]}
          </motion.span>
        </AnimatePresence>}
      </span>
    </span>
  );
}

export default PrecisionCarousel;
