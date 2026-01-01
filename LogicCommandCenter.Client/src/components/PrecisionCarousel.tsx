import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';

const VALUES = [
  'precision',
  'passion',
  'creativity',
  'excellence',
  'innovation',
  'dedication',
  'vision',
  'purpose',
];

export function PrecisionCarousel() {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % VALUES.length);
    }, 2500);

    return () => clearInterval(interval);
  }, []);

  return (
    <span className="inline-flex items-baseline gap-1">
      <span>Engineering with</span>
      <span className="relative inline-block w-[90px] h-[1em] align-baseline" style={{ verticalAlign: 'baseline' }}>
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
            className="absolute left-0 bottom-0 text-[#0070f3] font-medium leading-none"
          >
            {VALUES[currentIndex]}
          </motion.span>
        </AnimatePresence>
      </span>
    </span>
  );
}

export default PrecisionCarousel;
