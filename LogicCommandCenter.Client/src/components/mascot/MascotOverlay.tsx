import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { animate, motion, useMotionTemplate, useMotionValue, useTransform } from 'motion/react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { MascotCanvas, prepareMascotArt } from './MascotCanvas';
import { canPeek, peekPoint, PEEK_APPROACH, PEEK_RELEASE } from './mascotClips';
import type { ClipName, Peek, PeekEdge } from './mascotClips';
import { chatSeat, seatOn, useMascotDirector } from './useMascotDirector';
import { useMascotMachine } from './useMascotMachine';
import { scenarios } from './scenarios';
import type { ArmPose, LegPose, MascotChatState, MascotExpression, MascotPose, Point, ScenarioRun } from './types';

interface Props { open: boolean; chat: MascotChatState; label: string }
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

export default function MascotOverlay({ open, chat, label }: Props) {
  const reduced = !!useReducedMotion();
  const [desktop, setDesktop] = useState(() => innerWidth >= 768);
  const [pageVisible, setPageVisible] = useState(() => !document.hidden);
  const [state, dispatch] = useMascotMachine();
  const [scene, setScene] = useState<Scene>({ pose: idlePose, flying: false, hovering: false, visible: false, power: 0, tilt: 0 });
  const [debug] = useState(() => import.meta.env.VITE_APP_ENV === 'development'
    && new URLSearchParams(location.search).get('mascotDebug') === '1');
  const [sampleOpen, setSampleOpen] = useState(false);
  const [autoRoam, setAutoRoam] = useState(true);
  const [preview, setPreview] = useState<{ arms?: ArmPose; legs?: LegPose; expression?: MascotExpression }>({});
  const [activeBurst, setActiveBurst] = useState(0);
  const [debugMessage, setDebugMessage] = useState('');
  const [guideAway, setGuideAway] = useState(false);
  const x = useMotionValue(innerWidth + 110);
  const y = useMotionValue(innerHeight * 0.4);
  const rotate = useMotionValue(0);
  const scale = useMotionValue(1);
  const thrust = useMotionValue(0);
  const landing = useMotionValue(0);
  const landWidth = useTransform(landing, [0, 2.5], [1, 1.035]);
  const landHeight = useTransform(landing, [0, 2.5], [1, 0.96]);
  const landingTransform = useMotionTemplate`translateY(${landing}px) scale(${landWidth}, ${landHeight})`;
  const velocityPower = useTransform([x, y, thrust], () =>
    thrust.get() * Math.min(1.7, 0.5 + Math.hypot(x.getVelocity(), y.getVelocity()) / 850));
  const transform = useMotionTemplate`translate3d(${x}px, ${y}px, 0) rotate(${rotate}deg) scale(${scale})`;
  const previous = useRef({ open: false, busy: false, completed: chat.completed });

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
    const timer = setTimeout(() => setActiveBurst(0), 450);
    return () => clearTimeout(timer);
  }, [state.burst]);

  useEffect(() => {
    if (state.activity !== 'chat_ready') return;
    const timer = setTimeout(() => dispatch({ type: 'IDLE' }), 2800);
    return () => clearTimeout(timer);
  }, [state.activity, chat.completed]);
  useEffect(() => {
    if (!state.reaction) return;
    const timer = setTimeout(() => dispatch({ type: 'CUTE_DONE' }), 1200);
    return () => clearTimeout(timer);
  }, [state.reaction, state.reactionId]);

  const startScenario = useCallback((run: ScenarioRun) => dispatch({ type: 'SCENARIO', run }), []);
  const choose = useMascotDirector(autoRoam && desktop && !reduced && pageVisible && state.mode === 'ROAMING' && !state.scenario && !open, startScenario, desktop && !reduced && pageVisible);

  useEffect(() => {
    const abort = new AbortController();
    const { signal } = abort;
    const controls: { stop: () => void }[] = [];
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const pause = (ms: number) => new Promise<void>((resolve, reject) => {
      if (signal.aborted) { reject(signal.reason); return; }
      const done = () => { timers.delete(timer); signal.removeEventListener('abort', cancel); resolve(); };
      const timer = setTimeout(done, ms);
      const cancel = () => { clearTimeout(timer); timers.delete(timer); reject(signal.reason); };
      timers.add(timer); signal.addEventListener('abort', cancel, { once: true });
    });
    const move = async (point: Point, duration: number, fall = false) => {
      const startX = x.get(), startY = y.get(), startRotate = rotate.get();
      const startScale = scale.get();
      const vx = x.getVelocity(), vy = y.getVelocity();
      const dx = point.x - startX, dy = point.y - startY;
      // Give powered flight room to bank and brake. A power cut still drops quickly.
      const seconds = duration / 1000 * (fall ? 1 : 1.24);
      const arc = Math.min(104, Math.max(28, Math.hypot(dx, dy) * 0.16));
      if (!fall) setScene(current => ({ ...current, power: 1, tilt: -Math.max(-16, Math.min(16, dx / 28)) * 0.7 }));
      const initialThrust = thrust.get();
      // One continuous trajectory: retain incoming momentum on interruption,
      // arc above the destination, then brake to zero velocity at contact.
      // Completion follows the final animation frame, never a competing timer.
      await new Promise<void>((resolve, reject) => {
        if (signal.aborted) { reject(signal.reason); return; }
        const cancel = () => reject(signal.reason);
        signal.addEventListener('abort', cancel, { once: true });
        controls.push(animate(0, 1, {
          duration: seconds, ease: 'linear',
          onUpdate: t => {
            const rest = 1 - t;
            const travel = t * t * (3 - 2 * t);
            scale.set(startScale + (1 - startScale) * travel);
            const momentum = t * rest * rest;
            const speedX = dx * 6 * t * rest / seconds + vx * rest * (1 - 3 * t);
            if (!fall) {
              const ignition = Math.min(1, t / 0.17);
              const braking = Math.min(1, rest / 0.24);
              thrust.set((initialThrust + (1 - initialThrust) * ignition) * braking);
            }
            x.set(startX + dx * travel + vx * seconds * momentum);
            y.set(fall
              ? startY + vy * seconds * t + (dy - vy * seconds) * t * t
              : startY + dy * travel + vy * seconds * momentum - arc * 16 * t * t * rest * rest);
            rotate.set(fall
              ? startRotate + (26 - startRotate) * t * t
              : startRotate * rest * rest + Math.max(-16, Math.min(16, speedX / 60)) * Math.sin(Math.PI * t));
          },
          onComplete: () => { signal.removeEventListener('abort', cancel); resolve(); },
        }));
      });
    };
    const fly = (motion?: 'hop' | 'depart') => {
      landing.stop(); controls.push(animate(landing, 0, { duration: 0.18 }));
      setScene({ pose: { arms: 'flight', legs: 'flight' }, flying: true, hovering: false, visible: true, power: 1, tilt: 0, motion });
    };
    const perch = () => {
      setScene({ pose: { arms: 'seatedGrip', legs: 'dangling' }, flying: false, hovering: false, visible: true, power: 0, tilt: 0, motion: 'land' });
      if (!reduced) controls.push(animate(landing, [landing.get(), 2.5, 0], { duration: 0.3, ease: 'easeOut' }));
    };
    const hide = () => {
      setGuideAway(false);
      setScene(current => ({ ...current, visible: false, flying: false, hovering: false, peek: undefined }));
    };
    const drawer = () => document.querySelector<HTMLElement>('[data-mascot-chat]');
    let resizeObserver: ResizeObserver | undefined;
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    let settleTimer: ReturnType<typeof setTimeout> | undefined;
    let cardScroll: ((event: Event) => void) | undefined;
    let track: (() => void) | undefined;

    const run = async () => {
      if (!pageVisible) { hide(); return; }
      if (state.mode === 'FLYING_TO_CHAT' || state.mode === 'PERCHED_ON_CHAT') {
        // The drawer is lazy too. Await its actual DOM rather than assuming both
        // chunks arrive in a particular order. Abort stops this retry on close.
        let element = drawer();
        while (!element) { await pause(30); element = drawer(); }
        const guide = !document.querySelector('[data-mascot-body]')
          ? document.querySelector('[data-mascot-guide]')?.getBoundingClientRect()
          : undefined;
        const visibleGuide = guide && guide.top >= 0 && guide.bottom <= innerHeight && guide.width > 0;
        if (visibleGuide) setGuideAway(true);
        if (reduced) { const point = chatSeat(element); x.set(point.x); y.set(point.y); rotate.set(0); scale.set(1); landing.set(0); perch(); dispatch({ type: 'LANDED' }); }
        else if (state.mode === 'FLYING_TO_CHAT') {
          if (visibleGuide) {
            x.jump(guide.left + guide.width / 2 - 48); y.jump(guide.bottom - 88);
            rotate.jump(0); scale.jump(0.75);
            setScene({ pose: idlePose, flying: false, hovering: false, visible: true, power: 0, tilt: 0 });
            await pause(100);
          }
          fly();
          await move(chatSeat(element), 850);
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
                x.stop(); y.stop();
                controls.push(animate(x, point.x, { type: 'spring', duration: 0.5, bounce: 0.1 }), animate(y, point.y, { type: 'spring', duration: 0.5, bounce: 0.1 }));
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
        thrust.set(0);
        setScene({ pose: idlePose, flying: false, hovering: false, visible: true, power: 0, tilt: 0 });
        await move({ x: x.get() + 25, y: innerHeight + 150 }, 720, true);
        hide(); dispatch({ type: 'FALLEN' }); return;
      }
      if (state.mode === 'HIDDEN_COOLDOWN') { hide(); await pause(1800 + Math.random() * 700); dispatch({ type: 'COOLED' }); return; }
      if (!state.scenario || !desktop || reduced) { hide(); return; }
      const { scenario, anchors } = state.scenario;
      // Cancel card choreography as soon as its geometry could become stale;
      // scroll handlers do no measurements and schedule no per-frame work.
      cardScroll = event => {
        if (event.target instanceof Element && event.target.closest('[data-mascot-debug]')) return;
        hide(); dispatch({ type: 'SCENARIO_DONE' });
      };
      window.addEventListener('scroll', cardScroll, { passive: true, capture: true });
      window.addEventListener('resize', cardScroll);
      let anchorIndex = 0;
      x.set(Math.random() > 0.5 ? -120 : innerWidth + 120); y.set(Math.max(100, anchors[0].rect.top - 120));
      const exit = () => ({ x: x.get() < innerWidth / 2 ? -130 : innerWidth + 130, y: Math.max(20, y.get() - 130) });
      for (const step of scenario.steps) {
        if (signal.aborted) return;
        const anchor = anchors[anchorIndex];
        if (!anchor.element.isConnected) { dispatch({ type: 'SCENARIO_DONE' }); return; }
        const target = seatOn(anchor.rect);
        switch (step.action) {
          case 'fly': fly(); await move(target, step.duration); break;
          case 'perch': perch(); await pause(step.duration); break;
          case 'hop': anchorIndex = 1; fly('hop'); await move(seatOn(anchors[1].rect), step.duration); break;
          case 'hide': hide(); await pause(2000 + Math.random() * 1500); anchorIndex = 1; break;
          case 'hover': {
            // Measure the visible section heading once at the start of hover.
            const heading = anchor.element.closest('section, footer')?.querySelector('h2');
            const headingRect = heading?.getBoundingClientRect();
            const beside = headingRect ? { x: Math.min(innerWidth - 105, headingRect.right + 8), y: Math.max(35, headingRect.top - 32) } : { x: target.x, y: target.y - 28 };
            fly(); await move(beside, 350);
            setScene(current => ({ ...current, flying: false, hovering: true, pose: { arms: 'flight', legs: 'flight' }, power: 0.4 }));
            controls.push(animate(y, [beside.y, beside.y - 5, beside.y], { duration: 1.8, repeat: Infinity, ease: 'easeInOut' }));
            await pause(step.duration); y.stop(); break;
          }
          case 'depart': fly('depart'); await move(exit(), step.duration); hide(); break;
          case 'peek': {
            await prepareMascotArt();
            if (signal.aborted) return;
            const { rect } = anchor;
            const edges = (['top', 'left', 'right'] as const).filter(edge => canPeek(rect, edge, innerWidth));
            const edge = state.scenario.peekEdge ?? edges[Math.floor(Math.random() * edges.length)];
            const point = peekPoint(rect, edge, target.x);
            // The canvas stays registered to the card for the whole shot.
            // Each drawing masks the body at the edge and paints the paws over it.
            x.jump(point.x); y.jump(point.y); rotate.jump(0); scale.jump(1); landing.jump(0);
            setScene({ pose: idlePose, flying: false, hovering: false, visible: true, peek: { edge, hold: step.duration }, power: 0, tilt: 0 });
            await pause(PEEK_APPROACH + step.duration + PEEK_RELEASE);
            hide(); break;
          }
        }
      }
      dispatch({ type: 'SCENARIO_DONE' });
    };
    void run().catch(error => { if (!signal.aborted) { console.error('Mascot choreography failed', error); hide(); dispatch({ type: 'SCENARIO_DONE' }); } });
    return () => {
      abort.abort(); controls.forEach(control => control.stop()); timers.forEach(clearTimeout);
      clearTimeout(resizeTimer); clearTimeout(settleTimer); resizeObserver?.disconnect();
      if (track) { window.removeEventListener('resize', track); window.removeEventListener('lcc:chat-settled', track); window.visualViewport?.removeEventListener('resize', track); window.visualViewport?.removeEventListener('scroll', track); }
      if (cardScroll) { window.removeEventListener('scroll', cardScroll, true); window.removeEventListener('resize', cardScroll); }
    };
  }, [state.mode, state.scenario, desktop, reduced, pageVisible, x, y, rotate, scale, landing, thrust]);

  // Suspending a tab or changing mobile/reduced-motion guards releases a run.
  useEffect(() => {
    if ((!desktop || reduced || !pageVisible) && state.scenario) dispatch({ type: 'SCENARIO_DONE' });
  }, [desktop, reduced, pageVisible, state.scenario]);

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
  const peekHitArea = scene.peek?.edge === 'top' ? 'inset(5px 15px 25px 14px)'
    : scene.peek?.edge === 'left' ? 'inset(10px 33px 15px 19px)'
      : scene.peek ? 'inset(10px 19px 15px 33px)' : undefined;
  const cute = () => dispatch({ type: 'CUTE', reaction: Math.random() > 0.5 ? 'head_shake' : 'paw_face_touch' });
  const manualScenario = (id: string, edge?: PeekEdge) => {
    setPreview({}); setDebugMessage('');
    if (!desktop || reduced || open || state.scenario || state.mode !== 'ROAMING') { setDebugMessage('Close chat and wait for cooldown; scenarios require desktop with motion enabled.'); return; }
    const run = choose(id, edge);
    if (run) startScenario(run); else setDebugMessage('Scroll to visible cards and headings; hops need two cards in one row.');
  };

  return createPortal(<>
    <div data-mascot-overlay data-mode={state.mode} data-activity={state.activity} data-scenario={state.scenario?.scenario.id ?? ''} data-visible={visible} data-guide-away={visible && guideAway ? '' : undefined} style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 41, overflow: 'clip' }}>
      {visible && <motion.button type="button" data-mascot-body aria-label={label} onClick={event => { event.stopPropagation(); cute(); }}
        style={{ position: 'absolute', left: 0, top: 0, width: 96, height: 96, padding: 0, border: 0, background: 'transparent', pointerEvents: 'auto', transform, transformOrigin: '48px 88px', clipPath: peekHitArea, cursor: 'pointer', borderRadius: 20 }}
        className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400">
        <motion.div className="mascot-stage" style={{ transform: scene.peek ? undefined : landingTransform, transformOrigin: '48px 70px' }}>
          <MascotCanvas clip={clip} after={after} cue={state.reaction ? state.reactionId : state.burst} peek={scene.peek}
            expression={expression} power={scene.flying ? velocityPower : scene.hovering ? scene.power : undefined} tilt={scene.tilt}
            thinking={thinking} lightbulb={ready} burst={!falling && activeBurst > 0} smoke={falling} reduced={reduced} />
        </motion.div>
      </motion.button>}
    </div>
    {debug && <aside data-mascot-debug aria-label="Mascot debug" className="[&_button]:rounded [&_button]:border [&_button]:border-slate-600 [&_button]:px-2 [&_button]:py-1 [&_button:hover]:bg-slate-700" style={{ position: 'fixed', zIndex: 60, left: 8, bottom: 8, maxWidth: 'min(340px, calc(100vw - 16px))', maxHeight: '50vh', overflow: 'auto', background: '#111318', color: '#e0f2fe', padding: 12, border: '1px solid #2e3444', borderRadius: 12, font: '12px monospace' }}>
      <details onToggle={event => setSampleOpen(event.currentTarget.open)}>
        <summary className="cursor-pointer">Canvas sample</summary>
        {sampleOpen && <div className="mascot-stage overflow-hidden rounded-md bg-slate-950 outline outline-slate-600 [html[data-theme=light]_&]:bg-slate-100 [html[data-theme=light]_&]:outline-slate-300">
          <MascotCanvas clip="idle" reduced={reduced} running={pageVisible} />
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
    </aside>}
  </>, document.body);
}
