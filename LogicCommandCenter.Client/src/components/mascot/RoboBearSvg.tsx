import { useEffect, useId, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type {
  MascotArmPose,
  MascotExpression,
  MascotFxState,
  MascotLegPose,
  MascotPose,
} from './types';

export interface RoboBearSvgProps {
  size?: number;
  pose: MascotPose;
  fx: MascotFxState;
  reducedMotion?: boolean;
  isDanglingSwing?: boolean;
  isBreathing?: boolean;
  isHeadShaking?: boolean;
  headShakeSeq?: number;
  className?: string;
}

/** Fraction of viewBox height where the bottom of Vini jr.'s seated torso sits (74 / 96). */
export const ROBO_BEAR_SEAT_RATIO = 74 / 96;

const ARM_TRANSITION = { type: 'spring' as const, stiffness: 360, damping: 24, mass: 0.7 };
const LEG_TRANSITION = { type: 'spring' as const, stiffness: 320, damping: 22, mass: 0.7 };
const HEAD_TRANSITION = { type: 'spring' as const, stiffness: 340, damping: 22, mass: 0.75 };

function getArmAngles(armPose: MascotArmPose): { left: number; right: number; liftY: number } {
  switch (armPose) {
    case 'flight':
      return { left: 34, right: -34, liftY: -1 };
    case 'seatedGrip':
      return { left: -14, right: 14, liftY: 1 };
    case 'thinking':
      return { left: 10, right: 122, liftY: 0 };
    case 'faceTouch':
      return { left: -130, right: 130, liftY: -1 };
    case 'idle':
    default:
      return { left: 8, right: -8, liftY: 0 };
  }
}

function getLegAngles(legPose: MascotLegPose): { left: number; right: number; tuckY: number } {
  if (legPose === 'flight') {
    return { left: 12, right: -12, tuckY: -2 };
  }
  return { left: 0, right: 0, tuckY: 0 };
}

function ThrusterCone({
  x,
  y,
  intensity,
  counterTilt,
  scale = 1,
  reducedMotion,
  gradientId,
  testId,
}: {
  x: number;
  y: number;
  intensity: number;
  counterTilt: number;
  scale?: number;
  reducedMotion: boolean;
  gradientId: string;
  testId: string;
}) {
  const clamped = Math.max(0.15, Math.min(1.25, intensity));
  const flameLength = (11 + clamped * 11) * scale;
  const flameWidth = (4.2 + clamped * 1.4) * scale;

  return (
    <motion.g
      data-mascot-thruster={testId}
      style={{ transformOrigin: `${x}px ${y}px`, transformBox: 'view-box' }}
      initial={{ opacity: 0, scaleY: 0.3 }}
      animate={{
        opacity: Math.min(1, 0.55 + clamped * 0.45),
        rotate: counterTilt,
        scaleY: reducedMotion ? 1 : [0.88, 1.12, 0.94],
        scaleX: reducedMotion ? 1 : [1.04, 0.92, 1.02],
      }}
      exit={{ opacity: 0, scaleY: 0.15, transition: { duration: 0.14 } }}
      transition={
        reducedMotion
          ? { duration: 0 }
          : {
              opacity: { duration: 0.16 },
              rotate: { type: 'spring', stiffness: 260, damping: 20 },
              scaleY: { duration: 0.24, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' },
              scaleX: { duration: 0.2, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' },
            }
      }
    >
      {/* Outer cyan plasma cone */}
      <path
        d={`M ${x - flameWidth} ${y} Q ${x} ${y + flameLength * 1.18} ${x + flameWidth} ${y} Z`}
        fill={`url(#${gradientId})`}
      />
      {/* Bright inner plasma core */}
      <path
        d={`M ${x - flameWidth * 0.48} ${y} Q ${x} ${y + flameLength * 0.78} ${x + flameWidth * 0.48} ${y} Z`}
        fill="#e0f2fe"
      />
      {/* Micro-sparks */}
      {!reducedMotion && (
        <>
          <motion.circle
            cx={x - flameWidth * 0.35}
            cy={y + flameLength * 0.9}
            r={1.1 * scale}
            fill="#38bdf8"
            animate={{ cy: [y + flameLength * 0.85, y + flameLength * 1.35], opacity: [0.95, 0] }}
            transition={{ duration: 0.38, repeat: Infinity, ease: 'easeOut' }}
          />
          <motion.circle
            cx={x + flameWidth * 0.35}
            cy={y + flameLength * 0.75}
            r={0.9 * scale}
            fill="#e0f2fe"
            animate={{ cy: [y + flameLength * 0.7, y + flameLength * 1.25], opacity: [0.9, 0] }}
            transition={{ duration: 0.32, delay: 0.14, repeat: Infinity, ease: 'easeOut' }}
          />
        </>
      )}
    </motion.g>
  );
}

function VisorEyes({
  expression,
  isBlinking,
  blush,
  reducedMotion,
}: {
  expression: MascotExpression;
  isBlinking: boolean;
  blush: boolean;
  reducedMotion: boolean;
}) {
  const showBlush = blush || expression === 'happy';

  return (
    <g data-mascot-expression={expression}>
      {showBlush && (
        <>
          <ellipse cx="35.5" cy="40.5" rx="3.3" ry="1.6" fill="#38bdf8" opacity="0.28" />
          <ellipse cx="60.5" cy="40.5" rx="3.3" ry="1.6" fill="#38bdf8" opacity="0.28" />
        </>
      )}

      {expression === 'idle' && (
        <g
          style={{
            transformOrigin: '48px 34.5px',
            transformBox: 'view-box',
            transform: isBlinking ? 'scaleY(0.14)' : 'scaleY(1)',
            transition: reducedMotion ? 'none' : 'transform 90ms ease-in-out',
          }}
        >
          {/* Friendly curved pill cyan eyes */}
          <rect x="35.5" y="30.5" width="7" height="8" rx="3.5" fill="#38bdf8" />
          <rect x="37" y="31.5" width="2.4" height="3" rx="1.2" fill="#e0f2fe" />
          <rect x="53.5" y="30.5" width="7" height="8" rx="3.5" fill="#38bdf8" />
          <rect x="55" y="31.5" width="2.4" height="3" rx="1.2" fill="#e0f2fe" />
        </g>
      )}

      {expression === 'flight' && (
        <g>
          {/* Focused inward-tilted visor eyes */}
          <g style={{ transformOrigin: '39px 34.5px', transformBox: 'view-box', transform: 'rotate(12deg)' }}>
            <rect x="35" y="31.5" width="8" height="5.5" rx="2.75" fill="#38bdf8" />
            <rect x="36.5" y="32.2" width="3" height="2" rx="1" fill="#e0f2fe" />
          </g>
          <g style={{ transformOrigin: '57px 34.5px', transformBox: 'view-box', transform: 'rotate(-12deg)' }}>
            <rect x="53" y="31.5" width="8" height="5.5" rx="2.75" fill="#38bdf8" />
            <rect x="56.5" y="32.2" width="3" height="2" rx="1" fill="#e0f2fe" />
          </g>
        </g>
      )}

      {expression === 'thinking' && (
        <g>
          {/* Asymmetric curious eyes + scanning dot */}
          <rect x="35.5" y="31" width="6.5" height="7" rx="3.25" fill="#38bdf8" />
          <circle cx="38" cy="33" r="1.2" fill="#e0f2fe" />
          <rect x="53.5" y="33" width="7" height="3.6" rx="1.8" fill="#38bdf8" />
          <motion.circle
            cx="57"
            cy="34.8"
            r="1.1"
            fill="#e0f2fe"
            animate={reducedMotion ? undefined : { cx: [55, 59, 55] }}
            transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
          />
        </g>
      )}

      {expression === 'happy' && (
        <g fill="none" strokeLinecap="round">
          <path d="M 35 36.5 Q 39 30.5 43 36.5" stroke="#38bdf8" strokeWidth="2.8" />
          <path d="M 36.2 35.6 Q 39 31.8 41.8 35.6" stroke="#e0f2fe" strokeWidth="1.1" />
          <path d="M 53 36.5 Q 57 30.5 61 36.5" stroke="#38bdf8" strokeWidth="2.8" />
          <path d="M 54.2 35.6 Q 57 31.8 59.8 35.6" stroke="#e0f2fe" strokeWidth="1.1" />
        </g>
      )}

      {expression === 'surprised' && (
        <g>
          <circle cx="39" cy="34.5" r="4.6" fill="#38bdf8" />
          <circle cx="39" cy="34.5" r="2.2" fill="#e0f2fe" />
          <circle cx="57" cy="34.5" r="4.6" fill="#38bdf8" />
          <circle cx="57" cy="34.5" r="2.2" fill="#e0f2fe" />
        </g>
      )}
    </g>
  );
}

export function RoboBearSvg({
  size = 96,
  pose,
  fx,
  reducedMotion = false,
  isDanglingSwing = false,
  isBreathing = true,
  isHeadShaking = false,
  headShakeSeq = 0,
  className = '',
}: RoboBearSvgProps) {
  const uid = useId().replace(/:/g, '');
  const flameGradientId = `rb-flame-${uid}`;
  const visorGradientId = `rb-visor-${uid}`;
  const bulbGlowId = `rb-bulb-${uid}`;
  const shadowId = `rb-drop-${uid}`;

  const [isBlinking, setIsBlinking] = useState(false);

  // Periodic natural 150ms blink every 3.5-5s when idle and motion is allowed
  useEffect(() => {
    if (reducedMotion || pose.expression !== 'idle') {
      setIsBlinking(false);
      return;
    }

    let blinkTimer: number | undefined;
    let unblinkTimer: number | undefined;

    const schedule = () => {
      const delay = 3500 + Math.random() * 1500;
      blinkTimer = window.setTimeout(() => {
        setIsBlinking(true);
        unblinkTimer = window.setTimeout(() => {
          setIsBlinking(false);
          schedule();
        }, 150);
      }, delay);
    };

    schedule();
    return () => {
      if (blinkTimer) window.clearTimeout(blinkTimer);
      if (unblinkTimer) window.clearTimeout(unblinkTimer);
    };
  }, [reducedMotion, pose.expression]);

  const armAngles = getArmAngles(pose.armPose);
  const legAngles = getLegAngles(pose.legPose);
  const isThrustersActive: boolean =
    pose.thrusterMode === 'flight' || pose.thrusterMode === 'hover';
  const counterTilt = Math.max(-18, Math.min(18, -pose.bankAngle * 0.75));
  const thrusterScale = pose.thrusterMode === 'hover' ? 0.78 : 1;

  const armL = (
    <g>
      <circle cx="28" cy="56" r="4" fill="#1e222d" stroke="#2e3444" strokeWidth="1.2" />
      <rect x="23" y="55" width="9.5" height="17" rx="4.75" fill="#111318" stroke="#2e3444" strokeWidth="1.2" />
      <rect x="24.8" y="57.5" width="5.8" height="7" rx="2.9" fill="#1e222d" />
      <circle cx="27.75" cy="70.5" r="2.6" fill="#07090d" stroke="#38bdf8" strokeWidth="1" />
      <circle cx="27.75" cy="70.5" r="1" fill="#e0f2fe" />
    </g>
  );

  const armR = (
    <g>
      <circle cx="68" cy="56" r="4" fill="#1e222d" stroke="#2e3444" strokeWidth="1.2" />
      <rect x="63.5" y="55" width="9.5" height="17" rx="4.75" fill="#111318" stroke="#2e3444" strokeWidth="1.2" />
      <rect x="65.4" y="57.5" width="5.8" height="7" rx="2.9" fill="#1e222d" />
      <circle cx="68.25" cy="70.5" r="2.6" fill="#07090d" stroke="#38bdf8" strokeWidth="1" />
      <circle cx="68.25" cy="70.5" r="1" fill="#e0f2fe" />
    </g>
  );

  const renderLeg = (cx: number) => (
    <g>
      <rect x={cx - 5.5} y="70" width="11" height="17.5" rx="5.5" fill="#111318" stroke="#2e3444" strokeWidth="1.2" />
      <rect x={cx - 3.6} y="73" width="7.2" height="6" rx="3" fill="#1e222d" />
      <ellipse cx={cx} cy="86.2" rx="4.2" ry="2.2" fill="#07090d" stroke="#38bdf8" strokeWidth="1" />
      <circle cx={cx} cy="86.2" r="1.1" fill="#e0f2fe" />
    </g>
  );

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={`overflow-visible select-none ${className}`}
      style={{ filter: `url(#${shadowId})` }}
    >
      <defs>
        <linearGradient id={flameGradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.98" />
          <stop offset="45%" stopColor="#38bdf8" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={visorGradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0e1420" />
          <stop offset="100%" stopColor="#07090d" />
        </linearGradient>
        <radialGradient id={bulbGlowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.55" />
          <stop offset="65%" stopColor="#38bdf8" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
        </radialGradient>
        <filter id={shadowId} x="-35%" y="-35%" width="170%" height="170%">
          <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#020617" floodOpacity="0.38" />
        </filter>
      </defs>

      {/* 1. fxBackGroup: 4-Paw Thruster Plumes & Cutoff Puff */}
      <g data-mascot-group="fxBackGroup">
        <AnimatePresence>
          {isThrustersActive && (
            <motion.g
              key="thrusters-active"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.14 } }}
            >
              {/* Left arm thruster rotated around left shoulder joint */}
              <motion.g
                style={{ transformOrigin: '28px 56px', transformBox: 'view-box' }}
                animate={{ rotate: armAngles.left, y: armAngles.liftY }}
                transition={reducedMotion ? { duration: 0 } : ARM_TRANSITION}
              >
                <ThrusterCone
                  testId="thrusterArmL"
                  x={27.75}
                  y={72.5}
                  intensity={pose.thrusterIntensity}
                  counterTilt={counterTilt}
                  scale={thrusterScale * 0.85}
                  reducedMotion={reducedMotion}
                  gradientId={flameGradientId}
                />
              </motion.g>

              {/* Right arm thruster rotated around right shoulder joint */}
              <motion.g
                style={{ transformOrigin: '68px 56px', transformBox: 'view-box' }}
                animate={{ rotate: armAngles.right, y: armAngles.liftY }}
                transition={reducedMotion ? { duration: 0 } : ARM_TRANSITION}
              >
                <ThrusterCone
                  testId="thrusterArmR"
                  x={68.25}
                  y={72.5}
                  intensity={pose.thrusterIntensity}
                  counterTilt={counterTilt}
                  scale={thrusterScale * 0.85}
                  reducedMotion={reducedMotion}
                  gradientId={flameGradientId}
                />
              </motion.g>

              {/* Left leg thruster rotated around left hip joint */}
              <motion.g
                style={{ transformOrigin: '38px 72px', transformBox: 'view-box' }}
                animate={{ rotate: legAngles.left, y: legAngles.tuckY }}
                transition={reducedMotion ? { duration: 0 } : LEG_TRANSITION}
              >
                <ThrusterCone
                  testId="thrusterLegL"
                  x={38}
                  y={88}
                  intensity={pose.thrusterIntensity}
                  counterTilt={counterTilt}
                  scale={thrusterScale}
                  reducedMotion={reducedMotion}
                  gradientId={flameGradientId}
                />
              </motion.g>

              {/* Right leg thruster rotated around right hip joint */}
              <motion.g
                style={{ transformOrigin: '58px 72px', transformBox: 'view-box' }}
                animate={{ rotate: legAngles.right, y: legAngles.tuckY }}
                transition={reducedMotion ? { duration: 0 } : LEG_TRANSITION}
              >
                <ThrusterCone
                  testId="thrusterLegR"
                  x={58}
                  y={88}
                  intensity={pose.thrusterIntensity}
                  counterTilt={counterTilt}
                  scale={thrusterScale}
                  reducedMotion={reducedMotion}
                  gradientId={flameGradientId}
                />
              </motion.g>
            </motion.g>
          )}
        </AnimatePresence>

        {/* Brief radial smoke/spark puff on sudden thruster cutoff */}
        <AnimatePresence>
          {fx.cutoffPuff && !reducedMotion && (
            <motion.g
              key={`puff-${fx.cutoffPuffSeq}`}
              data-mascot-fx="cutoffPuff"
              initial={{ opacity: 0.9, scale: 0.6 }}
              animate={{ opacity: 0, scale: 1.45 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.36, ease: 'easeOut' }}
              style={{ transformOrigin: '48px 76px', transformBox: 'view-box' }}
            >
              <circle cx="28" cy="73" r="4.5" fill="#94a3b8" opacity="0.45" />
              <circle cx="68" cy="73" r="4.5" fill="#94a3b8" opacity="0.45" />
              <circle cx="38" cy="88" r="5" fill="#38bdf8" opacity="0.4" />
              <circle cx="58" cy="88" r="5" fill="#38bdf8" opacity="0.4" />
              <circle cx="24" cy="78" r="1.4" fill="#e0f2fe" />
              <circle cx="72" cy="78" r="1.4" fill="#e0f2fe" />
            </motion.g>
          )}
        </AnimatePresence>
      </g>

      {/* 2. torsoGroup: Rounded geometric torso, chest reactor node, twin dorsal vents */}
      <motion.g
        data-mascot-group="torsoGroup"
        style={{ transformOrigin: '48px 62px', transformBox: 'view-box' }}
        animate={
          isBreathing && !reducedMotion
            ? { y: [0, -1, 0], scaleY: [1, 1.015, 1] }
            : { y: 0, scaleY: 1 }
        }
        transition={
          isBreathing && !reducedMotion
            ? { duration: 2.6, repeat: Infinity, ease: 'easeInOut' }
            : { duration: 0.2 }
        }
      >
        {/* Twin compact dorsal thruster vents */}
        <rect x="33" y="49" width="7" height="6" rx="2.5" fill="#1e222d" stroke="#2e3444" strokeWidth="1.2" />
        <rect x="56" y="49" width="7" height="6" rx="2.5" fill="#1e222d" stroke="#2e3444" strokeWidth="1.2" />
        <rect x="35" y="50.5" width="3" height="2" rx="1" fill="#38bdf8" opacity="0.7" />
        <rect x="58" y="50.5" width="3" height="2" rx="1" fill="#38bdf8" opacity="0.7" />

        {/* Torso shell (bottom rests cleanly at y = 74) */}
        <rect x="30" y="50" width="36" height="24" rx="11" fill="#111318" stroke="#2e3444" strokeWidth="1.2" />
        {/* Chest armor bevel */}
        <rect x="34.5" y="53.5" width="27" height="16.5" rx="7.5" fill="#1e222d" stroke="#2e3444" strokeWidth="1" />

        {/* Chest reactor node */}
        <circle cx="48" cy="61.5" r="5" fill="#07090d" stroke="#38bdf8" strokeWidth="1.1" />
        <motion.circle
          cx="48"
          cy="61.5"
          r="2.6"
          fill="#38bdf8"
          animate={reducedMotion ? undefined : { opacity: [0.72, 1, 0.72], scale: [0.95, 1.08, 0.95] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '48px 61.5px', transformBox: 'view-box' }}
        />
        <circle cx="48" cy="61.5" r="1.2" fill="#e0f2fe" />
      </motion.g>

      {/* 3. legLeft & legRight: Rendered in front of torso/border for seated dangling */}
      <motion.g
        data-mascot-group="legLeft"
        style={{ transformOrigin: '38px 72px', transformBox: 'view-box' }}
        animate={
          pose.legPose === 'dangling' && isDanglingSwing && !reducedMotion
            ? { rotate: [-6, 8, -6], y: 0 }
            : { rotate: legAngles.left, y: legAngles.tuckY }
        }
        transition={
          pose.legPose === 'dangling' && isDanglingSwing && !reducedMotion
            ? { duration: 2.1, repeat: Infinity, ease: 'easeInOut' }
            : reducedMotion
              ? { duration: 0 }
              : LEG_TRANSITION
        }
      >
        {renderLeg(38)}
      </motion.g>

      <motion.g
        data-mascot-group="legRight"
        style={{ transformOrigin: '58px 72px', transformBox: 'view-box' }}
        animate={
          pose.legPose === 'dangling' && isDanglingSwing && !reducedMotion
            ? { rotate: [8, -6, 8], y: 0 }
            : { rotate: legAngles.right, y: legAngles.tuckY }
        }
        transition={
          pose.legPose === 'dangling' && isDanglingSwing && !reducedMotion
            ? { duration: 2.1, repeat: Infinity, ease: 'easeInOut' }
            : reducedMotion
              ? { duration: 0 }
              : LEG_TRANSITION
        }
      >
        {renderLeg(58)}
      </motion.g>

      {/* 4. armLeft & armRight */}
      <motion.g
        data-mascot-group="armLeft"
        style={{ transformOrigin: '28px 56px', transformBox: 'view-box' }}
        animate={{ rotate: armAngles.left, y: armAngles.liftY }}
        transition={reducedMotion ? { duration: 0 } : ARM_TRANSITION}
      >
        {armL}
      </motion.g>

      <motion.g
        data-mascot-group="armRight"
        style={{ transformOrigin: '68px 56px', transformBox: 'view-box' }}
        animate={{ rotate: armAngles.right, y: armAngles.liftY }}
        transition={reducedMotion ? { duration: 0 } : ARM_TRANSITION}
      >
        {armR}
      </motion.g>

      {/* 5. headGroup: Ears, Shell, Snout, and Visor */}
      <motion.g
        key={isHeadShaking ? `shake-${headShakeSeq}` : 'head-steady'}
        data-mascot-group="headGroup"
        style={{ transformOrigin: '48px 50px', transformBox: 'view-box' }}
        animate={
          isHeadShaking && !reducedMotion
            ? { rotate: [0, -14, 14, -10, 10, 0] }
            : { rotate: pose.headTilt }
        }
        transition={
          isHeadShaking && !reducedMotion
            ? { duration: 0.72, ease: 'easeInOut' }
            : reducedMotion
              ? { duration: 0 }
              : HEAD_TRANSITION
        }
      >
        {/* Mechanical Bear Ears */}
        <g data-mascot-part="earLeft">
          <circle cx="30" cy="21" r="7.5" fill="#111318" stroke="#2e3444" strokeWidth="1.2" />
          <circle cx="30" cy="21" r="4.4" fill="#1e222d" />
          <path d="M 27.2 22.8 A 3.4 3.4 0 0 1 32.5 19.2" stroke="#38bdf8" strokeWidth="1.4" strokeLinecap="round" />
        </g>
        <g data-mascot-part="earRight">
          <circle cx="66" cy="21" r="7.5" fill="#111318" stroke="#2e3444" strokeWidth="1.2" />
          <circle cx="66" cy="21" r="4.4" fill="#1e222d" />
          <path d="M 63.5 19.2 A 3.4 3.4 0 0 1 68.8 22.8" stroke="#38bdf8" strokeWidth="1.4" strokeLinecap="round" />
        </g>

        {/* Neck collar */}
        <rect x="41" y="48.5" width="14" height="4.5" rx="2.2" fill="#1e222d" stroke="#2e3444" strokeWidth="1" />

        {/* Head shell */}
        <rect
          data-mascot-part="headShell"
          x="24"
          y="20"
          width="48"
          height="32.5"
          rx="15"
          fill="#111318"
          stroke="#2e3444"
          strokeWidth="1.2"
        />
        {/* Subtle brow plate */}
        <path
          d="M 32 23.5 Q 48 21.5 64 23.5"
          stroke="#2e3444"
          strokeWidth="1.1"
          strokeLinecap="round"
        />

        {/* Glossy Visor Screen */}
        <g data-mascot-part="visor">
          <rect
            x="30"
            y="25.5"
            width="36"
            height="18.5"
            rx="8.5"
            fill={`url(#${visorGradientId})`}
            stroke="#38bdf8"
            strokeOpacity="0.35"
            strokeWidth="1"
          />
          <VisorEyes
            expression={pose.expression}
            isBlinking={isBlinking}
            blush={fx.blush}
            reducedMotion={reducedMotion}
          />
        </g>

        {/* Geometric Bear Snout & Nose */}
        <ellipse cx="48" cy="45.5" rx="8.6" ry="5.2" fill="#1e222d" stroke="#2e3444" strokeWidth="1" />
        <rect x="45.2" y="42.3" width="5.6" height="3.2" rx="1.6" fill="#07090d" stroke="#38bdf8" strokeOpacity="0.55" strokeWidth="0.9" />
        <path d="M 44.5 47.6 Q 48 49.6 51.5 47.6" stroke="#38bdf8" strokeOpacity="0.55" strokeWidth="1" strokeLinecap="round" />
      </motion.g>

      {/* 6. fxFrontGroup: Exclamation Burst, Thinking Orbit, Lightbulb Pop */}
      <g data-mascot-group="fxFrontGroup">
        {/* Exclamation Burst (!) */}
        <AnimatePresence>
          {fx.exclamation && (
            <motion.g
              key={`excl-${fx.exclamationSeq}`}
              data-mascot-fx="exclamationBurst"
              initial={reducedMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0 }}
              animate={
                reducedMotion
                  ? { opacity: 1, scale: 1 }
                  : { opacity: [0, 1, 1, 0], scale: [0, 1.15, 1, 0.9] }
              }
              exit={{ opacity: 0, scale: 0.6, transition: { duration: 0.12 } }}
              transition={{ duration: reducedMotion ? 0 : 0.45, times: [0, 0.25, 0.72, 1], ease: 'easeOut' }}
              style={{ transformOrigin: '48px 16px', transformBox: 'view-box' }}
            >
              {/* Left ! */}
              <g style={{ transformOrigin: '16px 14px', transformBox: 'view-box', transform: 'rotate(-16deg)' }}>
                <rect x="14.4" y="5.5" width="3.2" height="9" rx="1.6" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="0.6" />
                <circle cx="16" cy="17.2" r="1.7" fill="#e0f2fe" />
              </g>
              {/* Right ! */}
              <g style={{ transformOrigin: '80px 14px', transformBox: 'view-box', transform: 'rotate(16deg)' }}>
                <rect x="78.4" y="5.5" width="3.2" height="9" rx="1.6" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="0.6" />
                <circle cx="80" cy="17.2" r="1.7" fill="#e0f2fe" />
              </g>
              {/* Top-right accent ! */}
              <g style={{ transformOrigin: '70px 6px', transformBox: 'view-box', transform: 'rotate(8deg)' }}>
                <rect x="68.8" y="-1" width="2.4" height="6.5" rx="1.2" fill="#fbbf24" />
                <circle cx="70" cy="7.6" r="1.2" fill="#fef3c7" />
              </g>
            </motion.g>
          )}
        </AnimatePresence>

        {/* Thinking Orbit: 3 pulsing/orbiting cyan data nodes beside head */}
        <AnimatePresence>
          {fx.thinkingOrbit && (
            <motion.g
              key="thinking-orbit"
              data-mascot-fx="thinkingOrbit"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
              transition={{ duration: reducedMotion ? 0 : 0.22 }}
              style={{ transformOrigin: '80px 16px', transformBox: 'view-box' }}
            >
              <circle cx="76" cy="17" r="7.5" stroke="#38bdf8" strokeOpacity="0.25" strokeWidth="0.9" strokeDasharray="2.5 2.5" />
              <motion.g
                style={{ transformOrigin: '76px 17px', transformBox: 'view-box' }}
                animate={reducedMotion ? undefined : { rotate: 360 }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }}
              >
                <circle cx="76" cy="9.5" r="2.2" fill="#38bdf8" />
                <circle cx="76" cy="9.5" r="1" fill="#e0f2fe" />
                <circle cx="82.5" cy="20.75" r="1.8" fill="#38bdf8" opacity="0.85" />
                <circle cx="69.5" cy="20.75" r="1.5" fill="#e0f2fe" opacity="0.75" />
              </motion.g>
            </motion.g>
          )}
        </AnimatePresence>

        {/* Holographic Lightbulb Pop */}
        <AnimatePresence>
          {fx.lightbulb && (
            <motion.g
              key={`bulb-${fx.lightbulbSeq}`}
              data-mascot-fx="lightbulbPop"
              initial={reducedMotion ? { opacity: 1, y: -14, scale: 1 } : { opacity: 0, y: 8, scale: 0 }}
              animate={
                reducedMotion
                  ? { opacity: 1, y: -14, scale: 1 }
                  : { opacity: 1, y: -14, scale: [0, 1.1, 1] }
              }
              exit={{ opacity: 0, y: -6, scale: 0.6, transition: { duration: 0.2 } }}
              transition={{ duration: reducedMotion ? 0 : 0.42, ease: 'easeOut' }}
              style={{ transformOrigin: '48px 16px', transformBox: 'view-box' }}
            >
              {/* Holographic glow aura */}
              <circle cx="48" cy="12" r="14" fill={`url(#${bulbGlowId})`} />
              {/* Radial glow lines */}
              <g stroke="#38bdf8" strokeWidth="1.2" strokeLinecap="round" opacity="0.9">
                <line x1="48" y1="-2" x2="48" y2="1.2" />
                <line x1="36.5" y1="3" x2="39" y2="5.5" />
                <line x1="59.5" y1="3" x2="57" y2="5.5" />
                <line x1="34" y1="12" x2="37.2" y2="12" />
                <line x1="62" y1="12" x2="58.8" y2="12" />
              </g>
              {/* Bulb glass */}
              <path
                d="M 42.5 13 A 6 6 0 1 1 53.5 13 C 53.5 15.6 51.4 16.8 51.2 18.8 L 44.8 18.8 C 44.6 16.8 42.5 15.6 42.5 13 Z"
                fill="#fbbf24"
                fillOpacity="0.88"
                stroke="#38bdf8"
                strokeWidth="1.3"
                strokeLinejoin="round"
              />
              {/* Warm filament core */}
              <path d="M 46 13 L 48 10.6 L 50 13" stroke="#fef3c7" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
              {/* Base socket */}
              <rect x="45.2" y="19.2" width="5.6" height="2.4" rx="1" fill="#1e222d" stroke="#38bdf8" strokeWidth="0.9" />
              <line x1="46.2" y1="22.8" x2="49.8" y2="22.8" stroke="#38bdf8" strokeWidth="1.2" strokeLinecap="round" />
            </motion.g>
          )}
        </AnimatePresence>
      </g>
    </svg>
  );
}
