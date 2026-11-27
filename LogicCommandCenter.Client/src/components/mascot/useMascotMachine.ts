import { useCallback, useEffect, useRef, useState } from 'react';
import { animate, useMotionValue } from 'motion/react';
import { ROBO_BEAR_SEAT_RATIO } from './RoboBearSvg';
import { deriveChatStatusFromPhase } from './mascotChatBridge';
import { MASCOT_SCENARIOS, selectNextScenario } from './scenarios';
import { solveChatPerchTarget, useMascotDirector } from './useMascotDirector';
import type {
  ChatSubState,
  CuteReactionKind,
  MascotChatSnapshot,
  MascotClipMask,
  MascotDebugOverride,
  MascotFxState,
  MascotPose,
  MascotScenarioId,
  MascotTopState,
  ScenarioController,
  ScenarioMotionOptions,
} from './types';

const INITIAL_POSE: MascotPose = {
  expression: 'idle',
  armPose: 'idle',
  legPose: 'dangling',
  thrusterMode: 'off',
  thrusterIntensity: 0,
  bankAngle: 0,
  headTilt: 0,
};

const INITIAL_FX: MascotFxState = {
  exclamation: false,
  exclamationSeq: 0,
  thinkingOrbit: false,
  lightbulb: false,
  lightbulbSeq: 0,
  cutoffPuff: false,
  cutoffPuffSeq: 0,
  blush: false,
};

const EASE_MAP: Record<string, [number, number, number, number]> = {
  linear: [0, 0, 1, 1],
  easeIn: [0.42, 0, 1, 1],
  easeOut: [0, 0, 0.58, 1],
  easeInOut: [0.42, 0, 0.58, 1],
};

function hasBlockingModalOpen(): boolean {
  return Boolean(document.querySelector('dialog[open], [role="dialog"]'));
}

export interface UseMascotMachineOptions {
  chat: MascotChatSnapshot;
  isDesktop: boolean;
  reducedMotion: boolean;
  mascotSize: number;
  debugOverride: MascotDebugOverride | null;
}

