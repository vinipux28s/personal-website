import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Bot, Lightbulb, Sparkles } from 'lucide-react';
import type { AssistantPhase } from '../../../types/assistant';

const Spline = lazy(() => import('@splinetool/react-spline'));

type SplineVariableValue = string | number | boolean;

interface SplineApplication {
  setVariable?: (name: string, value: SplineVariableValue) => void;
  setVariables?: (variables: Record<string, SplineVariableValue>) => void;
  play?: () => void;
}

interface ViniJrMascotProps {
  phase: AssistantPhase;
  compact?: boolean;
  className?: string;
}

const sceneUrl = import.meta.env.VITE_VINI_JR_SPLINE_SCENE_URL as string | undefined;

export function ViniJrMascot({ phase, compact = false, className = '' }: ViniJrMascotProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const splineRef = useRef<SplineApplication | null>(null);
  const [isSplineReady, setIsSplineReady] = useState(false);
  const sizeClass = compact ? 'h-24 w-24' : 'h-32 w-32';

  useEffect(() => {
    if (!splineRef.current || !isSplineReady) {
      return;
    }

    const variables = {
      isThinking: phase === 'thinking',
      isSpeaking: phase === 'speaking',
    };

    try {
      if (splineRef.current.setVariables) {
        splineRef.current.setVariables(variables);
      } else {
        splineRef.current.setVariable?.('isThinking', variables.isThinking);
        splineRef.current.setVariable?.('isSpeaking', variables.isSpeaking);
      }
    } catch (error) {
      console.warn('Failed to update Vini jr. Spline variables:', error);
    }
  }, [isSplineReady, phase]);

  useEffect(() => {
    if (!sceneUrl) {
      return;
    }

    const intervalId = window.setInterval(() => {
      const viewer = containerRef.current?.querySelector('spline-viewer');
      const logo = viewer?.shadowRoot?.querySelector('#logo');

      if (logo) {
        logo.remove();
        window.clearInterval(intervalId);
      }
    }, 100);

    return () => window.clearInterval(intervalId);
  }, []);

  const handleLoad = (splineApp: SplineApplication) => {
    splineRef.current = splineApp;
    splineApp.play?.();
    setIsSplineReady(true);
  };

  if (!sceneUrl) {
    return <FallbackMascot phase={phase} compact={compact} className={className} />;
  }

  return (
    <motion.div
      ref={containerRef}
      className={`relative ${sizeClass} ${className}`}
      animate={{ y: [0, -7, 0] }}
      transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
    >
      <Suspense fallback={<FallbackMascot phase={phase} compact={compact} />}>
        <Spline
          scene={sceneUrl}
          onLoad={handleLoad}
          renderOnDemand={false}
          className="h-full w-full"
          style={{ height: '100%', width: '100%' }}
        />
      </Suspense>
    </motion.div>
  );
}

function FallbackMascot({
  phase,
  compact = false,
  className = '',
}: {
  phase: AssistantPhase;
  compact?: boolean;
  className?: string;
}) {
  const sizeClass = compact ? 'h-24 w-24' : 'h-32 w-32';
  const isThinking = phase === 'thinking';
  const isSpeaking = phase === 'speaking';
  const isError = phase === 'error';

  return (
    <motion.div
      className={`relative flex ${sizeClass} items-center justify-center ${className}`}
      animate={{ y: [0, -7, 0] }}
      transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
      aria-hidden="true"
    >
      <motion.div
        className={`absolute inset-4 rounded-full blur-2xl ${
          isError ? 'bg-red-500/25' : isSpeaking ? 'bg-cyan-400/30' : 'bg-[#0070f3]/25'
        }`}
        animate={{ opacity: [0.45, 0.85, 0.45], scale: [0.9, 1.08, 0.9] }}
        transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
      />

      <motion.div
        className={`relative flex h-[72%] w-[72%] items-center justify-center rounded-[26px] border backdrop-blur-xl ${
          isError
            ? 'border-red-400/40 bg-red-500/15 text-red-100'
            : 'border-cyan-300/35 bg-gradient-to-br from-[#133252]/95 via-[#0d1729]/95 to-[#09111f]/95 text-cyan-100'
        } shadow-[0_18px_60px_rgba(0,0,0,0.35)]`}
        animate={
          isThinking
            ? { rotate: [-2, 2, -2] }
            : isSpeaking
              ? { rotate: [-3, 3, -1, 2, -3] }
              : { rotate: [0, 1.5, 0] }
        }
        transition={{ duration: isSpeaking ? 0.9 : 2.2, repeat: Infinity, ease: 'easeInOut' }}
      >
        <div className="absolute -top-2 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-cyan-200 shadow-[0_0_18px_rgba(125,211,252,0.9)]" />
        <Bot className={compact ? 'h-10 w-10' : 'h-12 w-12'} strokeWidth={1.8} />
        <div className="absolute bottom-3 flex gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-cyan-200/80" />
          <span className="h-1.5 w-1.5 rounded-full bg-cyan-200/50" />
          <span className="h-1.5 w-1.5 rounded-full bg-cyan-200/80" />
        </div>
      </motion.div>

      {isThinking && (
        <motion.div
          className="absolute right-4 top-4 rounded-full border border-white/10 bg-black/40 p-2 text-cyan-100 backdrop-blur"
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: [0.9, 1.08, 0.9] }}
          transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
        >
          <Sparkles className="h-4 w-4" />
        </motion.div>
      )}

      {isSpeaking && (
        <motion.div
          className="absolute -top-1 right-2 rounded-full border border-amber-200/40 bg-amber-300/15 p-2 text-amber-100 shadow-[0_0_24px_rgba(252,211,77,0.55)] backdrop-blur"
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 420, damping: 18 }}
        >
          <Lightbulb className="h-5 w-5" />
        </motion.div>
      )}
    </motion.div>
  );
}
