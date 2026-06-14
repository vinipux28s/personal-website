import { lazy, Suspense, useEffect, useRef } from 'react';
import type { CSSProperties, MutableRefObject, ReactNode } from 'react';
import type { Application } from '@splinetool/runtime';
import { Bot, Lightbulb, Sparkles } from 'lucide-react';
import type { AssistantPhase } from '../../../types/assistant';

const Spline = lazy(() => import('@splinetool/react-spline'));

type ViniJrMascotVariant = 'compact' | 'expanded';
type ViniJrMascotLayer = 'background' | 'foreground';

interface ViniJrMascotProps {
  phase: AssistantPhase;
  variant?: ViniJrMascotVariant;
  className?: string;
  children?: ReactNode;
}

const sceneUrl = import.meta.env.VITE_VINI_JR_SPLINE_SCENE_URL as string | undefined;

const HEAD_OBJECT = 'Head';
const BODY_OBJECT = 'Body Elements';
const ARM_LEFT_OBJECT = 'ARM_L';
const ARM_RIGHT_OBJECT = 'ARM_R';
const headPoseCache = new WeakMap<Application, { y: number; z: number }>();

const VARIANT_CONFIG: Record<
  ViniJrMascotVariant,
  {
    backgroundHiddenObjects: readonly string[];
    foregroundHiddenObjects: readonly string[];
    backgroundStyle: CSSProperties;
    foregroundStyle: CSSProperties;
    showForeground: boolean;
    containerClassName: string;
    contentClassName: string;
    headRotationOffset: {
      y: number;
      z: number;
    };
  }
> = {
  compact: {
    backgroundHiddenObjects: [BODY_OBJECT, ARM_LEFT_OBJECT, ARM_RIGHT_OBJECT],
    foregroundHiddenObjects: [HEAD_OBJECT, BODY_OBJECT, ARM_LEFT_OBJECT, ARM_RIGHT_OBJECT],
    backgroundStyle: {
      transform: 'translate3d(12%, -2%, 0) scale(1.96)',
      transformOrigin: 'center bottom',
    },
    foregroundStyle: {
      transform: 'translate3d(12%, -2%, 0) scale(1.96)',
      transformOrigin: 'center bottom',
    },
    showForeground: false,
    containerClassName: 'overflow-hidden',
    contentClassName: 'items-end justify-center',
    headRotationOffset: {
      y: 0.18,
      z: -0.04,
    },
  },
  expanded: {
    backgroundHiddenObjects: [ARM_LEFT_OBJECT, ARM_RIGHT_OBJECT],
    foregroundHiddenObjects: [HEAD_OBJECT, BODY_OBJECT],
    backgroundStyle: {
      transform: 'translate3d(-9%, -4%, 0) scale(1.08)',
      transformOrigin: 'center bottom',
    },
    foregroundStyle: {
      transform: 'translate3d(-9%, -4%, 0) scale(1.08)',
      transformOrigin: 'center bottom',
    },
    showForeground: true,
    containerClassName: 'overflow-visible',
    contentClassName: 'items-end justify-end pl-10 pr-1 pb-3 sm:pl-16 sm:pr-2 sm:pb-4',
    headRotationOffset: {
      y: 0.14,
      z: -0.03,
    },
  },
};

export function ViniJrMascot({
  phase,
  variant = 'expanded',
  className = '',
  children,
}: ViniJrMascotProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const foregroundAppRef = useRef<Application | null>(null);
  const backgroundAppRef = useRef<Application | null>(null);
  const hoverStartedRef = useRef(false);
  const variantConfig = VARIANT_CONFIG[variant];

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

  useEffect(() => {
    applySceneVariant(backgroundAppRef.current, 'background', variant);
    applySceneVariant(foregroundAppRef.current, 'foreground', variant);
  }, [variant]);

  const handleForegroundLoad = (splineApp: Application) => {
    foregroundAppRef.current = splineApp;
    applySceneVariant(splineApp, 'foreground', variant);
    updateThinkingState(splineApp, phase === 'thinking');
    startHoverLoopIfReady(backgroundAppRef.current, foregroundAppRef.current, hoverStartedRef);
  };

  const handleBackgroundLoad = (splineApp: Application) => {
    backgroundAppRef.current = splineApp;
    applySceneVariant(splineApp, 'background', variant);
    updateThinkingState(splineApp, phase === 'thinking');
    startHoverLoopIfReady(backgroundAppRef.current, foregroundAppRef.current, hoverStartedRef);
  };

  if (!sceneUrl) {
    return (
      <FallbackMascot variant={variant} className={className} phase={phase}>
        {children}
      </FallbackMascot>
    );
  }

  return (
    <div ref={containerRef} className={`relative isolate ${variantConfig.containerClassName} ${className}`}>
      <div className="pointer-events-none absolute inset-0 z-10" aria-hidden="true" style={variantConfig.backgroundStyle}>
        <div className="h-full w-full vini-jr-float">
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
      </div>

      {children ? <div className={`relative z-20 flex h-full ${variantConfig.contentClassName}`}>{children}</div> : null}

      {variantConfig.showForeground ? (
        <div
          className="pointer-events-none absolute inset-0 z-30"
          aria-hidden="true"
          style={variantConfig.foregroundStyle}
        >
          <div className="h-full w-full vini-jr-float">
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
      ) : null}
    </div>
  );
}