export function useMascotMachine({
  chat,
  isDesktop,
  reducedMotion,
  mascotSize,
  debugOverride,
}: UseMascotMachineOptions) {
  const mvX = useMotionValue(-200);
  const mvY = useMotionValue(-200);
  const mvRotate = useMotionValue(0);
  const mvScale = useMotionValue(1);
  const mvOpacity = useMotionValue(1);

  const [topState, setTopState] = useState<MascotTopState>('DORMANT');
  const [chatSubState, setChatSubState] = useState<ChatSubState>('chat_idle');
  const [pose, setPoseState] = useState<MascotPose>(INITIAL_POSE);
  const [fx, setFxState] = useState<MascotFxState>(INITIAL_FX);
  const [visible, setVisible] = useState(false);
  const [clipMask, setClipMask] = useState<MascotClipMask | null>(null);
  const [activeScenarioId, setActiveScenarioId] = useState<MascotScenarioId | null>(null);
  const [headShakeSeq, setHeadShakeSeq] = useState(0);
  const [isHeadShaking, setIsHeadShaking] = useState(false);

  const { buildScenarioContext, getVisibleCounts } = useMascotDirector();

  const topStateRef = useRef<MascotTopState>('DORMANT');
  const chatSubStateRef = useRef<ChatSubState>('chat_idle');
  const visibleRef = useRef(false);
  const poseRef = useRef<MascotPose>(INITIAL_POSE);
  const isDesktopRef = useRef(isDesktop);
  const reducedMotionRef = useRef(reducedMotion);
  const mascotSizeRef = useRef(mascotSize);
  const chatRef = useRef(chat);

  isDesktopRef.current = isDesktop;
  reducedMotionRef.current = reducedMotion;
  mascotSizeRef.current = mascotSize;
  chatRef.current = chat;

  const setTopStateSync = useCallback((next: MascotTopState) => {
    topStateRef.current = next;
    setTopState(next);
  }, []);

  const setChatSubStateSync = useCallback((next: ChatSubState) => {
    chatSubStateRef.current = next;
    setChatSubState(next);
  }, []);

  const setVisibleSync = useCallback((next: boolean) => {
    visibleRef.current = next;
    setVisible(next);
  }, []);

  const setPose = useCallback((patch: Partial<MascotPose>) => {
    setPoseState((current) => {
      const next = { ...current, ...patch };
      poseRef.current = next;
      return next;
    });
  }, []);

  const setFx = useCallback((patch: Partial<MascotFxState>) => {
    setFxState((current) => {
      const next = { ...current, ...patch };
      if (patch.exclamation) next.exclamationSeq = current.exclamationSeq + 1;
      if (patch.lightbulb) next.lightbulbSeq = current.lightbulbSeq + 1;
      if (patch.cutoffPuff) next.cutoffPuffSeq = current.cutoffPuffSeq + 1;
      return next;
    });
  }, []);

  type MascotAnimEntry = {
    ctrl: ReturnType<typeof animate>;
    resolve: (ok: boolean) => void;
  };
  // Active async operation token + animation controls for deterministic preemption
  const generationRef = useRef(0);
  const activeAnimsRef = useRef<Set<MascotAnimEntry>>(new Set());
  const timersRef = useRef<Set<number>>(new Set());
  const roamingTimerRef = useRef<number | null>(null);
  const readyTimerRef = useRef<number | null>(null);
  const reactionTimerRef = useRef<number | null>(null);
  const exclamationTimerRef = useRef<number | null>(null);
  const cutoffPuffTimerRef = useRef<number | null>(null);
  const lastScenarioRef = useRef<MascotScenarioId | null>(null);
  const attachedAnchorRef = useRef<HTMLElement | null>(null);
  const anchorScrollBaseRef = useRef<{ scrollY: number; baseY: number } | null>(null);
  const preReactionRef = useRef<{ topState: MascotTopState; pose: MascotPose; wasVisible: boolean } | null>(null);
  const prevChatOpenRef = useRef<boolean>(false);
  const prevCompletionSeqRef = useRef<number>(chat.completionSeq);
  const mountedRef = useRef(false);

  const clearTimer = (id: number | null) => {
    if (id !== null) window.clearTimeout(id);
  };

  const cancelAllMotion = useCallback(() => {
    generationRef.current += 1;
    for (const entry of activeAnimsRef.current) {
      entry.ctrl.stop();
      entry.resolve(false);
    }
    activeAnimsRef.current.clear();
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current.clear();
    clearTimer(roamingTimerRef.current);
    roamingTimerRef.current = null;
    clearTimer(reactionTimerRef.current);
    reactionTimerRef.current = null;
    attachedAnchorRef.current = null;
    anchorScrollBaseRef.current = null;
    setIsHeadShaking(false);
    setClipMask(null);
    setActiveScenarioId(null);
  }, []);

  const triggerExclamation = useCallback(() => {
    clearTimer(exclamationTimerRef.current);
    setFx({ exclamation: true });
    exclamationTimerRef.current = window.setTimeout(() => {
      setFx({ exclamation: false });
      exclamationTimerRef.current = null;
    }, 450);
  }, [setFx]);

  const triggerCutoffPuff = useCallback(() => {
    clearTimer(cutoffPuffTimerRef.current);
    setFx({ cutoffPuff: true });
    cutoffPuffTimerRef.current = window.setTimeout(() => {
      setFx({ cutoffPuff: false });
      cutoffPuffTimerRef.current = null;
    }, 380);
  }, [setFx]);

  const applyChatSubStateVisuals = useCallback(
    (sub: ChatSubState) => {
      if (sub === 'chat_thinking') {
        setPose({
          expression: 'thinking',
          armPose: 'thinking',
          legPose: 'dangling',
          thrusterMode: 'off',
          thrusterIntensity: 0,
          bankAngle: 0,
          headTilt: -8,
        });
        setFx({ thinkingOrbit: true, lightbulb: false, blush: false });
        return;
      }
      if (sub === 'chat_ready') {
        setPose({
          expression: 'happy',
          armPose: 'seatedGrip',
          legPose: 'dangling',
          thrusterMode: 'off',
          thrusterIntensity: 0,
          bankAngle: 0,
          headTilt: 0,
        });
        setFx({ thinkingOrbit: false, lightbulb: true, blush: true });
        return;
      }
      setPose({
        expression: 'idle',
        armPose: 'seatedGrip',
        legPose: 'dangling',
        thrusterMode: 'off',
        thrusterIntensity: 0,
        bankAngle: 0,
        headTilt: 0,
      });
      setFx({ thinkingOrbit: false, lightbulb: false, blush: false });
    },
    [setFx, setPose],
  );

  const trackAnim = (ctrl: ReturnType<typeof animate>, gen: number): Promise<boolean> =>
    new Promise<boolean>((resolve) => {
      let settled = false;
      const done = (ok: boolean) => {
        if (settled) return;
        settled = true;
        activeAnimsRef.current.delete(entry);
        resolve(ok);
      };
      const entry: MascotAnimEntry = { ctrl, resolve: done };
      activeAnimsRef.current.add(entry);
      ctrl.then(() => done(generationRef.current === gen));
    });

  const makeController = useCallback(
    (gen: number): ScenarioController => ({
      isCancelled: () => generationRef.current !== gen,
      wait: (ms: number) =>
        new Promise<boolean>((resolve) => {
          if (generationRef.current !== gen) {
            resolve(false);
            return;
          }
          const id = window.setTimeout(() => {
            timersRef.current.delete(id);
            resolve(generationRef.current === gen);
          }, ms);
          timersRef.current.add(id);
        }),
      setPosition: (pos) => {
        if (generationRef.current !== gen) return;
        if (pos.x !== undefined) mvX.set(pos.x);
        if (pos.y !== undefined) mvY.set(pos.y);
        if (pos.rotate !== undefined) mvRotate.set(pos.rotate);
        if (pos.scale !== undefined) mvScale.set(pos.scale);
        if (pos.opacity !== undefined) mvOpacity.set(pos.opacity);
      },
      moveTo: async (target, options: ScenarioMotionOptions) => {
        if (generationRef.current !== gen) return false;
        const duration = reducedMotionRef.current ? 0 : options.duration;
        const ease = typeof options.ease === 'string' ? EASE_MAP[options.ease] : options.ease;
        const waits: Array<Promise<boolean>> = [];
        if (target.x !== undefined) waits.push(trackAnim(animate(mvX, target.x, { duration, ease }), gen));
        if (target.y !== undefined) waits.push(trackAnim(animate(mvY, target.y, { duration, ease }), gen));
        if (target.rotate !== undefined) waits.push(trackAnim(animate(mvRotate, target.rotate, { duration, ease }), gen));
        if (target.scale !== undefined) waits.push(trackAnim(animate(mvScale, target.scale, { duration, ease }), gen));
        if (target.opacity !== undefined) waits.push(trackAnim(animate(mvOpacity, target.opacity, { duration, ease }), gen));
        if (!waits.length) return generationRef.current === gen;
        const outcomes = await Promise.all(waits);
        return outcomes.every(Boolean) && generationRef.current === gen;
      },
      arcTo: async (from, to, arcHeight, options: ScenarioMotionOptions) => {
        if (generationRef.current !== gen) return false;
        if (reducedMotionRef.current) {
          mvX.set(to.x);
          mvY.set(to.y);
          return generationRef.current === gen;
        }
        const ctrlX = (from.x + to.x) / 2;
        const ctrlY = Math.min(from.y, to.y) + arcHeight;
        const ease = typeof options.ease === 'string' ? EASE_MAP[options.ease] : options.ease ?? [0.22, 1, 0.36, 1];
        const bankSign = to.x >= from.x ? 1 : -1;
        const anim = animate(0, 1, {
          duration: options.duration,
          ease,
          onUpdate: (t) => {
            if (generationRef.current !== gen) return;
            const omt = 1 - t;
            const curX = omt * omt * from.x + 2 * omt * t * ctrlX + t * t * to.x;
            const curY = omt * omt * from.y + 2 * omt * t * ctrlY + t * t * to.y;
            mvX.set(curX);
            mvY.set(curY);
            mvRotate.set(Math.sin(t * Math.PI) * 11 * bankSign);
          },
        });
        return trackAnim(anim, gen);
      },
      setPose: (patch) => {
        if (generationRef.current === gen) setPose(patch);
      },
      setFx: (patch) => {
        if (generationRef.current === gen) setFx(patch);
      },
      setClipMask: (mask) => {
        if (generationRef.current === gen) setClipMask(mask);
      },
      setAnchorAttachment: (anchor) => {
        if (generationRef.current !== gen) return;
        attachedAnchorRef.current = anchor;
        anchorScrollBaseRef.current = anchor
          ? { scrollY: window.scrollY, baseY: mvY.get() }
          : null;
      },
      setVisible: (v) => {
        if (generationRef.current === gen) setVisibleSync(v);
      },
    }),
    [mvOpacity, mvRotate, mvScale, mvX, mvY, setFx, setPose, setVisibleSync],
  );

  // Schedule next autonomous roaming scenario (desktop >= 768px only)
  const scheduleRoamingRef = useRef<() => void>(() => {});

  const runScenario = useCallback(
    async (scenarioId?: MascotScenarioId, forceDebug = false): Promise<{ started: boolean; reason?: string }> => {
      if (chatRef.current.isOpen) {
        return { started: false, reason: 'Close chat first before triggering roaming scenarios.' };
      }
      if (!forceDebug && (!isDesktopRef.current || reducedMotionRef.current)) {
        return { started: false, reason: 'Roaming is restricted to desktop >= 768px with motion enabled.' };
      }
      if (!forceDebug && hasBlockingModalOpen()) {
        scheduleRoamingRef.current();
        return { started: false, reason: 'Blocked by open modal dialog.' };
      }

      const ctx = buildScenarioContext(mascotSizeRef.current);
      const scenario = scenarioId
        ? MASCOT_SCENARIOS.find((item) => item.id === scenarioId) ?? null
        : selectNextScenario(ctx, lastScenarioRef.current);

      if (!scenario) {
        setTopStateSync('DORMANT');
        if (!forceDebug) scheduleRoamingRef.current();
        return { started: false, reason: 'No eligible scenario for currently visible anchors.' };
      }
      if (!scenario.isEligible(ctx)) {
        if (!forceDebug) {
          setTopStateSync('DORMANT');
          scheduleRoamingRef.current();
        }
        return {
          started: false,
          reason: `Scenario "${scenario.id}" is not eligible for the anchors currently in viewport.`,
        };
      }

      cancelAllMotion();
      const gen = generationRef.current;
      const ctrl = makeController(gen);
      lastScenarioRef.current = scenario.id;
      setTopStateSync('ROAMING');
      setActiveScenarioId(scenario.id);

      await scenario.run(ctx, ctrl);

      if (generationRef.current === gen) {
        setActiveScenarioId(null);
        setClipMask(null);
        attachedAnchorRef.current = null;
        anchorScrollBaseRef.current = null;
        setVisibleSync(false);
        setTopStateSync('DORMANT');
        scheduleRoamingRef.current();
      }
      return { started: true };
    },
    [buildScenarioContext, cancelAllMotion, makeController, setTopStateSync, setVisibleSync],
  );

  scheduleRoamingRef.current = useCallback(() => {
    clearTimer(roamingTimerRef.current);
    roamingTimerRef.current = null;
    if (chatRef.current.isOpen || !isDesktopRef.current || reducedMotionRef.current) {
      return;
    }
    if (topStateRef.current !== 'DORMANT') {
      return;
    }
    const interval = 8000 + Math.random() * 6000;
    roamingTimerRef.current = window.setTimeout(() => {
      roamingTimerRef.current = null;
      void runScenario();
    }, interval);
  }, [runScenario]);

  // Priority 0: Fly onto open chat drawer
  const startFlyToChat = useCallback(
    async (immediateSnap = false) => {
      cancelAllMotion();
      const gen = generationRef.current;
      const ctrl = makeController(gen);
      setTopStateSync('FLYING_TO_CHAT');

      // Wait one animation frame if chat DOM node hasn't mounted yet
      let target = solveChatPerchTarget(mascotSizeRef.current);
      if (!target) {
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
        if (generationRef.current !== gen) return;
        target = solveChatPerchTarget(mascotSizeRef.current);
      }
      if (!target) {
        setTopStateSync('DORMANT');
        return;
      }

      if (reducedMotionRef.current || immediateSnap) {
        ctrl.setPosition({ x: target.x, y: target.y, rotate: 0, scale: 1, opacity: 1 });
        ctrl.setVisible(true);
        setTopStateSync('PERCHED_ON_CHAT');
        applyChatSubStateVisuals(chatSubStateRef.current);
        return;
      }

      const wasVisible = visibleRef.current;
      const startX = wasVisible ? mvX.get() : Math.min(window.innerWidth + 48, target.x + 140);
      const startY = wasVisible ? mvY.get() : Math.max(24, target.y - 160);

      ctrl.setPosition({ x: startX, y: startY, rotate: 0, scale: 1, opacity: 1 });
      ctrl.setVisible(true);
      triggerExclamation();
      ctrl.setPose({
        expression: 'flight',
        armPose: 'flight',
        legPose: 'flight',
        thrusterMode: 'flight',
        thrusterIntensity: 1,
        bankAngle: target.x >= startX ? 10 : -10,
        headTilt: 0,
      });

      const arrived = await ctrl.arcTo(
        { x: startX, y: startY },
        { x: target.x, y: target.y },
        -68,
        { duration: 0.56, ease: [0.22, 1, 0.36, 1] },
      );
      if (!arrived || generationRef.current !== gen) return;

      // Re-measure right at landing in case chat box settled or resized mid-flight
      const finalTarget = solveChatPerchTarget(mascotSizeRef.current) ?? target;
      mvX.set(finalTarget.x);
      mvY.set(finalTarget.y);
      mvRotate.set(0);
      setTopStateSync('PERCHED_ON_CHAT');
      applyChatSubStateVisuals(chatSubStateRef.current);
    },
    [
      applyChatSubStateVisuals,
      cancelAllMotion,
      makeController,
      mvRotate,
      mvX,
      mvY,
      setTopStateSync,
      triggerExclamation,
    ],
  );

  // Priority 2: Free-fall off bottom edge on chat close or mid-flight abort
  const startFreeFall = useCallback(async () => {
    const startX = mvX.get();
    const startY = mvY.get();
    const wasVisible = visibleRef.current;

    cancelAllMotion();
    const gen = generationRef.current;
    const ctrl = makeController(gen);

    clearTimer(readyTimerRef.current);
    readyTimerRef.current = null;
    setChatSubStateSync('chat_idle');
    setFx({ thinkingOrbit: false, lightbulb: false, blush: false });

    if (!wasVisible || reducedMotionRef.current) {
      setVisibleSync(false);
      setPose(INITIAL_POSE);
      setTopStateSync('DORMANT');
      scheduleRoamingRef.current();
      return;
    }

    setTopStateSync('FREE_FALLING');
    ctrl.setPosition({ x: startX, y: startY, scale: 1, opacity: 1 });
    ctrl.setVisible(true);
    triggerCutoffPuff();
    triggerExclamation();
    ctrl.setPose({
      expression: 'surprised',
      armPose: 'flight',
      legPose: 'dangling',
      thrusterMode: 'off',
      thrusterIntensity: 0,
      bankAngle: 0,
      headTilt: -6,
    });

    const fallTargetY = window.innerHeight + 130;
    const fallDuration = Math.max(0.42, Math.min(0.72, (fallTargetY - startY) / 950));
    const fell = await ctrl.moveTo(
      {
        y: fallTargetY,
        x: startX + (Math.random() < 0.5 ? -18 : 18),
        rotate: Math.random() < 0.5 ? -22 : 22,
      },
      { duration: fallDuration, ease: 'easeIn' },
    );
    if (!fell || generationRef.current !== gen) return;

    ctrl.setVisible(false);
    mvRotate.set(0);
    setPose(INITIAL_POSE);
    setTopStateSync('HIDDEN_COOLDOWN');

    const cooldownMs = 1800 + Math.random() * 700;
    if (!(await ctrl.wait(cooldownMs))) return;

    setTopStateSync('DORMANT');
    scheduleRoamingRef.current();
  }, [
    cancelAllMotion,
    makeController,
    mvRotate,
    mvX,
    mvY,
    setChatSubStateSync,
    setFx,
    setPose,
    setTopStateSync,
    setVisibleSync,
    triggerCutoffPuff,
    triggerExclamation,
  ]);

  // Priority 3: Interactive click/tap easter egg
  const triggerCuteReaction = useCallback(
    (forcedKind?: CuteReactionKind) => {
      const currentTop = topStateRef.current;
      if (
        !visibleRef.current ||
        currentTop === 'FREE_FALLING' ||
        currentTop === 'HIDDEN_COOLDOWN' ||
        currentTop === 'CUTE_REACTION'
      ) {
        return;
      }

      const kind: CuteReactionKind =
        forcedKind ?? (Math.random() < 0.5 ? 'head_shake' : 'paw_face_touch');

      // Pause any roaming wait/timers softly without aborting chat position
      const previousPose = { ...poseRef.current };
      const previousTop = currentTop;
      if (previousTop === 'ROAMING') {
        // Hold current anchored spot during the cute reaction, then let roaming complete/blast off
        for (const entry of activeAnimsRef.current) {
          entry.ctrl.stop();
          entry.resolve(false);
        }
        activeAnimsRef.current.clear();
        for (const id of timersRef.current) window.clearTimeout(id);
        timersRef.current.clear();
        generationRef.current += 1;
      }

      preReactionRef.current = {
        topState: previousTop,
        pose: previousPose,
        wasVisible: visibleRef.current,
      };
      setTopStateSync('CUTE_REACTION');

      if (kind === 'head_shake') {
        setHeadShakeSeq((seq) => seq + 1);
        setIsHeadShaking(true);
        setPose({
          expression: 'happy',
          thrusterMode: previousPose.thrusterMode,
          headTilt: 0,
        });
        setFx({ blush: true });
      } else {
        setPose({
          expression: 'happy',
          armPose: 'faceTouch',
          headTilt: 4,
        });
        setFx({ blush: true });
        if (!reducedMotionRef.current) {
          const baseY = mvY.get();
          animate(mvY, [baseY, baseY - 6, baseY], { duration: 0.36, ease: 'easeOut' });
        }
      }

      clearTimer(reactionTimerRef.current);
      reactionTimerRef.current = window.setTimeout(() => {
        reactionTimerRef.current = null;
        setIsHeadShaking(false);
        const prev = preReactionRef.current;
        preReactionRef.current = null;
        if (!prev) return;

        if (chatRef.current.isOpen && (prev.topState === 'PERCHED_ON_CHAT' || prev.topState === 'FLYING_TO_CHAT')) {
          setTopStateSync('PERCHED_ON_CHAT');
          applyChatSubStateVisuals(chatSubStateRef.current);
          return;
        }

        // After a roaming click easter egg, blast off cleanly and schedule next roaming
        if (prev.topState === 'ROAMING' && isDesktopRef.current && !reducedMotionRef.current) {
          const gen = generationRef.current;
          const ctrl = makeController(gen);
          setTopStateSync('ROAMING');
          ctrl.setAnchorAttachment(null);
          ctrl.setClipMask(null);
          ctrl.setPose({
            expression: 'flight',
            armPose: 'flight',
            legPose: 'flight',
            thrusterMode: 'flight',
            thrusterIntensity: 1,
            bankAngle: 10,
            headTilt: 0,
          });
          const curX = mvX.get();
          const curY = mvY.get();
          const exitX = curX >= window.innerWidth / 2 ? window.innerWidth + 80 : -120;
          void ctrl
            .arcTo({ x: curX, y: curY }, { x: exitX, y: -120 }, -60, {
              duration: 0.58,
              ease: [0.4, 0, 1, 1],
            })
            .then((ok) => {
              if (!ok) return;
              ctrl.setVisible(false);
              setTopStateSync('DORMANT');
              scheduleRoamingRef.current();
            });
          return;
        }

        setPose(prev.pose);
        setFx({ blush: false });
        setTopStateSync(prev.topState === 'CUTE_REACTION' ? 'DORMANT' : prev.topState);
      }, 1200);
    },
    [
      applyChatSubStateVisuals,
      makeController,
      mvX,
      mvY,
      setFx,
      setPose,
      setTopStateSync,
    ],
  );

  // React to chat open / close transitions
  useEffect(() => {
    const wasOpen = prevChatOpenRef.current;
    prevChatOpenRef.current = chat.isOpen;

    if (!mountedRef.current) {
      mountedRef.current = true;
      if (chat.isOpen) {
        void startFlyToChat(true);
      } else {
        scheduleRoamingRef.current();
      }
      return;
    }

    if (chat.isOpen && !wasOpen) {
      void startFlyToChat(false);
    } else if (!chat.isOpen && wasOpen) {
      if (
        topStateRef.current === 'PERCHED_ON_CHAT' ||
        topStateRef.current === 'FLYING_TO_CHAT' ||
        topStateRef.current === 'CUTE_REACTION'
      ) {
        void startFreeFall();
      }
    }
  }, [chat.isOpen, startFlyToChat, startFreeFall]);

  // React to streaming / thinking / completion sub-states while chat is open
  useEffect(() => {
    const isThinking = deriveChatStatusFromPhase(chat.isStreaming, chat.phase);
    const completionFired = chat.completionSeq !== prevCompletionSeqRef.current;
    prevCompletionSeqRef.current = chat.completionSeq;

    if (!chat.isOpen) {
      clearTimer(readyTimerRef.current);
      readyTimerRef.current = null;
      return;
    }

    if (isThinking) {
      clearTimer(readyTimerRef.current);
      readyTimerRef.current = null;
      setChatSubStateSync('chat_thinking');
      if (topStateRef.current === 'PERCHED_ON_CHAT') {
        applyChatSubStateVisuals('chat_thinking');
      }
      return;
    }

    if (completionFired) {
      clearTimer(readyTimerRef.current);
      setChatSubStateSync('chat_ready');
      if (topStateRef.current === 'PERCHED_ON_CHAT') {
        applyChatSubStateVisuals('chat_ready');
        if (!reducedMotionRef.current) {
          const baseY = mvY.get();
          animate(mvY, [baseY, baseY - 8, baseY], { duration: 0.42, ease: 'easeOut' });
        }
      }
      readyTimerRef.current = window.setTimeout(() => {
        readyTimerRef.current = null;
        setChatSubStateSync('chat_idle');
        if (topStateRef.current === 'PERCHED_ON_CHAT') {
          applyChatSubStateVisuals('chat_idle');
        }
      }, 2800);
      return;
    }

    if (chatSubStateRef.current !== 'chat_ready') {
      setChatSubStateSync('chat_idle');
      if (topStateRef.current === 'PERCHED_ON_CHAT') {
        applyChatSubStateVisuals('chat_idle');
      }
    }
  }, [
    applyChatSubStateVisuals,
    chat.completionSeq,
    chat.isOpen,
    chat.isStreaming,
    chat.phase,
    mvY,
    setChatSubStateSync,
  ]);

  // Keep mascot anchored cleanly if chat drawer resizes or viewport resizes while perched
  useEffect(() => {
    if (!chat.isOpen || topState !== 'PERCHED_ON_CHAT') return;
    const host = document.querySelector<HTMLElement>('[data-mascot-chat-host]');
    const card = document.querySelector<HTMLElement>('[data-mascot-chat-card]');
    const syncChatPosition = () => {
      if (topStateRef.current !== 'PERCHED_ON_CHAT' && topStateRef.current !== 'CUTE_REACTION') return;
      const target = solveChatPerchTarget(mascotSizeRef.current);
      if (!target) return;
      mvX.set(target.x);
      mvY.set(target.y);
    };

    const resizeObserver = new ResizeObserver(syncChatPosition);
    if (host) resizeObserver.observe(host);
    if (card) resizeObserver.observe(card);
    window.addEventListener('resize', syncChatPosition);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('resize', syncChatPosition);
    };
  }, [chat.isOpen, topState, mascotSize, mvX, mvY]);

  // Keep page-anchored roaming glued on small scroll nudges or blast off if user scrolls past
  useEffect(() => {
    const onScroll = () => {
      if (topStateRef.current !== 'ROAMING' || !anchorScrollBaseRef.current) return;
      const delta = anchorScrollBaseRef.current.scrollY - window.scrollY;
      if (Math.abs(delta) > 120) {
        // User scrolled away: abort cleanly and blast off without layout reads
        const startX = mvX.get();
        const startY = mvY.get();
        cancelAllMotion();
        const gen = generationRef.current;
        const ctrl = makeController(gen);
        setTopStateSync('ROAMING');
        ctrl.setVisible(true);
        ctrl.setPose({
          expression: 'flight',
          armPose: 'flight',
          legPose: 'flight',
          thrusterMode: 'flight',
          thrusterIntensity: 1,
          bankAngle: 10,
          headTilt: 0,
        });
        const exitX = startX >= window.innerWidth / 2 ? window.innerWidth + 80 : -120;
        void ctrl
          .arcTo({ x: startX, y: startY }, { x: exitX, y: -120 }, -50, { duration: 0.48, ease: [0.4, 0, 1, 1] })
          .then((ok) => {
            if (!ok) return;
            ctrl.setVisible(false);
            setTopStateSync('DORMANT');
            scheduleRoamingRef.current();
          });
        return;
      }
      mvY.set(anchorScrollBaseRef.current.baseY + delta);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [cancelAllMotion, makeController, mvX, mvY, setTopStateSync]);

  // Handle viewport switch (desktop <-> mobile) and reduced-motion toggles
  useEffect(() => {
    if (reducedMotion || !isDesktop) {
      if (topStateRef.current === 'ROAMING') {
        cancelAllMotion();
        setVisibleSync(false);
        setTopStateSync('DORMANT');
      }
      clearTimer(roamingTimerRef.current);
      roamingTimerRef.current = null;
    } else if (!chatRef.current.isOpen && topStateRef.current === 'DORMANT') {
      scheduleRoamingRef.current();
    }

    if (chatRef.current.isOpen && topStateRef.current === 'PERCHED_ON_CHAT') {
      const target = solveChatPerchTarget(mascotSize);
      if (target) {
        mvX.set(target.x);
        mvY.set(target.y);
      }
    }
  }, [isDesktop, reducedMotion, mascotSize, cancelAllMotion, mvX, mvY, setTopStateSync, setVisibleSync]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cancelAllMotion();
      clearTimer(readyTimerRef.current);
      clearTimer(exclamationTimerRef.current);
      clearTimer(cutoffPuffTimerRef.current);
    };
  }, [cancelAllMotion]);

  // Merge optional ?mascotDebug=1 manual overrides cleanly
  const effectivePose: MascotPose = debugOverride
    ? {
        ...pose,
        ...(debugOverride.expression ? { expression: debugOverride.expression } : {}),
        ...(debugOverride.armPose ? { armPose: debugOverride.armPose } : {}),
        ...(debugOverride.legPose ? { legPose: debugOverride.legPose } : {}),
        ...(debugOverride.thrusterMode ? { thrusterMode: debugOverride.thrusterMode } : {}),
        ...(debugOverride.thrusterIntensity !== undefined
          ? { thrusterIntensity: debugOverride.thrusterIntensity }
          : {}),
      }
    : pose;

  const effectiveFx: MascotFxState = debugOverride
    ? {
        ...fx,
        ...(debugOverride.exclamation !== undefined ? { exclamation: debugOverride.exclamation } : {}),
        ...(debugOverride.thinkingOrbit !== undefined
          ? { thinkingOrbit: debugOverride.thinkingOrbit }
          : {}),
        ...(debugOverride.lightbulb !== undefined ? { lightbulb: debugOverride.lightbulb } : {}),
        ...(debugOverride.blush !== undefined ? { blush: debugOverride.blush } : {}),
      }
    : fx;

  const showDebugStaticPose = Boolean(
    debugOverride &&
      (debugOverride.expression ||
        debugOverride.armPose ||
        debugOverride.legPose ||
        debugOverride.thrusterMode ||
        debugOverride.exclamation ||
        debugOverride.thinkingOrbit ||
        debugOverride.lightbulb),
  );

  useEffect(() => {
    if (!showDebugStaticPose || visible) return;
    const curX = mvX.get();
    const curY = mvY.get();
    const outOfBounds =
      curX < 16 ||
      curX > window.innerWidth - mascotSize - 16 ||
      curY < 80 ||
      curY > window.innerHeight - mascotSize - 16;
    if (outOfBounds) {
      mvX.set(Math.max(24, window.innerWidth - mascotSize - 110));
      mvY.set(Math.max(100, window.innerHeight - mascotSize - 120));
      mvRotate.set(0);
      mvScale.set(1);
      mvOpacity.set(1);
    }
  }, [showDebugStaticPose, visible, mascotSize, mvX, mvY, mvRotate, mvScale, mvOpacity]);

  const isActuallyVisible = visible || showDebugStaticPose;

  return {
    mvX,
    mvY,
    mvRotate,
    mvScale,
    mvOpacity,
    topState,
    chatSubState,
    pose: effectivePose,
    fx: effectiveFx,
    visible: isActuallyVisible,
    clipMask,
    activeScenarioId,
    isHeadShaking,
    headShakeSeq,
    isDanglingSwing:
      effectivePose.legPose === 'dangling' &&
      (topState === 'PERCHED_ON_CHAT' ||
        topState === 'ROAMING' ||
        topState === 'CUTE_REACTION' ||
        debugOverride?.legPose === 'dangling'),
    triggerCuteReaction,
    triggerScenario: (id: MascotScenarioId) => runScenario(id, true),
    resetToRoamingIdle: () => {
      cancelAllMotion();
      setPose(INITIAL_POSE);
      setFx(INITIAL_FX);
      setVisibleSync(false);
      setTopStateSync('DORMANT');
      scheduleRoamingRef.current();
    },
    getVisibleCounts,
    seatOffsetY: ROBO_BEAR_SEAT_RATIO * mascotSize,
  };
}
