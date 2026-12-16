import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { animate, motion, useMotionTemplate, useMotionValue, useTransform } from 'motion/react';
import type { MotionValue, ValueTransition } from 'motion/react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { MascotCanvas, prepareMascotArt } from './MascotCanvas';
import { canPeek, peekPoint, PEEK_APPROACH, PEEK_RELEASE } from './mascotClips';
import type { ClipName, Peek, PeekEdge } from './mascotClips';
import { MascotPlayback, scheduleInRealTime } from './mascotPlayback';
import { chatSeat, seatOn, useMascotDirector } from './useMascotDirector';
import { useMascotMachine } from './useMascotMachine';
import { scenarios } from './scenarios';
import type { ArmPose, LegPose, MascotChatState, MascotExpression, MascotPose, Point, ScenarioRun } from './types';

interface Props { open: boolean; chat: MascotChatState; label: string; onHidden?: () => void }
const idlePose: MascotPose = { arms: 'idle', legs: 'idle' };
interface Scene {
  pose: MascotPose;
  flying: boolean;
  hovering: boolean;
  visible: boolean;
  power: number;
  tilt: number;
  peek?: Peek;
  motion?: 'hop' | 'land' | 'depart';
}

const DEBUG_SAMPLES: readonly {
  id: string;
  label: string;
  clip: ClipName;
  after?: ClipName;
  power?: number;
  tilt?: number;
  flightTurn?: number;
  thinking?: boolean;
  lightbulb?: boolean;
  burst?: boolean;
  smoke?: boolean;
  peek?: Peek;
}[] = [
  { id: 'idle', label: 'Idle / Wave', clip: 'idle' },
  { id: 'seated', label: 'Seated', clip: 'seated' },
  { id: 'flight', label: 'Flight (Left)', clip: 'flight', power: 0.95, tilt: 6, flightTurn: -0.95 },
  { id: 'flightRight', label: 'Flight (Right)', clip: 'flight', power: 0.95, tilt: -6, flightTurn: 0.95 },
  { id: 'takeoff', label: 'Takeoff', clip: 'takeoff', after: 'flight', power: 1, flightTurn: -0.9 },
  { id: 'hover', label: 'Hover', clip: 'hover', power: 0.48 },
  { id: 'thinking', label: 'Thinking', clip: 'thinking', thinking: true },
  { id: 'ready', label: 'Excited', clip: 'ready', after: 'happy', lightbulb: true, burst: true },
  { id: 'proud', label: 'Celebrate', clip: 'proud', burst: true },
  { id: 'shake', label: 'Wink Dance', clip: 'shake', after: 'seated', burst: true },
  { id: 'faceTouch', label: 'Cheek Squish', clip: 'faceTouch', after: 'seated' },
  { id: 'fall', label: 'Free-Fall', clip: 'fall', smoke: true },
  { id: 'peekTop', label: 'Peek Top', clip: 'peekTop', peek: { edge: 'top', hold: 2500 } },
  { id: 'peekSide', label: 'Peek Side', clip: 'peekSide', peek: { edge: 'left', hold: 2500 } },
];