function applySceneVariant(
  splineApp: Application | null,
  layer: ViniJrMascotLayer,
  variant: ViniJrMascotVariant,
) {
  if (!splineApp) {
    return;
  }

  const { backgroundHiddenObjects, foregroundHiddenObjects, headRotationOffset } = VARIANT_CONFIG[variant];
  const hiddenObjects = layer === 'foreground' ? foregroundHiddenObjects : backgroundHiddenObjects;

  showObjects(splineApp, [HEAD_OBJECT, BODY_OBJECT, ARM_LEFT_OBJECT, ARM_RIGHT_OBJECT]);
  hideObjects(splineApp, hiddenObjects);

  straightenHeadPose(splineApp, headRotationOffset);
  splineApp.requestRender();
}

function hideObjects(splineApp: Application, objectNames: readonly string[]) {
  objectNames.forEach((objectName) => {
    const target = splineApp.findObjectByName(objectName);
    if (target) {
      target.visible = false;
    }
  });
}

function showObjects(splineApp: Application, objectNames: readonly string[]) {
  objectNames.forEach((objectName) => {
    const target = splineApp.findObjectByName(objectName);
    if (target) {
      target.visible = true;
    }
  });
}

function straightenHeadPose(
  splineApp: Application,
  headRotationOffset: {
    y: number;
    z: number;
  },
) {
  const head = splineApp.findObjectByName(HEAD_OBJECT);
  if (!head) {
    return;
  }

  const basePose = headPoseCache.get(splineApp) ?? {
    y: head.rotation.y,
    z: head.rotation.z,
  };

  if (!headPoseCache.has(splineApp)) {
    headPoseCache.set(splineApp, basePose);
  }

  head.rotation.y = basePose.y + headRotationOffset.y;
  head.rotation.z = basePose.z + headRotationOffset.z;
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
  variant,
  className,
  children,
}: {
  phase: AssistantPhase;
  variant: ViniJrMascotVariant;
  className: string;
  children?: ReactNode;
}) {
  const isThinking = phase === 'thinking';
  const isSpeaking = phase === 'speaking';
  const glowClass = isThinking ? 'bg-sky-400/30' : isSpeaking ? 'bg-amber-300/25' : 'bg-[#0070f3]/20';

  return (
    <div className={`relative isolate ${VARIANT_CONFIG[variant].containerClassName} ${className}`}>
      <div className="pointer-events-none absolute inset-0 z-10 vini-jr-float" aria-hidden="true">
        {variant === 'compact' ? (
          <>
            <div className={`absolute left-1/2 top-[12%] h-[54%] w-[54%] -translate-x-1/2 rounded-full ${glowClass} blur-3xl`} />
            <div className="absolute left-1/2 top-[18%] flex h-[44%] w-[44%] -translate-x-1/2 items-center justify-center rounded-full border border-cyan-300/25 bg-[linear-gradient(180deg,rgba(12,24,42,0.9),rgba(8,14,26,0.96))] text-cyan-100 shadow-[0_28px_80px_rgba(0,0,0,0.35)]">
              <Bot className="h-10 w-10" strokeWidth={1.6} />
            </div>
          </>
        ) : (
          <>
            <div className={`absolute left-1/2 top-4 h-[58%] w-[58%] -translate-x-1/2 rounded-[34px] ${glowClass} blur-3xl`} />
            <div className="absolute left-1/2 top-6 flex h-[56%] w-[56%] -translate-x-1/2 items-start justify-center rounded-[34px] border border-cyan-300/25 bg-[linear-gradient(180deg,rgba(12,24,42,0.9),rgba(8,14,26,0.96))] pt-7 text-cyan-100 shadow-[0_28px_80px_rgba(0,0,0,0.35)]">
              <div className="absolute left-1/2 top-4 h-3 w-3 -translate-x-1/2 rounded-full bg-cyan-200 shadow-[0_0_18px_rgba(125,211,252,0.9)]" />
              <Bot className="h-16 w-16" strokeWidth={1.6} />
            </div>
          </>
        )}
      </div>

      {children ? <div className={`relative z-20 flex h-full ${VARIANT_CONFIG[variant].contentClassName}`}>{children}</div> : null}

      {variant === 'expanded' ? (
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
      ) : null}
    </div>
  );
}
