import { lazy, Suspense, useEffect, useRef } from 'react';
import type { MutableRefObject, ReactNode } from 'react';
import type { Application } from '@splinetool/runtime';
import { Bot, Lightbulb, Sparkles } from 'lucide-react';
import type { AssistantPhase } from '../../../types/assistant';

const Spline = lazy(() => import('@splinetool/react-spline'));

interface ViniJrMascotProps {
  phase: AssistantPhase;
  compact?: boolean;
  className?: string;
  children: ReactNode;
}

const sceneUrl = import.meta.env.VITE_VINI_JR_SPLINE_SCENE_URL as string | undefined;

const FOREGROUND_HIDDEN_OBJECTS = ['Head', 'Body Elements'] as const;
const BACKGROUND_HIDDEN_OBJECTS = ['ARM_R', 'ARM_L'] as const;

export function ViniJrMascot({ phase, compact = false, className = '', children }: ViniJrMascotProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const foregroundAppRef = useRef<Application | null>(null);
  const backgroundAppRef = useRef<Application | null>(null);
  const hoverStartedRef = useRef(false);

  useEffect(() => {
    if (!sceneUrl) {
      return;
    }

    const intervalId = window.setInterval(() => {
      const viewers =
        (containerRef.current?.querySelectorAll('spline-viewer') as NodeListOf<Element & { shadowRoot?: ShadowRoot }>) ??
        [];
      let removedLogo = false;

      viewers.forEach((viewer) => {
        const logo = viewer.shadowRoot?.querySelector('#logo');
        if (logo) {
          logo.remove();
          removedLogo = true;
        }
      });

      if (removedLogo) {
        window.clearInterval(intervalId);
      }
    }, 100);

    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    const isThinking = phase === 'thinking';

    updateThinkingState(backgroundAppRef.current, isThinking);
    updateThinkingState(foregroundAppRef.current, isThinking);
  }, [phase]);

  const handleForegroundLoad = (splineApp: Application) => {
    foregroundAppRef.current = splineApp;
    hideObjects(splineApp, FOREGROUND_HIDDEN_OBJECTS);
    updateThinkingState(splineApp, phase === 'thinking');
    startHoverLoopIfReady(backgroundAppRef.current, foregroundAppRef.current, hoverStartedRef);
  };

  const handleBackgroundLoad = (splineApp: Application) => {
    backgroundAppRef.current = splineApp;
    hideObjects(splineApp, BACKGROUND_HIDDEN_OBJECTS);
    updateThinkingState(splineApp, phase === 'thinking');
    startHoverLoopIfReady(backgroundAppRef.current, foregroundAppRef.current, hoverStartedRef);
  };

  if (!sceneUrl) {
    return (
      <FallbackMascot compact={compact} className={className} phase={phase}>
        {children}
      </FallbackMascot>
    );
  }

  return (
    <div ref={containerRef} className={`relative isolate overflow-visible ${className}`}>
      <div className="pointer-events-none absolute inset-0 z-10 vini-jr-float" aria-hidden="true">
        <Suspense fallback={null}>
          <Spline
            scene={sceneUrl}
            onLoad={handleBackgroundLoad}
            renderOnDemand={false}
            className="h-full w-full"
            style={{ height: '100%', width: '100%' }}
          />
        </Suspense>
      </div>

      <div
        className={`relative z-20 flex h-full ${
          compact ? 'items-end justify-end px-3 pb-3' : 'items-end justify-center pt-20'
        }`}
      >
        {children}
      </div>

      <div className="pointer-events-none absolute inset-0 z-30 vini-jr-float" aria-hidden="true">
        <Suspense fallback={null}>
          <Spline
            scene={sceneUrl}
            onLoad={handleForegroundLoad}
            renderOnDemand={false}
            className="h-full w-full"
            style={{ height: '100%', width: '100%' }}
          />
        </Suspense>
      </div>
    </div>
  );
}

function hideObjects(splineApp: Application, objectNames: readonly string[]) {
  objectNames.forEach((objectName) => {
    const target = splineApp.findObjectByName(objectName);
    if (target) {
      target.visible = false;
    }
  });

  splineApp.requestRender();
}

function updateThinkingState(splineApp: Application | null, isThinking: boolean) {
  if (!splineApp) {
    return;
  }

  splineApp.setVariable('isThinking', isThinking);
  splineApp.requestRender();
}

function startHoverLoopIfReady(
  backgroundApp: Application | null,
  foregroundApp: Application | null,
  hoverStartedRef: MutableRefObject<boolean>,
) {
  if (hoverStartedRef.current || !backgroundApp || !foregroundApp) {
    return;
  }

  hoverStartedRef.current = true;

  window.requestAnimationFrame(() => {
    [backgroundApp, foregroundApp].forEach((app) => {
      try {
        app.emitEvent('start', 'Hover');
      } catch {
        app.play();
        return;
      }

      app.play();
    });
  });
}

function FallbackMascot({
  phase,
  compact,
  className,
  children,
}: {
  phase: AssistantPhase;
  compact: boolean;
  className: string;
  children: ReactNode;
}) {
  const isThinking = phase === 'thinking';
  const isSpeaking = phase === 'speaking';
  const glowClass = isThinking ? 'bg-sky-400/30' : isSpeaking ? 'bg-amber-300/25' : 'bg-[#0070f3]/20';

  return (
    <div className={`relative isolate overflow-visible ${className}`}>
      <div className="pointer-events-none absolute inset-0 z-10 vini-jr-float" aria-hidden="true">
        <div className={`absolute left-1/2 top-4 h-[58%] w-[58%] -translate-x-1/2 rounded-[34px] ${glowClass} blur-3xl`} />
        <div className="absolute left-1/2 top-6 flex h-[56%] w-[56%] -translate-x-1/2 items-start justify-center rounded-[34px] border border-cyan-300/25 bg-[linear-gradient(180deg,rgba(12,24,42,0.9),rgba(8,14,26,0.96))] pt-7 text-cyan-100 shadow-[0_28px_80px_rgba(0,0,0,0.35)]">
          <div className="absolute left-1/2 top-4 h-3 w-3 -translate-x-1/2 rounded-full bg-cyan-200 shadow-[0_0_18px_rgba(125,211,252,0.9)]" />
          <Bot className={compact ? 'h-12 w-12' : 'h-16 w-16'} strokeWidth={1.6} />
        </div>
      </div>

      <div
        className={`relative z-20 flex h-full ${
          compact ? 'items-end justify-end px-3 pb-3' : 'items-end justify-center pt-20'
        }`}
      >
        {children}
      </div>

      <div className="pointer-events-none absolute inset-0 z-30 vini-jr-float" aria-hidden="true">
        <div className="absolute left-[16%] top-[34%] h-16 w-16 rounded-full border border-cyan-200/30 bg-cyan-200/10 shadow-[0_0_28px_rgba(125,211,252,0.18)]" />
        <div className="absolute right-[16%] top-[34%] h-16 w-16 rounded-full border border-cyan-200/30 bg-cyan-200/10 shadow-[0_0_28px_rgba(125,211,252,0.18)]" />
        {isThinking && (
          <div className="absolute right-[21%] top-[28%] rounded-full border border-white/10 bg-black/40 p-2 text-cyan-100 backdrop-blur">
            <Sparkles className="h-4 w-4" />
          </div>
        )}
        {isSpeaking && (
          <div className="absolute right-[18%] top-[18%] rounded-full border border-amber-200/40 bg-amber-300/15 p-2 text-amber-100 shadow-[0_0_24px_rgba(252,211,77,0.55)] backdrop-blur">
            <Lightbulb className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
