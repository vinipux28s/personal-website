import { AnimatePresence, motion } from 'motion/react';
import { cn } from '@/lib/utils';
import { useReducedMotion } from '@/hooks/useReducedMotion';

export interface StackedImageCard {
  id: string;
  image: string;
  title: string;
}

// Adapted from the supplied 21st.dev StackedCardsInteraction: images only,
// permanently spread, with project identity preserved between selections.
export function StackedCardsInteraction({ cards, className, spreadDistance = 24, rotationAngle = 5 }: {
  cards: StackedImageCard[];
  className?: string;
  spreadDistance?: number;
  rotationAngle?: number;
}) {
  const reducedMotion = useReducedMotion();

  return (
    <div className={cn('project-image-stack', className)}>
      <AnimatePresence initial={false}>
        {cards.slice(0, 3).map((card, index) => {
          const offset = index === 1 ? -spreadDistance : index === 2 ? spreadDistance : 0;
          const rotation = index === 1 ? -rotationAngle : index === 2 ? rotationAngle : 0;
          return (
            <motion.div
              key={card.id}
              className="project-image-stack-card"
              style={{ zIndex: 3 - index }}
              initial={{ opacity: 0, transform: 'translateY(8px) scale(0.97)' }}
              animate={{ opacity: 1, transform: `translate(${offset}px, ${index * -10}px) rotate(${rotation}deg) scale(${1 - index * 0.04})` }}
              exit={{ opacity: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.28, ease: [0.23, 1, 0.32, 1] }}
              aria-hidden={index !== 0}
              data-project-image={card.id}
            >
              <img src={card.image} alt={index === 0 ? card.title : ''} width={960} height={600} loading="lazy" decoding="async" />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
