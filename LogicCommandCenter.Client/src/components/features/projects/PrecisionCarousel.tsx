import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useSiteLocale } from '../../../i18n/locale-context';

export function PrecisionCarousel() {
  const { copy } = useSiteLocale();
  const values = copy.carousel.values;
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % values.length);
    }, 2500);

    return () => clearInterval(interval);
  }, [values.length]);

  return (
    <span className="inline-flex items-baseline gap-1">
      <span>{copy.carousel.prefix}</span>
      <span className="relative inline-block w-[90px] h-[1.1em]" style={{ verticalAlign: 'text-bottom' }}>
        <AnimatePresence mode="wait">
          <motion.span
            key={currentIndex}
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -20, opacity: 0 }}
            transition={{
              duration: 0.4,
              ease: [0.4, 0, 0.2, 1],
            }}
            className="absolute left-0 top-0.5 text-[#0070f3] font-medium leading-[1.1]"
          >
            {values[currentIndex]}
          </motion.span>
        </AnimatePresence>
      </span>
    </span>
  );
}

export default PrecisionCarousel;
