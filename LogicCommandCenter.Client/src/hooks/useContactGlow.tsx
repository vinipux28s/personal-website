import { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface GlowingParticle {
  id: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  isSnapping: boolean;
}

interface LightningBolt {
  id: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  pathData: string;
}

// Generate electric arc path with random spikes and detours
function generateElectricArc(startX: number, startY: number, endX: number, endY: number): string {
  const segments = 20;
  const amplitude = 50; // Max deviation from straight line
  let path = `M ${startX} ${startY}`;
  
  // Add initial detour
  const initialDetourX = (Math.random() - 0.5) * 60;
  const initialDetourY = (Math.random() - 0.5) * 60;
  
  for (let i = 1; i <= segments; i++) {
    const t = i / segments;
    const baseX = startX + (endX - startX) * t;
    const baseY = startY + (endY - startY) * t;
    
    // Add major detours at 1/3 and 2/3 points
    let detourFactorX = 0;
    let detourFactorY = 0;
    
    if (t > 0.25 && t < 0.4) {
      detourFactorX = Math.sin((t - 0.25) * Math.PI * 6.67) * initialDetourX;
      detourFactorY = Math.sin((t - 0.25) * Math.PI * 6.67) * initialDetourY;
    } else if (t > 0.6 && t < 0.75) {
      detourFactorX = Math.sin((t - 0.6) * Math.PI * 6.67) * -initialDetourX * 0.7;
      detourFactorY = Math.sin((t - 0.6) * Math.PI * 6.67) * -initialDetourY * 0.7;
    }
    
    // Add random spikes
    const spikeAmplitude = amplitude * (1 - Math.abs(t - 0.5) * 1.5);
    const offsetX = (Math.random() - 0.5) * spikeAmplitude + detourFactorX;
    const offsetY = (Math.random() - 0.5) * spikeAmplitude + detourFactorY;
    
    path += ` L ${baseX + offsetX} ${baseY + offsetY}`;
  }
  
  path += ` L ${endX} ${endY}`;
  return path;
}

// Hook to manage the glowing effect between contact elements
export function useContactGlow() {
  const [isGlowing, setIsGlowing] = useState(false);
  const [currentElementIndex, setCurrentElementIndex] = useState(0);
  const [particles, setParticles] = useState<GlowingParticle[]>([]);
  const [lightningBolts, setLightningBolts] = useState<LightningBolt[]>([]);
  const particleIdRef = useRef(0);
  const lightningIdRef = useRef(0);
  const animationRef = useRef<number | null>(null);

  // Contact element IDs in order
  const contactElementIds = [
    'contact-quick',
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
          setLightningBolts([]);
        }, 500);
        return;
      }

      setCurrentElementIndex(index);

      // Create particles and lightning flying between elements
      if (index < contactElementIds.length - 1) {
        const currentEl = document.getElementById(contactElementIds[index]);
        const nextEl = document.getElementById(contactElementIds[index + 1]);
        
        if (currentEl && nextEl) {
          const currentRect = currentEl.getBoundingClientRect();
          const nextRect = nextEl.getBoundingClientRect();
          
          const startX = currentRect.left + currentRect.width / 2;
          const startY = currentRect.top + currentRect.height / 2;
          const endX = nextRect.left + nextRect.width / 2;
          const endY = nextRect.top + nextRect.height / 2;
          
          // Create lightning bolts
          const newBolts: LightningBolt[] = [];
          for (let i = 0; i < 3; i++) {
            newBolts.push({
              id: lightningIdRef.current++,
              startX,
              startY,
              endX,
              endY,
              pathData: generateElectricArc(startX, startY, endX, endY)
            });
          }
          setLightningBolts(prev => [...prev.slice(-6), ...newBolts]);
          
          // Create energy particles with snapping behavior
          const newParticles: GlowingParticle[] = [];
          for (let i = 0; i < 20; i++) {
            newParticles.push({
              id: particleIdRef.current++,
              x: startX,
              y: startY,
              targetX: endX,
              targetY: endY,
              isSnapping: i % 4 === 0 // Some particles will snap
            });
          }
          setParticles(prev => [...prev.slice(-40), ...newParticles]);
          
          // Remove particles and bolts after animation
          setTimeout(() => {
            setParticles(prev => prev.filter(p => !newParticles.find(np => np.id === p.id)));
            setLightningBolts(prev => prev.filter(b => !newBolts.find(nb => nb.id === b.id)));
          }, 1400);
        }
      }

      index++;
      animationRef.current = window.setTimeout(animateNext, 1100);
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
    lightningBolts,
    scrollToContactAndGlow,
    startGlowSequence,
  };
}

