import { useEffect, useState } from 'react';
import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import type { CuteReaction, MascotExpression, MascotPose, ThrusterIntensity } from './types';

export interface RoboBearSvgProps {
  size?: number;
  pose: MascotPose;
  expression: MascotExpression;
  thrusters: ThrusterIntensity;
  isFlying?: boolean;
  isHovering?: boolean;
  burst?: number;
  thinking?: boolean;
  lightbulb?: boolean;
  smoke?: boolean;
  reaction?: CuteReaction | null;
  reactionKey?: number;
  reduced?: boolean;
}
// Motion supplies SVG's default fill-box center unless its origin axes are set.
// Use view-box coordinates so the rendered pivot matches the anatomical joint.
const joint = (x: number, y: number) => ({ transformOrigin: `${x}px ${y}px`, originX: `${x}px`, originY: `${y}px`, transformBox: 'view-box' as const });
const spring = { type: 'spring' as const, duration: 0.45, bounce: 0.2 };
const armor = { fill: '#1e222d', stroke: '#2e3444', strokeWidth: 1.2 };

function Plume({ name, x, y, power, tilt, reduced }: { name: string; x: number; y: number; power: ThrusterIntensity['power']; tilt: number; reduced: boolean }) {
  const fallback = useMotionValue(typeof power === 'number' ? power : 0);
  useEffect(() => { if (typeof power === 'number') fallback.set(power); }, [power, fallback]);
  const length = useTransform(typeof power === 'number' ? fallback : power, value => 0.24 + value * 0.9);
  const opacity = useTransform(typeof power === 'number' ? fallback : power, value => Math.min(1, value * 1.5));
  return <motion.g data-part={name} style={{ ...joint(x, y), scaleY: length, opacity }}
    initial={false} animate={{ rotate: tilt }} transition={{ duration: 0.18 }}>
    <motion.g style={joint(x, y)} animate={reduced ? {} : { scaleY: [0.96, 1.04, 0.96], opacity: [0.8, 1, 0.8] }} transition={{ duration: 0.18, repeat: reduced ? 0 : Infinity }}>
    <path d={`M ${x - 5} ${y} Q ${x - 7} ${y + 11} ${x} ${y + 24} Q ${x + 7} ${y + 11} ${x + 5} ${y} Z`} fill="#38bdf8" opacity=".55" />
    <path d={`M ${x - 2.5} ${y} Q ${x - 3} ${y + 8} ${x} ${y + 17} Q ${x + 3} ${y + 8} ${x + 2.5} ${y} Z`} fill="#e0f2fe" />
    </motion.g>
    <motion.g style={joint(x, y)} animate={reduced ? {} : { y: [0, 8], opacity: [0.8, 0] }} transition={{ duration: 0.32, repeat: reduced ? 0 : Infinity }}>
      <circle cx={x - 5} cy={y + 20} r=".8" fill="#e0f2fe" /><circle cx={x + 4} cy={y + 25} r=".6" fill="#38bdf8" />
    </motion.g>
  </motion.g>;
}

