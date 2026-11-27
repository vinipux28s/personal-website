import { lazy, Suspense, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { RoboBearSvg } from './RoboBearSvg';
import { useMascotChatState } from './mascotChatBridge';
import { useMascotMachine } from './useMascotMachine';
import type { MascotDebugOverride } from './types';

const MascotDebugPanel = lazy(() =>
  import('./MascotDebugPanel').then((module) => ({ default: module.MascotDebugPanel })),
);

function readDebugFlag(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('mascotDebug') === '1';
}

function readIsDesktop(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth >= 768;
}

export function MascotOverlay() {
  const chat = useMascotChatState();
  const reducedMotion = useReducedMotion();
  const [isDesktop, setIsDesktop] = useState(readIsDesktop);
  const [debugEnabled, setDebugEnabled] = useState(readDebugFlag);
  const [debugOverride, setDebugOverride] = useState<MascotDebugOverride | null>(null);

  useEffect(() => {
    const media = window.matchMedia('(min-width: 768px)');
    const syncDesktop = () => setIsDesktop(media.matches);
    syncDesktop();
    media.addEventListener('change', syncDesktop);
    return () => media.removeEventListener('change', syncDesktop);
  }, []);

  useEffect(() => {
    const syncDebug = () => setDebugEnabled(readDebugFlag());
    window.addEventListener('popstate', syncDebug);
    return () => window.removeEventListener('popstate', syncDebug);
  }, []);

  const mascotSize = isDesktop ? 84 : 72;

  const machine = useMascotMachine({
    chat,
    isDesktop,
    reducedMotion,
    mascotSize,
    debugOverride,
  });

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      data-mascot-overlay
      data-mascot-state={machine.topState}
      data-mascot-chat-substate={machine.chatSubState}
      data-mascot-scenario={machine.activeScenarioId ?? ''}
      data-mascot-visible={machine.visible ? 'true' : 'false'}
      className="pointer-events-none fixed inset-0 z-[45] overflow-hidden"
    >
      <div
        className="pointer-events-none fixed inset-0"
        style={machine.clipMask ? { clipPath: machine.clipMask.clipPath } : undefined}
      >
        {machine.visible ? (
          <motion.div
            data-mascot-wrapper
            style={{
              x: machine.mvX,
              y: machine.mvY,
              rotate: machine.mvRotate,
              scale: machine.mvScale,
              opacity: machine.mvOpacity,
              width: mascotSize,
              height: mascotSize,
              transformOrigin: '50% 60%',
            }}
            className="absolute top-0 left-0 will-change-transform"
          >
            <button
              type="button"
              data-mascot-interactive
              aria-label="Vini jr. mascot"
              onClick={(event) => {
                event.stopPropagation();
                machine.triggerCuteReaction();
              }}
              className="pointer-events-auto flex h-full w-full cursor-pointer items-center justify-center rounded-2xl border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38bdf8]"
            >
              <RoboBearSvg
                size={mascotSize}
                pose={machine.pose}
                fx={machine.fx}
                reducedMotion={reducedMotion}
                isDanglingSwing={machine.isDanglingSwing}
                isBreathing={
                  machine.topState === 'PERCHED_ON_CHAT' ||
                  machine.topState === 'ROAMING'
                }
                isHeadShaking={machine.isHeadShaking}
                headShakeSeq={machine.headShakeSeq}
              />
            </button>
          </motion.div>
        ) : null}
      </div>

      {debugEnabled ? (
        <Suspense fallback={null}>
          <MascotDebugPanel
            topState={machine.topState}
            chatSubState={machine.chatSubState}
            activeScenarioId={machine.activeScenarioId}
            pose={machine.pose}
            visibleCounts={machine.getVisibleCounts()}
            override={debugOverride}
            onOverrideChange={setDebugOverride}
            onTriggerScenario={machine.triggerScenario}
            onTriggerReaction={(kind) => machine.triggerCuteReaction(kind)}
            onResetIdle={machine.resetToRoamingIdle}
          />
        </Suspense>
      ) : null}
    </div>,
    document.body,
  );
}
