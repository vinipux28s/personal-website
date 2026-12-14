import { useEffect, useRef } from 'react';
import type { MotionValue } from 'motion/react';
import { clips, peekFrame } from './mascotClips';
import type { ClipName, Peek } from './mascotClips';
import type { MascotPlayback } from './mascotPlayback';
import { evaluatePose } from './mascotPose';
import { renderMechanicalBear } from './mascotRenderer';
import './mascot-art.css';

const RATIO = 2;
const BLEED = 20;
const SIDE = 96 + BLEED * 2;

export function prepareMascotArt() {
  return Promise.resolve();
}

export interface MascotCanvasProps {
  clip: ClipName;
  cue?: string | number;
  after?: ClipName;
  peek?: Peek;
  expression?: string;
  power?: number | MotionValue<number>;
  tilt?: number;
  flightTurn?: number | MotionValue<number>;
  gazeX?: number;
  thinking?: boolean;
  lightbulb?: boolean;
  burst?: boolean;
  smoke?: boolean;
  reduced?: boolean;
  running?: boolean;
  playback?: MascotPlayback;
  variant?: 'mechanical';
  /** Optional ref callback so debug tools (e.g. WebM recorder) can access the canvas element */
  canvasRef?: (node: HTMLCanvasElement | null) => void;
}

function frameAt(clip: ClipName, time: number, after?: ClipName): { name: ClipName; offset: number; wait: number } {
  const range = clips[clip];
  let local = time;
  for (const [offset, hold] of range.holds.entries()) {
    if (local < hold) return { name: clip, offset, wait: hold - local };
    local -= hold;
  }
  if (after) return frameAt(after, local);
  if ('loopAt' in range) {
    const loop = range.holds.slice(range.loopAt).reduce((sum: number, value) => sum + value, 0);
    return frameAt(clip, range.holds.slice(0, range.loopAt).reduce((sum: number, value) => sum + value, 0) + local % loop);
  }
  return { name: clip, offset: range.holds.length - 1, wait: Infinity };
}

export function MascotCanvas(props: MascotCanvasProps) {
  const {
    clip,
    cue,
    after,
    peek,
    reduced,
    running = true,
    thinking,
    lightbulb,
    burst,
    smoke,
    power: propPower,
    flightTurn: propFlightTurn,
    playback,
    variant = 'mechanical',
    canvasRef,
  } = props;
  const canvas = useRef<HTMLCanvasElement>(null);
  const start = useRef(0);
  const readySince = useRef(0);
  const propsRef = useRef(props);
  useEffect(() => { propsRef.current = props; }, [props]);

  useEffect(() => {
    start.current = playback?.now() ?? performance.now();
  }, [clip, cue, peek, running, reduced, playback]);

  useEffect(() => {
    if (lightbulb) readySince.current = playback?.now() ?? performance.now();
  }, [lightbulb, playback]);

  useEffect(() => {
    const node = canvas.current;
    const ctx = node?.getContext('2d');
    if (!node || !ctx || !running) return;
    let request = 0;
    let cancelTimer: (() => void) | undefined;

    const draw = (wallTime: number) => {
      const timestamp = playback?.now() ?? wallTime;
      const current = propsRef.current;
      const elapsed = reduced ? 0 : Math.max(0, timestamp - start.current);
      const phase = peek
        ? { name: clip, offset: peekFrame(elapsed, peek.hold), wait: 16 }
        : frameAt(clip, elapsed, after);
      const index = clips[phase.name].first + phase.offset;
      const poweredPose = phase.name === 'flight' || phase.name === 'hover'
        || (phase.offset >= 2 && (phase.name === 'takeoff' || phase.name === 'depart' || phase.name === 'hop'));
      const power = reduced || !poweredPose || !current.power
        ? 0
        : typeof current.power === 'number'
          ? current.power
          : current.power.get();
      const readyTime = Math.max(0, timestamp - readySince.current);
      const flightTurn = !current.flightTurn
        ? 0
        : typeof current.flightTurn === 'number'
          ? current.flightTurn
          : current.flightTurn.get();

      const pose = evaluatePose({
        clip,
        elapsed,
        after,
        peek,
        expression: current.expression,
        power,
        tilt: current.tilt ?? 0,
        flightTurn,
        gazeX: current.gazeX ?? 0,
        thinking: !!current.thinking,
        lightbulb: !!current.lightbulb,
        reduced: !!reduced,
      });

      ctx.setTransform(RATIO, 0, 0, RATIO, BLEED * RATIO, BLEED * RATIO);
      ctx.clearRect(-BLEED, -BLEED, SIDE, SIDE);

      const plumePoints = renderMechanicalBear(ctx, pose, {
        power,
        tilt: current.tilt ?? 0,
        thinking: !!current.thinking,
        lightbulb: !!current.lightbulb,
        burst: !!current.burst,
        smoke: !!current.smoke,
        reduced: !!reduced,
        elapsed,
        readyTime,
        timestamp,
      });

      ctx.globalAlpha = 1;
      node.dataset.frame = String(index);
      if (plumePoints.length === 4) {
        node.dataset.plumes = plumePoints.map(([px, py]) => `${Math.round(px)},${Math.round(py)}`).join(';');
      } else {
        delete node.dataset.plumes;
      }

      const speed = playback?.speed ?? 1;
      if (reduced || !speed) return;
      request = requestAnimationFrame(draw);
    };

    const cancelDraw = () => {
      cancelAnimationFrame(request);
      cancelTimer?.();
    };

    draw(performance.now());
    const unsubscribe = playback?.subscribe(seek => {
      cancelDraw();
      if (seek) request = requestAnimationFrame(draw);
      else if (playback.speed) draw(performance.now());
    });
    return () => {
      cancelDraw();
      unsubscribe?.();
    };
  }, [after, clip, cue, peek, reduced, running, thinking, lightbulb, burst, smoke, propPower, propFlightTurn, playback]);

  return (
    <canvas
      ref={node => {
        canvas.current = node;
        canvasRef?.(node);
      }}
      width={SIDE * RATIO}
      height={SIDE * RATIO}
      className="mascot-canvas"
      aria-hidden="true"
      data-mascot-canvas
      data-mascot-variant={variant}
      data-clip={clip}
      data-expression={props.expression}
      data-peek={peek?.edge}
      data-thrusters={props.power ? 'true' : undefined}
      data-thinking={props.thinking ? 'true' : undefined}
      data-ready={props.lightbulb ? 'true' : undefined}
      data-burst={props.burst && !reduced ? 'true' : undefined}
    />
  );
}