export default function MascotOverlay({ open, chat, label, onHidden }: Props) {
  const reduced = !!useReducedMotion();
  const [desktop, setDesktop] = useState(() => innerWidth >= 768);
  const [pageVisible, setPageVisible] = useState(() => !document.hidden);
  const [state, dispatch] = useMascotMachine();
  const [scene, setScene] = useState<Scene>({ pose: idlePose, flying: false, hovering: false, visible: false, power: 0, tilt: 0 });
  const [debug] = useState(() => import.meta.env.VITE_APP_ENV === 'development'
    && new URLSearchParams(location.search).get('mascotDebug') === '1');
  const [playback] = useState(() => debug ? new MascotPlayback() : undefined);
  const [speed, setSpeed] = useState(1);
  const [frozen, setFrozen] = useState(false);
  const [direction, setDirection] = useState(1);
  const schedule = playback?.schedule ?? scheduleInRealTime;
  const [sampleOpen, setSampleOpen] = useState(false);
  const [sampleId, setSampleId] = useState('idle');
  const [sampleCue, setSampleCue] = useState(0);
  const [sampleSurface, setSampleSurface] = useState<'dark' | 'light'>('dark');
  const [recordingSample, setRecordingSample] = useState(false);
  const sampleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [autoRoam, setAutoRoam] = useState(true);
  const [preview, setPreview] = useState<{ arms?: ArmPose; legs?: LegPose; expression?: MascotExpression }>({});
  const [activeBurst, setActiveBurst] = useState(0);
  const [debugMessage, setDebugMessage] = useState('');
  const x = useMotionValue(innerWidth + 110);
  const y = useMotionValue(innerHeight * 0.4);
  const rotate = useMotionValue(0);
  const thrust = useMotionValue(0);
  const flightTurn = useMotionValue(0);
  const debugPower = useMotionValue(0);
  const landing = useMotionValue(0);
  const landWidth = useTransform(landing, [0, 2.5], [1, 1.035]);
  const landHeight = useTransform(landing, [0, 2.5], [1, 0.96]);
  const landingTransform = useMotionTemplate`translateY(${landing}px) scale(${landWidth}, ${landHeight})`;
  const speedOf = useCallback((value: MotionValue<number>) => value.getVelocity() / (playback?.speed || 1), [playback]);
  const velocityPower = useTransform([x, y, thrust], () =>
    thrust.get() * Math.min(1.7, 0.5 + Math.hypot(speedOf(x), speedOf(y)) / 850));
  const transform = useMotionTemplate`translate3d(${x}px, ${y}px, 0) rotate(${rotate}deg)`;
  const previous = useRef({ open: false, busy: false, completed: chat.completed });
  const visibleRef = useRef(false);
  visibleRef.current = scene.visible;

  useEffect(() => playback?.subscribe(() => setFrozen(playback.speed === 0)), [playback]);

  useEffect(() => { if (open) void prepareMascotArt().catch(() => {}); }, [open]);

  useEffect(() => {
    const media = matchMedia('(min-width: 768px)');
    const resize = () => setDesktop(media.matches);
    const visibility = () => setPageVisible(!document.hidden);
    media.addEventListener('change', resize);
    document.addEventListener('visibilitychange', visibility);
    return () => { media.removeEventListener('change', resize); document.removeEventListener('visibilitychange', visibility); };
  }, []);

  useEffect(() => {
    if (open !== previous.current.open) {
      dispatch({ type: open ? 'OPEN' : 'CLOSE', reduced });
      setPreview({});
    }
    if (chat.busy && (!previous.current.busy || (open && !previous.current.open))) dispatch({ type: 'THINK' });
    else if (chat.completed !== previous.current.completed) dispatch({ type: 'READY' });
    else if (!chat.busy && previous.current.busy) dispatch({ type: 'IDLE' });
    previous.current = { open, ...chat };
  }, [open, chat.busy, chat.completed, reduced]);

  useEffect(() => {
    setActiveBurst(state.burst);
    return schedule(() => setActiveBurst(0), 450);
  }, [schedule, state.burst]);

  useEffect(() => {
    if (state.activity !== 'chat_ready') return;
    return schedule(() => dispatch({ type: 'IDLE' }), 2800);
  }, [schedule, state.activity, chat.completed]);
  useEffect(() => {
    if (!state.reaction) return;
    return schedule(() => dispatch({ type: 'CUTE_DONE' }), 1200);
  }, [schedule, state.reaction, state.reactionId]);

  const startScenario = useCallback((run: ScenarioRun) => dispatch({ type: 'SCENARIO', run }), []);
  const choose = useMascotDirector(autoRoam && desktop && !reduced && pageVisible && state.mode === 'ROAMING' && !state.scenario && !open, startScenario, desktop && !reduced && pageVisible, schedule);

  useEffect(() => {
    const abort = new AbortController();
    const { signal } = abort;
    const controls: { stop: () => void }[] = [];
    // Motion's default start time comes from the browser clock.
    const timing = playback && { driver: playback.driver, startTime: undefined };
    const wait = (ms: number, scheduleWait = schedule) => new Promise<void>((resolve, reject) => {
      if (signal.aborted) { reject(signal.reason); return; }
      const cancelWait = scheduleWait(() => { signal.removeEventListener('abort', cancel); resolve(); }, ms);
      const cancel = () => { cancelWait(); reject(signal.reason); };
      signal.addEventListener('abort', cancel, { once: true });
    });
    const animateValue = (value: MotionValue<number>, target: number | number[], options: ValueTransition) => {
      let stopped = false;
      const animation = timing
        ? animate(value.get(), target, { ...options, ...timing, velocity: speedOf(value), onUpdate: latest => { if (!stopped) value.set(latest); } })
        : animate(value, target, options);
      // Motion can sample against wall time when stopping. Keep the last debug frame.
      const control = { stop: () => { if (!stopped) { stopped = true; animation.stop(); } } };
      controls.push(control);
      return control;
    };
    let landingMotion: ReturnType<typeof animateValue> | undefined;
    let seatMotion: ReturnType<typeof animateValue>[] = [];
    let scrollShiftX = 0;
    let scrollShiftY = 0;
    const move = async (point: Point, duration: number, fall = false, flareOnArrival = true) => {
      const baseShiftX = scrollShiftX, baseShiftY = scrollShiftY;
      const startX = x.get(), startY = y.get(), startRotate = rotate.get();
      const vx = speedOf(x), vy = speedOf(y);
      const dx = point.x - startX, dy = point.y - startY;
      const dir = Math.abs(dx) < 10 ? 0 : dx < 0 ? -1 : 1;
      const smooth = (u: number) => {
        const c = Math.max(0, Math.min(1, u));
        return c * c * (3 - 2 * c);
      };
      // Distance-aware cruising speed (~300 px/s) so long flights never blur/teleport
      // and short chat fly-ins still take a graceful, readable ~1.7s arc.
      const dist = Math.hypot(dx, dy);
      const seconds = fall
        ? duration / 1000
        : Math.min(2.65, Math.max(duration / 1000, dist / 300));
      const arc = Math.min(130, Math.max(52, dist * 0.22));
      if (!fall) setScene(current => ({ ...current, power: 1, tilt: -Math.max(-16, Math.min(16, dx / 28)) * 0.7 }));
      const initialThrust = thrust.get();
      const initialTurn = flightTurn.get();
      // One continuous trajectory: retain incoming momentum on interruption,
      // arc above the destination, then brake to zero velocity at contact.
      // Completion follows the final animation frame, never a competing timer.
      await new Promise<void>((resolve, reject) => {
        if (signal.aborted) { reject(signal.reason); return; }
        const cancel = () => reject(signal.reason);
        signal.addEventListener('abort', cancel, { once: true });
        controls.push(animate(0, 1, {
          duration: seconds, ease: 'linear', ...timing,
          onUpdate: t => {
            if (signal.aborted) return;
            const rest = 1 - t;
            const travel = t * t * (3 - 2 * t);
            const momentum = t * rest * rest;
            const travelSpeed = 6 * t * rest / seconds;
            const momentumSpeed = rest * (1 - 3 * t);
            const speedX = dx * travelSpeed + vx * momentumSpeed;
            if (!fall) {
              const ignition = Math.min(1, t / 0.14);
              const braking = Math.min(1, rest / 0.24);
              const power = (initialThrust + (1 - initialThrust) * ignition) * braking;
              thrust.set(power);
              // Smoothly turn into 3/4 directional flight, then flare upright toward viewer before landing
              const enterTurn = smooth(t / 0.15);
              const flareTurn = flareOnArrival ? 1 - smooth((t - 0.70) / 0.30) : 1;
              const targetTurn = dir * enterTurn * flareTurn;
              flightTurn.set(initialTurn * (1 - enterTurn) + targetTurn);
              if (playback) {
                const speedY = dy * travelSpeed + vy * momentumSpeed - arc * 32 * t * rest * (1 - 2 * t) / seconds;
                debugPower.set(power * Math.min(1.7, 0.5 + Math.hypot(speedX, speedY) / 850));
              }
            }
            const curShiftX = scrollShiftX - baseShiftX;
            const curShiftY = scrollShiftY - baseShiftY;
            x.set(startX + curShiftX + dx * travel + vx * seconds * momentum);
            y.set((fall
              ? startY + vy * seconds * t + (dy - vy * seconds) * t * t
              : startY + dy * travel + vy * seconds * momentum - arc * 16 * t * t * rest * rest) + curShiftY);
            rotate.set(fall
              ? startRotate + (26 - startRotate) * t * t
              : startRotate * rest * rest + Math.max(-13, Math.min(13, speedX / 72)) * Math.sin(Math.PI * t));
          },
          onComplete: () => { signal.removeEventListener('abort', cancel); resolve(); },
        }));
      });
    };
    const fly = (motion?: 'hop' | 'depart') => {
      playback?.markPhase();
      debugPower.set(thrust.get() * 0.5);
      landingMotion?.stop(); landingMotion = animateValue(landing, 0, { duration: 0.18 });
      setScene({ pose: { arms: 'flight', legs: 'flight' }, flying: true, hovering: false, visible: true, power: 1, tilt: 0, motion });
    };
    const perch = () => {
      playback?.markPhase();
      flightTurn.set(0);
      setScene({ pose: { arms: 'seatedGrip', legs: 'dangling' }, flying: false, hovering: false, visible: true, power: 0, tilt: 0, motion: 'land' });
      landingMotion?.stop();
      if (!reduced) landingMotion = animateValue(landing, [landing.get(), 2.5, 0], { duration: 0.3, ease: 'easeOut' });
    };
    const hide = () => {
      setScene(current => ({ ...current, visible: false, flying: false, hovering: false, peek: undefined }));
    };
    const drawer = () => document.querySelector<HTMLElement>('[data-mascot-chat]');
    let resizeObserver: ResizeObserver | undefined;
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    let settleTimer: ReturnType<typeof setTimeout> | undefined;
    let cardScroll: ((event: Event) => void) | undefined;
    let cardResize: (() => void) | undefined;
    let track: (() => void) | undefined;

    const run = async () => {
      if (!pageVisible) { hide(); return; }
      if (state.mode === 'FLYING_TO_CHAT' || state.mode === 'PERCHED_ON_CHAT') {
        // The drawer is lazy too. Await its actual DOM rather than assuming both
        // chunks arrive in a particular order. Abort stops this retry on close.
        let element = drawer();
        while (!element) { await wait(30, scheduleInRealTime); element = drawer(); }
        if (reduced) { const point = chatSeat(element); x.set(point.x); y.set(point.y); rotate.set(0); landing.set(0); perch(); dispatch({ type: 'LANDED' }); }
        else if (state.mode === 'FLYING_TO_CHAT') {
          const target = chatSeat(element);
          if (!visibleRef.current) {
            // Launch cleanly from just outside the viewport edge with zero stale velocity
            // so the entire graceful 3/4 fly-in arc is visible instead of zipping offscreen.
            x.jump(innerWidth + 12);
            y.jump(Math.max(48, target.y - 135));
            rotate.jump(0);
            thrust.jump(0);
            flightTurn.jump(0);
          }
          fly();
          await move(target, 1750);
          dispatch({ type: 'LANDED' });
          return;
        }
        else perch();
        track = () => {
          clearTimeout(resizeTimer);
          resizeTimer = setTimeout(() => {
            if (signal.aborted) return;
            const panel = drawer();
            if (panel) {
              const point = chatSeat(panel);
              if (reduced) { x.set(point.x); y.set(point.y); }
              else if (Math.hypot(point.x - x.get(), point.y - y.get()) > 0.5) {
                seatMotion.forEach(control => control.stop());
                playback?.markPhase();
                seatMotion = [animateValue(x, point.x, { type: 'spring', duration: 0.5, bounce: 0.1 }), animateValue(y, point.y, { type: 'spring', duration: 0.5, bounce: 0.1 })];
              }
            }
          }, 60);
        };
        resizeObserver = new ResizeObserver(track);
        resizeObserver.observe(element);
        window.addEventListener('resize', track);
        window.addEventListener('lcc:chat-settled', track);
        window.visualViewport?.addEventListener('resize', track);
        window.visualViewport?.addEventListener('scroll', track);
        // A newly opened drawer can still be finishing its entrance spring.
        settleTimer = setTimeout(track, 160);
        return;
      }
      if (state.mode === 'FREE_FALLING') {
        playback?.markPhase();
        thrust.set(0);
        flightTurn.set(0);
        setScene({ pose: idlePose, flying: false, hovering: false, visible: true, power: 0, tilt: 0 });
        await move({ x: x.get() + 25, y: innerHeight + 150 }, 720, true);
        hide(); dispatch({ type: 'FALLEN' }); return;
      }
      if (state.mode === 'HIDDEN_COOLDOWN') { playback?.markPhase(); hide(); await wait(1800 + Math.random() * 700); dispatch({ type: 'COOLED' }); return; }
      if (!state.scenario || !desktop || reduced) { hide(); return; }
      const { scenario } = state.scenario;
      // Clone anchor rects so passive scroll updates stay layout-read-free.
      const anchors = state.scenario.anchors.map(anchor => ({
        element: anchor.element,
        rect: {
          left: anchor.rect.left,
          right: anchor.rect.right,
          top: anchor.rect.top,
          bottom: anchor.rect.bottom,
          width: anchor.rect.width,
          height: anchor.rect.height,
        } as DOMRect,
      }));
      let lastScrollX = window.scrollX;
      let lastScrollY = window.scrollY;
      // Keep the bear smoothly anchored to its card while scrolling as long as it
      // remains in the viewport; only end the scene once it scrolls out of view.
      cardScroll = event => {
        if (event.target instanceof Element && event.target.closest('[data-mascot-debug]')) return;
        const dX = -(window.scrollX - lastScrollX);
        const dY = -(window.scrollY - lastScrollY);
        if (!dX && !dY) return;
        lastScrollX = window.scrollX;
        lastScrollY = window.scrollY;
        scrollShiftX += dX;
        scrollShiftY += dY;
        for (const anchor of anchors) {
          anchor.rect = {
            ...anchor.rect,
            left: anchor.rect.left + dX,
            right: anchor.rect.right + dX,
            top: anchor.rect.top + dY,
            bottom: anchor.rect.bottom + dY,
          } as DOMRect;
        }
        x.jump(x.get() + dX);
        y.jump(y.get() + dY);
        if (y.get() < -104 || y.get() > innerHeight + 28) {
          hide(); dispatch({ type: 'SCENARIO_DONE' });
        }
      };
      cardResize = () => { hide(); dispatch({ type: 'SCENARIO_DONE' }); };
      window.addEventListener('scroll', cardScroll, { passive: true });
      window.addEventListener('resize', cardResize);
      let anchorIndex = 0;
      const fromLeft = Math.random() > 0.5;
      x.jump(fromLeft ? -86 : innerWidth + 10);
      y.jump(Math.max(56, anchors[0].rect.top - 110));
      rotate.jump(0);
      thrust.jump(0);
      flightTurn.jump(0);
      const exit = () => ({ x: x.get() < innerWidth / 2 ? -120 : innerWidth + 120, y: Math.max(20, y.get() - 130) });
      for (const step of scenario.steps) {
        if (signal.aborted) return;
        const anchor = anchors[anchorIndex];
        if (!anchor.element.isConnected) { dispatch({ type: 'SCENARIO_DONE' }); return; }
        const target = seatOn(anchor.rect);
        switch (step.action) {
          case 'fly': fly(); await move(target, step.duration); break;
          case 'perch': perch(); await wait(step.duration); break;
          case 'hop': anchorIndex = 1; fly('hop'); await move(seatOn(anchors[1].rect), step.duration); break;
          case 'hide': playback?.markPhase(); hide(); await wait(2000 + Math.random() * 1500); anchorIndex = 1; break;
          case 'hover': {
            // Measure the visible section heading once at the start of hover.
            const heading = anchor.element.closest('section, footer')?.querySelector('h2');
            const headingRect = heading?.getBoundingClientRect();
            const beside = headingRect ? { x: Math.min(innerWidth - 105, headingRect.right + 8), y: Math.max(35, headingRect.top - 32) } : { x: target.x, y: target.y - 28 };
            fly(); await move(beside, 650);
            playback?.markPhase();
            setScene(current => ({ ...current, flying: false, hovering: true, pose: { arms: 'flight', legs: 'flight' }, power: 0.4 }));
            const hoverBaseY = y.get();
            const hoverShiftStart = scrollShiftY;
            const bob = animate(0, 1, {
              duration: 1.8, repeat: Infinity, ease: 'linear', ...timing,
              onUpdate: phase => {
                if (!signal.aborted) y.set(hoverBaseY + (scrollShiftY - hoverShiftStart) - Math.sin(phase * Math.PI) * 5);
              },
            });
            controls.push(bob);
            await wait(step.duration); bob.stop(); break;
          }
          case 'depart': fly('depart'); await move(exit(), step.duration, false, false); hide(); break;
          case 'peek': {
            await prepareMascotArt();
            if (signal.aborted) return;
            playback?.markPhase();
            const { rect } = anchor;
            const otherRects = [...document.querySelectorAll<HTMLElement>('[data-mascot-anchor]')]
              .filter(el => el !== anchor.element && el.getAttribute('aria-hidden') !== 'true'
                && (!el.checkVisibility || el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })))
              .map(el => el.getBoundingClientRect());
            const edges = (['top', 'left', 'right'] as const).filter(edge => canPeek(rect, edge, innerWidth, otherRects, anchor.element));
            const edge = state.scenario.peekEdge ?? (edges.length ? edges[Math.floor(Math.random() * edges.length)] : 'top');
            const point = peekPoint(rect, edge, target.x);
            // The canvas stays registered to the card for the whole shot.
            // Each drawing masks the body at the edge and paints the paws over it.
            x.jump(point.x); y.jump(point.y); rotate.jump(0); landing.jump(0);
            setScene({ pose: idlePose, flying: false, hovering: false, visible: true, peek: { edge, hold: step.duration }, power: 0, tilt: 0 });
            await wait(PEEK_APPROACH + step.duration + PEEK_RELEASE);
            hide(); break;
          }
        }
      }
      dispatch({ type: 'SCENARIO_DONE' });
    };
    void run().catch(error => { if (!signal.aborted) { console.error('Mascot choreography failed', error); hide(); dispatch({ type: 'SCENARIO_DONE' }); } });
    return () => {
      abort.abort(); controls.forEach(control => control.stop());
      clearTimeout(resizeTimer); clearTimeout(settleTimer); resizeObserver?.disconnect();
      if (track) { window.removeEventListener('resize', track); window.removeEventListener('lcc:chat-settled', track); window.visualViewport?.removeEventListener('resize', track); window.visualViewport?.removeEventListener('scroll', track); }
      if (cardScroll) window.removeEventListener('scroll', cardScroll);
      if (cardResize) window.removeEventListener('resize', cardResize);
    };
  }, [state.mode, state.scenario, desktop, reduced, pageVisible, x, y, rotate, landing, thrust, flightTurn, debugPower, playback, schedule, speedOf]);

  // Suspending a tab or changing mobile/reduced-motion guards releases a run.
  useEffect(() => {
    if ((!desktop || reduced || !pageVisible) && state.scenario) dispatch({ type: 'SCENARIO_DONE' });
  }, [desktop, reduced, pageVisible, state.scenario]);

  useEffect(() => {
    if (!open && (state.mode === 'HIDDEN_COOLDOWN' || state.mode === 'ROAMING')) onHidden?.();
  }, [open, state.mode, onHidden]);

  const thinking = state.open && state.activity === 'chat_thinking';
  const ready = state.open && state.activity === 'chat_ready';
  const falling = state.mode === 'FREE_FALLING';
  const visible = scene.visible && pageVisible && state.mode !== 'HIDDEN_COOLDOWN'
    && !(state.mode === 'ROAMING' && (!desktop || reduced));
  const expression: MascotExpression = preview.expression ?? (falling ? 'surprised' : state.reaction || ready ? 'happy' : thinking ? 'thinking' : (scene.flying || scene.hovering) ? 'flight' : 'idle');
  const pose = { ...scene.pose, ...(thinking && !falling ? { arms: 'thinking' as const } : {}), ...preview };
  let clip: ClipName = 'idle';
  let after: ClipName | undefined;
  if (scene.peek) clip = scene.peek.edge === 'top' ? 'peekTop' : 'peekSide';
  else if (falling) clip = 'fall';
  else if (scene.flying) { clip = scene.motion === 'hop' || scene.motion === 'depart' ? scene.motion : 'takeoff'; after = 'flight'; }
  else if (scene.hovering) clip = 'hover';
  else if (pose.arms === 'faceTouch' || state.reaction === 'paw_face_touch') { clip = 'faceTouch'; after = 'seated'; }
  else if (state.reaction === 'head_shake') { clip = 'shake'; after = 'seated'; }
  else if (ready) { clip = reduced ? 'happy' : 'ready'; after = 'happy'; }
  else if (pose.arms === 'thinking' || expression === 'thinking') clip = reduced ? 'thinkStill' : 'thinking';
  else if (expression === 'happy') clip = 'happy';
  else if (expression === 'surprised') clip = 'fall';
  else if (pose.arms === 'flight' || pose.legs === 'flight' || expression === 'flight') clip = 'flight';
  else if (pose.arms === 'seatedGrip' || pose.legs === 'dangling') {
    clip = scene.motion === 'land' && !reduced ? 'land' : 'seated';
    if (clip === 'land') after = 'seated';
  }
  const cue = state.reaction ? state.reactionId : state.burst;
  const stationaryClip = falling || scene.flying || scene.hovering || scene.peek ? null : clip;
  useEffect(() => {
    if (stationaryClip && stationaryClip !== 'land' && visible) playback?.markPhase();
  }, [playback, stationaryClip, cue, visible]);
  const peekHitArea = scene.peek?.edge === 'top' ? 'inset(0px 8px 22px 8px)'
    : scene.peek?.edge === 'left' ? 'inset(0px 32px 0px 0px)'
      : scene.peek ? 'inset(0px 0px 0px 32px)' : undefined;
  const cute = () => dispatch({ type: 'CUTE', reaction: Math.random() > 0.5 ? 'head_shake' : 'paw_face_touch' });
  const manualScenario = (id: string, edge?: PeekEdge) => {
    setPreview({}); setDebugMessage('');
    if (!desktop || reduced || open || state.scenario || state.mode !== 'ROAMING') { setDebugMessage('Close chat and wait for cooldown; scenarios require desktop with motion enabled.'); return; }
    const run = choose(id, edge);
    if (run) startScenario(run); else setDebugMessage('Scroll to visible cards and headings; hops need two cards in one row.');
  };

  const activeSample = DEBUG_SAMPLES.find(item => item.id === sampleId) ?? DEBUG_SAMPLES[0];
  const recordSampleClip = () => {
    const canvas = sampleCanvasRef.current;
    if (!canvas || recordingSample || typeof MediaRecorder === 'undefined' || !('captureStream' in canvas)) {
      setDebugMessage('Canvas recording is unavailable in this browser.');
      return;
    }
    const stream = canvas.captureStream(60);
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
    const recorder = new MediaRecorder(stream, { mimeType });
    const chunks: Blob[] = [];
    recorder.ondataavailable = event => { if (event.data.size > 0) chunks.push(event.data); };
    recorder.onstop = () => {
      setRecordingSample(false);
      stream.getTracks().forEach(track => track.stop());
      const blob = new Blob(chunks, { type: mimeType });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `vini-jr-${activeSample.id}.webm`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      setDebugMessage(`Saved vini-jr-${activeSample.id}.webm`);
    };
    setRecordingSample(true);
    setSampleCue(value => value + 1);
    recorder.start();
    window.setTimeout(() => { if (recorder.state === 'recording') recorder.stop(); }, 3000);
  };

  return createPortal(<>
    <div data-mascot-overlay data-mode={state.mode} data-activity={state.activity} data-scenario={state.scenario?.scenario.id ?? ''} data-visible={visible} style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 46, overflow: 'clip' }}>
      {visible && <motion.button type="button" data-mascot-body disabled={falling} aria-label={label} onClick={event => { event.stopPropagation(); cute(); }}
        style={{ position: 'absolute', left: 0, top: 0, width: 96, height: 96, padding: 0, border: 0, background: 'transparent', pointerEvents: falling ? 'none' : 'auto', transform, transformOrigin: '48px 88px', clipPath: peekHitArea, cursor: 'pointer', borderRadius: 20 }}
        className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400">
        <motion.div className="mascot-stage" style={{ transform: scene.peek ? undefined : landingTransform, transformOrigin: '48px 70px' }}>
          <MascotCanvas clip={clip} after={after} cue={cue} peek={scene.peek}
            expression={expression} power={scene.flying ? (playback ? debugPower : velocityPower) : scene.hovering ? scene.power : undefined} tilt={scene.tilt}
            flightTurn={scene.flying ? flightTurn : 0}
            thinking={thinking} lightbulb={ready} burst={!falling && activeBurst > 0} smoke={falling} reduced={reduced} playback={playback} />
        </motion.div>
      </motion.button>}
    </div>
    {playback && <aside data-mascot-debug aria-label="Mascot debug" className="flex flex-col overflow-hidden [&_button]:rounded [&_button]:border [&_button]:border-slate-600 [&_button]:px-2 [&_button]:py-1 [&_button:hover]:bg-slate-700" style={{ position: 'fixed', zIndex: 60, left: 8, bottom: desktop ? 8 : 72, maxWidth: 'min(340px, calc(100vw - 16px))', maxHeight: desktop ? '50vh' : '44vh', background: '#111318', color: '#e0f2fe', border: '1px solid #2e3444', borderRadius: 12, font: '12px monospace' }}>
      <div role="group" aria-label="Animation playback" className="flex shrink-0 flex-wrap items-center gap-2 border-b border-slate-700 p-3 text-xs [&_button]:text-xs [&_select]:text-xs">
        <button type="button" onClick={() => playback.setRate(frozen ? direction * speed : 0)}>
          {frozen ? 'Resume animation' : 'Freeze animation'}
        </button>
        <label className="flex items-center gap-2">
          Playback speed
          <select className="rounded border border-slate-600 bg-slate-900 p-1" value={speed} onChange={event => {
            const next = Number(event.target.value);
            setSpeed(next);
            if (!frozen) playback.setRate(direction * next);
          }}>
            {[1, 0.5, 0.25, 0.1].map(rate => <option key={rate} value={rate}>{rate}×</option>)}
          </select>
        </label>
        <button type="button" onClick={() => { setDirection(-direction); playback.setRate(-direction * speed); }}>
          {direction === 1 ? 'Reverse' : 'Play forward'}
        </button>
        <button type="button" aria-label="Step back one frame" onClick={() => playback.step(-1)}>← Frame</button>
        <button type="button" aria-label="Step forward one frame" onClick={() => playback.step(1)}>Frame →</button>
        <button type="button" aria-label="Restart phase" onClick={() => { setDirection(1); playback.restart(); }}>Restart</button>
      </div>
      <div data-mascot-director-scroll className="min-h-0 overflow-y-auto overscroll-contain p-3">
        <details onToggle={event => {
          setSampleOpen(event.currentTarget.open);
          if (event.currentTarget.open && !visible) playback.markPhase();
        }}>
          <summary className="cursor-pointer">Canvas sample</summary>
          {sampleOpen && <div className="my-2 flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-3">
              <figure>
                <div
                  className={`mascot-stage overflow-hidden rounded-md outline ${sampleSurface === 'light' ? 'bg-slate-100 outline-slate-300' : 'bg-slate-950 outline-slate-600'}`}
                  style={{ transform: 'scale(1.25)', transformOrigin: 'top left', marginRight: 24, marginBottom: 24 }}
                >
                  <MascotCanvas
                    clip={activeSample.clip}
                    after={activeSample.after}
                    cue={sampleCue}
                    power={activeSample.power}
                    tilt={activeSample.tilt}
                    flightTurn={activeSample.flightTurn}
                    thinking={activeSample.thinking}
                    lightbulb={activeSample.lightbulb}
                    burst={activeSample.burst}
                    smoke={activeSample.smoke}
                    peek={activeSample.peek}
                    variant="mechanical"
                    reduced={reduced}
                    running={pageVisible}
                    playback={playback}
                    canvasRef={node => { sampleCanvasRef.current = node; }}
                  />
                </div>
                <figcaption className="mt-1 text-center">{activeSample.label}</figcaption>
              </figure>
              <div className="flex flex-col gap-1.5">
                <button type="button" onClick={() => setSampleSurface(mode => mode === 'dark' ? 'light' : 'dark')}>
                  Backdrop: {sampleSurface}
                </button>
                <button type="button" onClick={() => setSampleCue(value => value + 1)}>
                  Replay pose
                </button>
                <button type="button" disabled={recordingSample} onClick={recordSampleClip}>
                  {recordingSample ? 'Recording 3s…' : 'Record 3s WebM'}
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {DEBUG_SAMPLES.map(item => (
                <button
                  key={item.id}
                  type="button"
                  style={item.id === sampleId ? { background: '#263b7a', borderColor: '#67d4ff' } : undefined}
                  onClick={() => {
                    setSampleId(item.id);
                    setSampleCue(value => value + 1);
                    if (!visible) playback.markPhase();
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>}
        </details>
        <details open><summary>Mascot director</summary>
          <p role="status">{state.mode} · {state.activity} {state.reaction ?? ''}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {['open', 'thinking', 'ready', 'close'].map(action => <button type="button" key={action} onClick={() => {
              if (action === 'open' || action === 'close') window.dispatchEvent(new Event(`lcc:assistant-${action}`));
              else dispatch({ type: action === 'thinking' ? 'THINK' : 'READY' });
            }}>Chat {action}</button>)}
            {(['head_shake', 'paw_face_touch'] as const).map(reaction => <button type="button" key={reaction} onClick={() => dispatch({ type: 'CUTE', reaction })}>{reaction}</button>)}
            <button type="button" onClick={() => {
              setPreview({});
              if (state.open) dispatch({ type: chat.busy ? 'THINK' : 'IDLE' });
            }}>Reset preview</button>
            <button type="button" onClick={() => setAutoRoam(value => !value)}>
              {autoRoam ? 'Pause automatic roaming' : 'Resume automatic roaming'}
            </button>
          </div>
          <p>Arms</p><div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>{(['idle', 'flight', 'seatedGrip', 'thinking', 'faceTouch'] as const).map(arms => <button type="button" key={arms} onClick={() => setPreview(value => ({ ...value, arms }))}>Arms {arms}</button>)}</div>
          <p>Legs</p><div style={{ display: 'flex', gap: 8 }}>{(['idle', 'flight', 'dangling'] as const).map(legs => <button type="button" key={legs} onClick={() => setPreview(value => ({ ...value, legs }))}>Legs {legs}</button>)}</div>
          <p>Eyes</p><div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>{(['idle', 'flight', 'thinking', 'happy', 'surprised'] as const).map(expression => <button type="button" key={expression} onClick={() => setPreview(value => ({ ...value, expression }))}>Eyes {expression}</button>)}</div>
          <p>Scenarios</p><div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>{scenarios.map(scenario => <button type="button" key={scenario.id} onClick={() => manualScenario(scenario.id)}>{scenario.id}</button>)}</div>
          <div className="mt-2 flex flex-wrap gap-2">{(['top', 'left', 'right'] as const).map(edge =>
            <button type="button" key={edge} onClick={() => manualScenario('card_edge_peek', edge)}>Peek {edge}</button>
          )}</div>
          {debugMessage && <p role="status">{debugMessage}</p>}
        </details>
      </div>
    </aside>}
  </>, document.body);
}