export function RoboBearSvg({ size = 96, pose, expression, thrusters, isFlying = false, isHovering = false, burst = 0, thinking = false, lightbulb = false, smoke = false, reaction, reactionKey = 0, reduced = false }: RoboBearSvgProps) {
  const [blink, setBlink] = useState(false);
  useEffect(() => {
    if (reduced || expression !== 'idle') return;
    let timer: ReturnType<typeof setTimeout>;
    let closed = false;
    const next = () => { timer = setTimeout(() => { closed = !closed; setBlink(closed); next(); }, closed ? 150 : 3500 + Math.random() * 1500); };
    setBlink(false); next();
    return () => clearTimeout(timer);
  }, [expression, reduced]);
  const flying = (isFlying || isHovering) && !reduced;
  const faceTouch = pose.arms === 'faceTouch' || reaction === 'paw_face_touch';
  const armL = faceTouch ? -142 : pose.arms === 'thinking' ? -125 : pose.arms === 'flight' ? 24 : pose.arms === 'seatedGrip' ? -12 : 4;
  const armR = faceTouch ? 142 : pose.arms === 'flight' ? -24 : pose.arms === 'seatedGrip' ? 12 : -4;
  const dangling = pose.legs === 'dangling' && !reduced;
  const happy = expression === 'happy' || !!reaction;
  const shake = reaction === 'head_shake' && !reduced;
  const power = flying ? thrusters.power : 0;
  const lookingAround = dangling && !thinking && !faceTouch && !shake && pose.headTilt === undefined;
  const headRotation = useMotionValue(0);
  useEffect(() => {
    const target = pose.headTilt ?? (thinking ? -9 : 0);
    const animation = animate(headRotation, reduced ? target : shake ? [headRotation.get(), -14, 14, -10, 10, 0] : lookingAround ? [headRotation.get(), -6, 6, 0] : target,
      reduced ? { duration: 0 } : shake ? { duration: 1.2 } : lookingAround ? { duration: 3.6, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' } : spring);
    return () => animation.stop();
  }, [headRotation, reduced, shake, lookingAround, pose.headTilt, thinking, reactionKey]);

  return <svg width={size} height={size} viewBox="0 0 96 96" fill="none" aria-hidden="true" focusable="false" style={{ overflow: 'visible' }}>
    <motion.g data-part="fxBackGroup" style={joint(48, 65)}>
      <motion.g data-part={flying ? 'fourPawThrusters' : undefined} style={joint(48, 70)}>
        {[
          { name: 'thrusterArmL', x: 23, y: 66, pivotX: 29, pivotY: 48, angle: armL },
          { name: 'thrusterArmR', x: 73, y: 66, pivotX: 67, pivotY: 48, angle: armR },
          { name: 'thrusterLegL', x: 37, y: 86, pivotX: 37, pivotY: 65, angle: pose.legs === 'flight' ? -8 : 0 },
          { name: 'thrusterLegR', x: 59, y: 86, pivotX: 59, pivotY: 65, angle: pose.legs === 'flight' ? 8 : 0 },
        ].map(({ name, x, y, pivotX, pivotY, angle }) => <motion.g key={name} style={joint(pivotX, pivotY)} animate={{ rotate: angle }} transition={reduced ? { duration: 0 } : spring}>
          {flying && <Plume name={name} x={x} y={y} power={power} tilt={thrusters.tilt} reduced={reduced} />}
        </motion.g>)}
      </motion.g>
      {smoke && !reduced && <motion.g key={burst} data-part="cutoffPuff" style={joint(48, 80)} initial={{ opacity: 0.6, scale: 0.6 }} animate={{ opacity: 0, scale: 1.6, y: 12 }} transition={{ duration: 0.4 }}>
        {[17, 37, 59, 79].map((x, i) => <circle key={x} cx={x} cy={i === 0 || i === 3 ? 70 : 88} r="4" fill="#9ca3af" />)}
      </motion.g>}
    </motion.g>
    <motion.g data-part="torsoGroup" style={joint(48, 58)} animate={reduced ? { scaleY: 1 } : { scaleY: [1, 1.025, 1] }} transition={reduced ? { duration: 0 } : { duration: 3.6, repeat: Infinity }}>
      <rect x="28" y="43" width="8" height="20" rx="3" fill="#111318" stroke="#2e3444" />
      <rect x="60" y="43" width="8" height="20" rx="3" fill="#111318" stroke="#2e3444" />
      <path d="M 28 49 H 31 M 28 53 H 31 M 65 49 H 68 M 65 53 H 68" stroke="#38bdf8" strokeWidth="1" opacity=".5" />
      <rect x="30" y="44" width="36" height="26" rx="13" {...armor} />
      <path d="M 35 51 Q 48 56 61 51" stroke="#2e3444" strokeWidth="1.2" />
      <circle cx="48" cy="58" r="6" fill="#07090d" stroke="#2e3444" />
      <motion.circle cx="48" cy="58" r="3" fill="#38bdf8" style={joint(48, 58)} animate={reduced ? { opacity: 1, scale: 1 } : { opacity: [0.6, 1, 0.6], scale: [0.9, 1.1, 0.9] }} transition={reduced ? { duration: 0 } : { duration: 2.4, repeat: Infinity }} />
      <circle cx="48" cy="58" r="1.2" fill="#e0f2fe" />
    </motion.g>
    {[true, false].map(left => {
      const x = left ? 37 : 59;
      const flightAngle = pose.legs === 'flight' ? (left ? -8 : 8) : 0;
      return <motion.g key={String(left)} data-part={left ? 'legLeft' : 'legRight'} style={joint(x, 65)}
        animate={{ rotate: dangling ? (left ? [null, 8, -8] : [null, -8, 8]) : flightAngle }} transition={reduced ? { duration: 0 } : dangling ? { duration: 2.6, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' } : spring}>
        <circle cx={x} cy="67" r="5" fill="#111318" stroke="#2e3444" />
        <rect x={x - 6} y="67" width="12" height="18" rx="6" {...armor} />
        <rect x={x - 7} y="78" width="14" height="10" rx="4" fill="#111318" stroke="#2e3444" strokeWidth="1.2" />
        <ellipse cx={x} cy="86" rx="3.5" ry="1.3" fill="#38bdf8" opacity={flying ? 1 : 0.45} />
        <path d={`M ${x - 3} 80 H ${x + 3}`} stroke="#2e3444" />
      </motion.g>;
    })}
    {[true, false].map(left => <motion.g key={String(left)} data-part={left ? 'armLeft' : 'armRight'} style={joint(left ? 29 : 67, 48)} animate={{ rotate: left ? armL : armR }} transition={reduced ? { duration: 0 } : spring}>
      <circle cx={left ? 29 : 67} cy="48" r="6" fill="#111318" stroke="#2e3444" strokeWidth="1.2" />
      <rect x={left ? 19 : 67} y="47" width="10" height="18" rx="5" {...armor} />
      <circle cx={left ? 23 : 73} cy="65" r="6" fill="#111318" stroke="#2e3444" strokeWidth="1.2" />
      <circle cx={left ? 23 : 73} cy="66" r="2.8" stroke="#38bdf8" strokeWidth="1.2" fill="#07090d" />
      <circle cx={left ? 23 : 73} cy="66" r="1" fill="#e0f2fe" />
    </motion.g>)}
    <motion.g data-part="headGroup" style={{ ...joint(48, 45), rotate: headRotation }}
      animate={{ y: faceTouch && !reduced ? [null, -2, 0] : 0 }}
      transition={{ duration: reduced ? 0 : 0.45, ease: 'easeInOut' }}>
      {[true, false].map(left => <motion.g key={String(left)} data-part={left ? 'earLeft' : 'earRight'} style={joint(left ? 27 : 69, 21)} animate={{ rotate: thinking ? (left ? -8 : 8) : 0 }} transition={reduced ? { duration: 0 } : spring}>
        <circle cx={left ? 25 : 71} cy="17" r="10" {...armor} />
        <circle cx={left ? 25 : 71} cy="17" r="5.5" fill="#07090d" />
        <path d={left ? 'M 21 18 Q 19 12 26 12' : 'M 70 12 Q 77 12 75 18'} stroke="#38bdf8" strokeWidth="1.5" strokeLinecap="round" />
      </motion.g>)}
      <motion.g data-part="headShell" style={joint(48, 35)}>
        <rect x="19" y="17" width="58" height="34" rx="16" {...armor} />
        <path d="M 29 20 Q 48 16 67 20" stroke="#41495b" strokeWidth="1" />
        <rect x="24" y="23" width="48" height="22" rx="10" fill="#07090d" stroke="#2e3444" />
        <path d="M 30 26 Q 48 23 65 26" stroke="#e0f2fe" strokeOpacity=".08" strokeLinecap="round" />
      </motion.g>
      <motion.g data-part="visor" data-expression={happy ? 'happy' : expression} style={joint(48, 34)} animate={{ scaleY: !reduced && blink && expression === 'idle' && !happy ? 0.08 : 1 }} transition={{ duration: reduced ? 0 : 0.065 }}>
        {happy ? <>
          <path d="M 32 36 Q 37 26 42 36 M 54 36 Q 59 26 64 36" stroke="#38bdf8" strokeWidth="2.7" strokeLinecap="round" />
          <ellipse cx="29" cy="39" rx="3.5" ry="1.7" fill="#38bdf8" opacity=".25" /><ellipse cx="67" cy="39" rx="3.5" ry="1.7" fill="#38bdf8" opacity=".25" />
        </> : expression === 'surprised' ? <>
          <circle cx="37" cy="34" r="4.8" stroke="#38bdf8" strokeWidth="2" /><circle cx="59" cy="34" r="4.8" stroke="#38bdf8" strokeWidth="2" />
        </> : expression === 'flight' ? <>
          <path d="M 32 31 L 42 34 M 54 34 L 64 31" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
        </> : expression === 'thinking' ? <>
          <circle cx="36" cy="34" r="3" fill="#38bdf8" /><rect x="54" y="31" width="10" height="3" rx="1.5" fill="#38bdf8" />
        </> : <>
          <rect x="32" y="30" width="9" height="7" rx="3.5" fill="#38bdf8" /><rect x="55" y="30" width="9" height="7" rx="3.5" fill="#38bdf8" />
          <rect x="34" y="30" width="3" height="2" rx="1" fill="#e0f2fe" /><rect x="57" y="30" width="3" height="2" rx="1" fill="#e0f2fe" />
        </>}
      </motion.g>
      <ellipse cx="48" cy="44" rx="10" ry="5.5" fill="#111318" stroke="#2e3444" />
      <path d="M 44 42 Q 48 40 52 42 Q 50 46 48 46 Q 46 46 44 42 Z" fill="#2e3444" />
      <path d="M 48 46 V 48" stroke="#38bdf8" strokeOpacity=".6" strokeLinecap="round" />
    </motion.g>
    <motion.g data-part="fxFrontGroup" style={joint(48, 12)}>
      {burst > 0 && !reduced && <motion.g key={burst} data-part="exclamationBurst" style={joint(48, 20)} initial={{ scale: 0, opacity: 0 }} animate={{ scale: [0, 1.15, 1], opacity: [0, 1, 0] }} transition={{ duration: 0.45 }}>
        {[{ x: 8, y: 9, r: -25 }, { x: 82, y: 6, r: 25 }, { x: 70, y: -5, r: 12 }].map(({ x, y, r }) => <motion.g key={x} style={joint(x, y)} animate={{ rotate: r }}>
          <rect x={x} y={y} width="3" height="8" rx="1.5" fill="#e0f2fe" /><circle cx={x + 1.5} cy={y + 12} r="1.5" fill="#38bdf8" />
        </motion.g>)}
      </motion.g>}
      {thinking && <motion.g data-part="thinkingOrbit" style={joint(83, 26)} animate={reduced ? { rotate: 0 } : { rotate: 360 }} transition={reduced ? { duration: 0 } : { duration: 3, repeat: Infinity, ease: 'linear' }}>
        {[{ x: 83, y: 17 }, { x: 91, y: 30 }, { x: 75, y: 30 }].map(({ x, y }, i) => <motion.circle key={x} cx={x} cy={y} r="2" fill="#38bdf8" style={joint(x, y)} animate={reduced ? { opacity: 1 } : { opacity: [0.35, 1, 0.35] }} transition={reduced ? { duration: 0 } : { duration: 1.2, delay: i * 0.2, repeat: Infinity }} />)}
      </motion.g>}
      {lightbulb && <motion.g data-part="lightbulbPop" style={joint(48, -1)} initial={reduced ? false : { y: 8, scale: 0, opacity: 0 }} animate={{ y: reduced ? -14 : [8, -14, -14], scale: reduced ? 1 : [0, 1.1, 1], opacity: 1 }} transition={reduced ? { duration: 0 } : { duration: 0.45 }}>
        <circle cx="48" cy="0" r="13" fill="#38bdf8" opacity=".07" />
        <path d="M 43 4 C 35 -5 42 -12 48 -12 C 54 -12 61 -5 53 4 L 52 8 H 44 Z" fill="#fbbf24" fillOpacity=".22" stroke="#38bdf8" strokeWidth="1.3" />
        <path d="M 45 -3 L 48 0 L 51 -3 M 48 0 V 7" stroke="#fbbf24" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="44" y="8" width="8" height="3" rx="1.5" fill="#38bdf8" />
        <path d="M 48 -16 V -19 M 35 -11 L 32 -14 M 61 -11 L 64 -14 M 32 0 H 29 M 64 0 H 67" stroke="#fbbf24" strokeWidth="1.5" strokeLinecap="round" />
      </motion.g>}
    </motion.g>
  </svg>;
}