// Component to render glowing particles and lightning
export function GlowingParticles({ particles, lightningBolts }: { particles: GlowingParticle[], lightningBolts: LightningBolt[] }) {
  return (
    <>
      {/* Lightning bolts */}
      <svg className="fixed inset-0 pointer-events-none z-50" style={{ width: '100%', height: '100%' }}>
        <AnimatePresence>
          {lightningBolts.map((bolt) => (
            <motion.path
              key={bolt.id}
              d={bolt.pathData}
              initial={{ pathLength: 0, opacity: 1 }}
              animate={{ 
                pathLength: [0, 1, 1, 0],
                opacity: [1, 1, 0.5, 0]
              }}
              exit={{ opacity: 0 }}
              transition={{ 
                duration: 0.8, 
                ease: [0.4, 0, 0.2, 1],
                times: [0, 0.3, 0.7, 1]
              }}
              stroke="url(#purpleGradient)"
              strokeWidth="2"
              fill="none"
              filter="url(#glow)"
            />
          ))}
        </AnimatePresence>
        <defs>
          <linearGradient id="purpleGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#a855f7" stopOpacity="1" />
            <stop offset="50%" stopColor="#c084fc" stopOpacity="1" />
            <stop offset="100%" stopColor="#e879f9" stopOpacity="1" />
          </linearGradient>
          <filter id="glow">
            <feGaussianBlur stdDeviation="6" result="coloredBlur"/>
            <feMerge>
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>
      </svg>
      
      {/* Energy particles */}
      <div className="fixed inset-0 pointer-events-none z-50">
        <AnimatePresence>
          {particles.map((particle) => (
            <motion.div
              key={particle.id}
              className="absolute w-4 h-4 rounded-full bg-gradient-to-br from-purple-400 via-purple-500 to-fuchsia-500 shadow-[0_0_30px_rgba(168,85,247,1),0_0_60px_rgba(192,132,252,1),0_0_90px_rgba(232,121,249,0.6)] pointer-events-none"
              initial={{ 
                x: particle.x - 8, 
                y: particle.y - 8, 
                opacity: 1, 
                scale: 1 
              }}
              animate={particle.isSnapping ? {
                // Snapping behavior: stick, stretch, snap
                x: [
                  particle.x - 8,
                  particle.x + (particle.targetX - particle.x) * 0.3,
                  particle.x + (particle.targetX - particle.x) * 0.7,
                  particle.targetX - 8
                ],
                y: [
                  particle.y - 8,
                  particle.y + (particle.targetY - particle.y) * 0.3,
                  particle.y + (particle.targetY - particle.y) * 0.7,
                  particle.targetY - 8
                ],
                opacity: [1, 1, 0.8, 0],
                scale: [1, 1.5, 2.5, 0.5],
              } : {
                // Smooth flow
                x: particle.targetX - 8,
                y: particle.targetY - 8,
                opacity: [1, 1, 0.6, 0],
                scale: [1, 2, 1.5, 0.5]
              }}
              exit={{ opacity: 0 }}
              transition={particle.isSnapping ? {
                duration: 1.4,
                ease: [0.4, 0, 0.2, 1],
                times: [0, 0.5, 0.85, 1], // Stick longer, then snap
                delay: Math.random() * 0.2
              } : {
                duration: 1.2,
                ease: [0.4, 0, 0.2, 1],
                delay: Math.random() * 0.3
              }}
              className="absolute w-2 h-2 rounded-full bg-gradient-to-br from-purple-400 via-purple-500 to-fuchsia-500 shadow-[0_0_20px_rgba(168,85,247,1),0_0_40px_rgba(192,132,252,0.8),0_0_60px_rgba(232,121,249,0.4)]"
            />
          ))}
        </AnimatePresence>
      </div>
    </>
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
  const isPrevious = isGlowing && elementIndex === currentElementIndex - 1;

  return (
    <motion.div
      id={id}
      className={`relative ${className}`}
      animate={{
        boxShadow: shouldGlow 
          ? '0 0 40px rgba(168,85,247,0.9), 0 0 80px rgba(192,132,252,0.6), 0 0 120px rgba(232,121,249,0.3)'
          : isPrevious
          ? '0 0 20px rgba(168,85,247,0.4), 0 0 40px rgba(192,132,252,0.2)'
          : '0 0 0px rgba(168,85,247,0)',
      }}
      transition={{ 
        duration: shouldGlow ? 0.5 : 0.3,
        ease: shouldGlow ? [0.4, 0, 0.2, 1] : 'easeOut'
      }}
    >
      {children}
      {shouldGlow && (
        <>
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ 
              opacity: [0, 1, 0.9, 1, 0.8],
              scale: [0.9, 1.05, 1, 1.02, 1]
            }}
            exit={{ opacity: 0 }}
            transition={{ 
              duration: 0.8,
              times: [0, 0.2, 0.5, 0.7, 1],
              ease: [0.4, 0, 0.2, 1]
            }}
            className="absolute inset-0 rounded-lg ring-2 ring-purple-500 pointer-events-none shadow-[0_0_60px_rgba(168,85,247,1),0_0_100px_rgba(192,132,252,0.8)]"
          />
          {/* Abstract angular lightning elements around edges */}
          {[...Array(6)].map((_, i) => {
            const angle = (i * Math.PI * 2) / 6;
            const startX = Math.cos(angle) * 40 + 50;
            const startY = Math.sin(angle) * 40 + 50;
            const endX = Math.cos(angle) * 60 + 50;
            const endY = Math.sin(angle) * 60 + 50;
            const midX = (startX + endX) / 2 + (Math.random() - 0.5) * 20;
            const midY = (startY + endY) / 2 + (Math.random() - 0.5) * 20;
            
            return (
              <motion.svg
                key={i}
                initial={{ opacity: 0 }}
                animate={{ 
                  opacity: [0, 1, 0.8, 0],
                }}
                transition={{
                  duration: 0.5,
                  delay: i * 0.08,
                  repeat: 1,
                  ease: 'easeOut'
                }}
                className="absolute inset-0 pointer-events-none"
                style={{ width: '100%', height: '100%' }}
              >
                <polyline
                  points={`${startX}%,${startY}% ${midX}%,${midY}% ${endX}%,${endY}%`}
                  fill="none"
                  stroke="url(#purpleGradient)"
                  strokeWidth="1.5"
                  className="drop-shadow-[0_0_8px_rgba(168,85,247,1)]"
                />
              </motion.svg>
            );
          })}
        </>
      )}
      {isPrevious && (
        <motion.div
          initial={{ opacity: 1 }}
          animate={{ opacity: [1, 0.5, 0] }}
          transition={{ duration: 0.5 }}
          className="absolute inset-0 rounded-lg ring-1 ring-purple-500/30 pointer-events-none"
        />
      )}
    </motion.div>
  );
}

export default useContactGlow;
