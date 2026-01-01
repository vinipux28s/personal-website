import { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface GlowingParticle {
  id: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
}

// Hook to manage the glowing effect between contact elements
export function useContactGlow() {
  const [isGlowing, setIsGlowing] = useState(false);
  const [currentElementIndex, setCurrentElementIndex] = useState(0);
  const [particles, setParticles] = useState<GlowingParticle[]>([]);
  const particleIdRef = useRef(0);
  const animationRef = useRef<number | null>(null);

  // Contact element IDs in order
  const contactElementIds = [
    'contact-quick',
    'contact-share-feedback', 
    'contact-schedule',
    'contact-cv',
    'contact-github',
    'contact-linkedin',
    'contact-email'
  ];

  const startGlowSequence = useCallback(() => {
    setIsGlowing(true);
    setCurrentElementIndex(0);
    
    let index = 0;
    
    const animateNext = () => {
      if (index >= contactElementIds.length) {
        // Restart the sequence once
        index = 0;
        setTimeout(() => {
          setIsGlowing(false);
          setCurrentElementIndex(0);
          setParticles([]);
        }, 500);
        return;
      }

      setCurrentElementIndex(index);

      // Create particles flying between elements
      if (index < contactElementIds.length - 1) {
        const currentEl = document.getElementById(contactElementIds[index]);
        const nextEl = document.getElementById(contactElementIds[index + 1]);
        
        if (currentEl && nextEl) {
          const currentRect = currentEl.getBoundingClientRect();
          const nextRect = nextEl.getBoundingClientRect();
          
          // Create more particles for better effect
          const newParticles: GlowingParticle[] = [];
          for (let i = 0; i < 12; i++) {
            newParticles.push({
              id: particleIdRef.current++,
              x: currentRect.left + currentRect.width / 2,
              y: currentRect.top + currentRect.height / 2,
              targetX: nextRect.left + nextRect.width / 2,
              targetY: nextRect.top + nextRect.height / 2,
            });
          }
          setParticles(prev => [...prev.slice(-20), ...newParticles]);
          
          // Remove particles after animation (increased duration)
          setTimeout(() => {
            setParticles(prev => prev.filter(p => !newParticles.find(np => np.id === p.id)));
          }, 1200);
        }
      }

      index++;
      animationRef.current = window.setTimeout(animateNext, 900);
    };

    animateNext();

    return () => {
      if (animationRef.current) {
        clearTimeout(animationRef.current);
      }
    };
  }, []);

  const scrollToContactAndGlow = useCallback(() => {
    const contactSection = document.getElementById('contact');
    if (contactSection) {
      contactSection.scrollIntoView({ behavior: 'smooth' });
      
      // Start glow sequence after scroll completes
      setTimeout(() => {
        startGlowSequence();
      }, 800);
    }
  }, [startGlowSequence]);

  return {
    isGlowing,
    currentElementIndex,
    contactElementIds,
    particles,
    scrollToContactAndGlow,
    startGlowSequence,
  };
}

// Component to render glowing particles
export function GlowingParticles({ particles }: { particles: GlowingParticle[] }) {
  return (
    <div className="fixed inset-0 pointer-events-none z-50">
      <AnimatePresence>
        {particles.map((particle) => (
          <motion.div
            key={particle.id}
            initial={{ 
              x: particle.x - 6, 
              y: particle.y - 6, 
              opacity: 1, 
              scale: 1 
            }}
            animate={{ 
              x: particle.targetX - 6, 
              y: particle.targetY - 6, 
              opacity: [1, 1, 0.8, 0],
              scale: [1, 2, 1.5, 0.5]
            }}
            exit={{ opacity: 0 }}
            transition={{ 
              duration: 1.2, 
              ease: [0.4, 0, 0.2, 1],
              delay: Math.random() * 0.3
            }}
            className="absolute w-3 h-3 rounded-full bg-gradient-to-br from-[#0070f3] via-[#00a3ff] to-[#0070f3] shadow-[0_0_25px_rgba(0,112,243,1),0_0_40px_rgba(0,163,255,0.6)]"
          />
        ))}
      </AnimatePresence>
    </div>
  );
}

// Wrapper component for contact elements that should glow
interface GlowWrapperProps {
  id: string;
  isGlowing: boolean;
  currentElementIndex: number;
  contactElementIds: string[];
  children: React.ReactNode;
  className?: string;
}

export function GlowWrapper({ 
  id, 
  isGlowing, 
  currentElementIndex, 
  contactElementIds, 
  children,
  className = ''
}: GlowWrapperProps) {
  const elementIndex = contactElementIds.indexOf(id);
  const shouldGlow = isGlowing && elementIndex === currentElementIndex;

  return (
    <motion.div
      id={id}
      className={`relative ${className}`}
      animate={{
        boxShadow: shouldGlow 
          ? '0 0 40px rgba(0,112,243,0.9), 0 0 80px rgba(0,112,243,0.5), 0 0 120px rgba(0,163,255,0.3)'
          : '0 0 0px rgba(0,112,243,0)',
      }}
      transition={{ duration: 0.4 }}
    >
      {children}
      {shouldGlow && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ 
            opacity: [0, 1, 0.8, 1],
            scale: [0.95, 1.02, 1]
          }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
          className="absolute inset-0 rounded-lg ring-2 ring-[#0070f3] pointer-events-none shadow-[0_0_30px_rgba(0,112,243,0.8)]"
        />
      )}
    </motion.div>
  );
}

export default useContactGlow;
