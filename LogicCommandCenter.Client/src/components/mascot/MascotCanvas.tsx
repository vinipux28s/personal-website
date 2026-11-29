import { useEffect, useRef, useState } from 'react';
import type { MotionValue } from 'motion/react';
import atlasUrl from './art/vini-frames.webp';
import stillUrl from './art/vini-guide.webp';
import { clips, peekFrame } from './mascotClips';
import type { ClipName, Peek } from './mascotClips';
import './mascot-art.css';

const CELL = 144;
const RATIO = 1.5;
const BLEED = 20;
const SIDE = 96 + BLEED * 2;
const REST_NOZZLES = [[24, 70], [73, 70], [34, 88], [60, 88]] as const;
const LAUNCH_NOZZLES = [[24, 68], [73, 67], [34, 85], [60, 85]] as const;
const LIFT_NOZZLES = [[24, 66], [75, 66], [35, 84], [61, 84]] as const;

let atlas: Promise<HTMLImageElement> | undefined;
export function prepareMascotArt() {
  if (!atlas) {
    const image = new Image();
    image.src = atlasUrl;
    atlas = image.decode().then(() => image, error => {
      atlas = undefined;
      throw error;
    });
  }
  return atlas;
}

function flame(ctx: CanvasRenderingContext2D, x: number, y: number, power: number, tilt: number, flicker: number) {
  const length = (7 + 19 * power) * flicker;
  ctx.save();
  ctx.translate(x, y - 1);
  ctx.rotate(tilt * Math.PI / 180);
  ctx.globalAlpha = Math.min(1, power * 2.5);
  ctx.fillStyle = '#4bcfff';
  ctx.beginPath();
  ctx.moveTo(-3.5, 0);
  ctx.bezierCurveTo(-5.5, length * 0.34, -1.6, length * 0.8, 0, length);
  ctx.bezierCurveTo(1.9, length * 0.73, 5.1, length * 0.27, 3.5, 0);
  ctx.fill();
  ctx.fillStyle = '#e5fcff';
  ctx.beginPath();
  ctx.ellipse(0, length * 0.14, 1.55, length * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

interface Props {
  clip: ClipName;
  cue?: string | number;
  after?: ClipName;
  peek?: Peek;
  expression?: string;
  power?: number | MotionValue<number>;
  tilt?: number;
  thinking?: boolean;
  lightbulb?: boolean;
  burst?: boolean;
  smoke?: boolean;
  reduced?: boolean;
  running?: boolean;
}
function drawFeedback(ctx: CanvasRenderingContext2D, props: Props, time: number) {
  const { thinking, lightbulb, burst, reduced } = props;
  if (thinking) {
    ctx.fillStyle = '#75daff';
    for (let i = 0; i < 3; i++) {
      const phase = reduced ? 1 : 0.64 + 0.36 * Math.sin(time / 155 - i);
      ctx.globalAlpha = 0.4 + 0.6 * phase;
      ctx.beginPath();
      ctx.arc(81 + i * 5, 19 - phase * 3 - i * 2, 1.65, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  if (lightbulb) {
    ctx.save();
    const rise = reduced ? 1 : Math.min(1, time / 180);
    const settle = 1 - (1 - rise) ** 3;
    ctx.globalAlpha = settle;
    ctx.translate(52, -7 + (1 - settle) * 5);
    ctx.scale(0.85 + 0.15 * settle, 0.85 + 0.15 * settle);
    ctx.strokeStyle = '#b17229';
    ctx.lineWidth = 1.4;
    ctx.fillStyle = '#ffdd78';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f5b654';
    ctx.fillRect(-2.7, 5, 5.4, 3.5);
    ctx.strokeStyle = '#ffd676';
    ctx.beginPath();
    for (const [x, y] of [[-11, 0], [-8, -8], [0, -11], [8, -8], [11, 0]]) {
      ctx.moveTo(x * .8, y * .8);
      ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }
  if (burst && !reduced) {
    ctx.fillStyle = '#ffd267';
    const x = 86, y = 10, r = 5 + Math.sin(time / 80) * 1.8;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x + 1, y - 1, x + r, y);
    ctx.quadraticCurveTo(x + 1, y + 1, x, y + r);
    ctx.quadraticCurveTo(x - 1, y + 1, x - r, y);
    ctx.quadraticCurveTo(x - 1, y - 1, x, y - r);
    ctx.fill();
  }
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

export function MascotCanvas(props: Props) {
  const { clip, cue, after, peek, reduced, running = true, thinking, lightbulb, burst, smoke, power: propPower } = props;
  const canvas = useRef<HTMLCanvasElement>(null);
  const start = useRef(0);
  const readySince = useRef(0);
  const propsRef = useRef(props);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  useEffect(() => { propsRef.current = props; }, [props]);

  useEffect(() => {
    let mounted = true;
    void prepareMascotArt().then(art => { if (mounted) setImage(art); }, () => {});
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    start.current = performance.now();
  }, [clip, cue, peek, running, reduced]);
  useEffect(() => {
    if (lightbulb) readySince.current = performance.now();
  }, [lightbulb]);

  useEffect(() => {
    const node = canvas.current;
    const ctx = node?.getContext('2d');
    if (!node || !ctx || !image || !running) return;
    let request = 0;
    let timer: number | undefined;
    let previous = '';
    const draw = (timestamp: number) => {
      const current = propsRef.current;
      const elapsed = reduced ? 0 : Math.max(0, timestamp - start.current);
      const phase = peek ? { name: clip, offset: peekFrame(elapsed, peek.hold), wait: 35 } : frameAt(clip, elapsed, after);
      const index = clips[phase.name].first + phase.offset;
      const power = reduced || !current.power ? 0 : typeof current.power === 'number' ? current.power : current.power.get();
      const readyTime = Math.max(0, timestamp - readySince.current);
      const movingEffects = !reduced && (power > 0.01 || current.thinking || current.burst
        || (current.smoke && elapsed < 380) || (current.lightbulb && readyTime < 190));
      const signature = `${index}:${current.thinking}:${current.lightbulb}:${movingEffects}`;
      if (signature !== previous || movingEffects) {
        ctx.setTransform(RATIO, 0, 0, RATIO, BLEED * RATIO, BLEED * RATIO);
        ctx.clearRect(-BLEED, -BLEED, SIDE, SIDE);
        if (current.smoke && !reduced && elapsed < 370) {
          const p = elapsed / 370;
          ctx.fillStyle = '#a5aecb';
          ctx.globalAlpha = 0.62 * (1 - p);
          for (let i = 0; i < 4; i++) {
            ctx.beginPath();
            ctx.arc(22 + i * 16 + (i - 1.5) * p * 5, 75 + i % 2 * 6 + p * 11, 2.5 + p * 4, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
        if (power > 0.01) {
          const lift = phase.name === 'hover' || phase.name === 'flight'
            ? 0.5 + Math.sin(phase.offset * 0.8) * 0.5
            : Math.min(1, (phase.offset + 1) / 4);
          const base = phase.name === 'takeoff' || phase.name === 'hop' ? REST_NOZZLES : LAUNCH_NOZZLES;
          base.forEach(([x, y], i) => flame(ctx, x + (LIFT_NOZZLES[i][0] - x) * lift, y + (LIFT_NOZZLES[i][1] - y) * lift, Math.min(1, power), current.tilt ?? 0, 0.88 + Math.sin(timestamp / 42 - i * 1.4) * 0.12));
        }
        ctx.save();
        if (peek?.edge === 'right') { ctx.translate(96, 0); ctx.scale(-1, 1); }
        ctx.drawImage(image, index % 7 * CELL, Math.floor(index / 7) * CELL, CELL, CELL, 0, 0, 96, 96);
        ctx.restore();
        drawFeedback(ctx, current, current.lightbulb ? readyTime : elapsed);
        node.dataset.frame = String(index);
        ctx.globalAlpha = 1;
        previous = signature;
      }
      if (reduced) return;
      if (movingEffects || current.power) request = requestAnimationFrame(draw);
      else if (Number.isFinite(phase.wait)) timer = window.setTimeout(() => draw(performance.now()), Math.max(8, phase.wait));
    };
    draw(performance.now());
    return () => {
      cancelAnimationFrame(request);
      window.clearTimeout(timer);
    };
  }, [after, clip, cue, image, peek, reduced, running, thinking, lightbulb, burst, smoke, propPower]);

  return (
    <canvas
      ref={canvas}
      width={SIDE * RATIO}
      height={SIDE * RATIO}
      className="mascot-canvas"
      style={!image && !peek ? { background: `center / 96px no-repeat url("${stillUrl}")` } : undefined}
      aria-hidden="true"
      data-mascot-canvas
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
