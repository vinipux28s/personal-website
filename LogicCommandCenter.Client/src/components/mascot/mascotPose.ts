import type { ClipName, Peek } from './mascotClips';
import { clips, PEEK_APPROACH, PEEK_RELEASE } from './mascotClips';

export type EyeMode = 'normal' | 'happy' | 'focused' | 'thinking' | 'surprised' | 'wink' | 'sleepy';
export type MouthMode = 'smile' | 'openHappy' | 'determined' | 'thinking' | 'surprised' | 'smirk' | 'sleepy';
export type CoreMode = 'idle' | 'overdrive' | 'thinking' | 'ready' | 'offline';

export interface LimbTarget {
  /** Hand/foot tip position in local 96x96 rig coordinates */
  x: number;
  y: number;
  /** Mid-limb outward elbow/knee control bend */
  cx: number;
  cy: number;
  /** Optional hand/boot rotation in degrees */
  angle: number;
  /** Repulsor / thruster port glow intensity (0..1); 0 hides palm emitter */
  glow: number;
}

export interface BearRigPose {
  bodyX: number;
  bodyY: number;
  squashX: number;
  squashY: number;
  bodyTilt: number;
  headX: number;
  headY: number;
  headTilt: number;
  leftEarAngle: number;
  rightEarAngle: number;
  earPerk: number;
  leftArm: LimbTarget;
  rightArm: LimbTarget;
  leftArmFront: boolean;
  rightArmFront: boolean;
  leftLeg: LimbTarget;
  rightLeg: LimbTarget;
  seated: boolean;
  packLift: number;
  eyeMode: EyeMode;
  mouthMode: MouthMode;
  blink: number;
  lookX: number;
  lookY: number;
  blush: number;
  coreMode: CoreMode;
  corePhase: number;
  nozzleFlare: number;
  /** Horizontal 3/4 turn (-1 = facing left, 0 = front-facing, +1 = facing right) */
  faceYaw: number;
  /** Subtle speed-line intensity during fast directional cruise (0..1) */
  speedLines: number;
  /** True when hovering vertically so flames aim gently downward */
  hovering?: boolean;
  peek?: {
    edge: 'top' | 'left' | 'right';
    headOut: number;
    pawGrip: number;
  };
}

export interface PoseInput {
  clip: ClipName;
  elapsed: number;
  after?: ClipName;
  peek?: Peek;
  expression?: string;
  power?: number;
  tilt?: number;
  /** Horizontal 3/4 flight facing (-1 left .. 0 front .. +1 right) */
  flightTurn?: number;
  /** Optional target gaze direction (-1 left .. 0 center .. +1 right) for interactive portraits */
  gazeX?: number;
  thinking?: boolean;
  lightbulb?: boolean;
  reduced?: boolean;
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (t: number) => {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
};
const easeOutBack = (t: number, overshoot = 1.35) => {
  const c = clamp(t, 0, 1) - 1;
  return 1 + (overshoot + 1) * c * c * c + overshoot * c * c;
};
const easeOutCubic = (t: number) => 1 - (1 - clamp(t, 0, 1)) ** 3;

function clipDuration(clip: ClipName): number {
  const total = clips[clip].holds.reduce((sum, h) => sum + h, 0);
  return total > 0 ? total : 600;
}

function blinkPulse(tMs: number, periodMs: number, offsetMs = 0): number {
  const phase = ((tMs + offsetMs) % periodMs + periodMs) % periodMs;
  const duration = 170;
  if (phase > duration) return 0;
  return Math.sin((phase / duration) * Math.PI) ** 1.5;
}

function basePose(): BearRigPose {
  return {
    bodyX: 0,
    bodyY: 0,
    squashX: 1,
    squashY: 1,
    bodyTilt: 0,
    headX: 0,
    headY: 0,
    headTilt: 0,
    leftEarAngle: 0,
    rightEarAngle: 0,
    earPerk: 0,
    leftArm: { x: 25, y: 65, cx: 24, cy: 57, angle: 16, glow: 0 },
    rightArm: { x: 71, y: 65, cx: 72, cy: 57, angle: -16, glow: 0 },
    leftArmFront: false,
    rightArmFront: false,
    leftLeg: { x: 37, y: 80.5, cx: 37, cy: 75, angle: 4, glow: 0 },
    rightLeg: { x: 59, y: 80.5, cx: 59, cy: 75, angle: -4, glow: 0 },
    seated: false,
    packLift: 0.08,
    eyeMode: 'normal',
    mouthMode: 'smile',
    blink: 0,
    lookX: 0,
    lookY: 0,
    blush: 0.62,
    coreMode: 'idle',
    corePhase: 0,
    nozzleFlare: 0,
    faceYaw: 0,
    speedLines: 0,
  };
}

function lerpLimb(a: LimbTarget, b: LimbTarget, t: number): LimbTarget {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    cx: lerp(a.cx, b.cx, t),
    cy: lerp(a.cy, b.cy, t),
    angle: lerp(a.angle, b.angle, t),
    glow: lerp(a.glow, b.glow, t),
  };
}

function blendPoses(a: BearRigPose, b: BearRigPose, t: number): BearRigPose {
  const u = smoothstep(t);
  return {
    bodyX: lerp(a.bodyX, b.bodyX, u),
    bodyY: lerp(a.bodyY, b.bodyY, u),
    squashX: lerp(a.squashX, b.squashX, u),
    squashY: lerp(a.squashY, b.squashY, u),
    bodyTilt: lerp(a.bodyTilt, b.bodyTilt, u),
    headX: lerp(a.headX, b.headX, u),
    headY: lerp(a.headY, b.headY, u),
    headTilt: lerp(a.headTilt, b.headTilt, u),
    leftEarAngle: lerp(a.leftEarAngle, b.leftEarAngle, u),
    rightEarAngle: lerp(a.rightEarAngle, b.rightEarAngle, u),
    earPerk: lerp(a.earPerk, b.earPerk, u),
    leftArm: lerpLimb(a.leftArm, b.leftArm, u),
    rightArm: lerpLimb(a.rightArm, b.rightArm, u),
    leftArmFront: u < 0.5 ? a.leftArmFront : b.leftArmFront,
    rightArmFront: u < 0.5 ? a.rightArmFront : b.rightArmFront,
    leftLeg: lerpLimb(a.leftLeg, b.leftLeg, u),
    rightLeg: lerpLimb(a.rightLeg, b.rightLeg, u),
    seated: u < 0.5 ? a.seated : b.seated,
    packLift: lerp(a.packLift, b.packLift, u),
    eyeMode: u < 0.5 ? a.eyeMode : b.eyeMode,
    mouthMode: u < 0.5 ? a.mouthMode : b.mouthMode,
    blink: lerp(a.blink, b.blink, u),
    lookX: lerp(a.lookX, b.lookX, u),
    lookY: lerp(a.lookY, b.lookY, u),
    blush: lerp(a.blush, b.blush, u),
    coreMode: u < 0.5 ? a.coreMode : b.coreMode,
    corePhase: b.corePhase,
    nozzleFlare: lerp(a.nozzleFlare, b.nozzleFlare, u),
    faceYaw: lerp(a.faceYaw, b.faceYaw, u),
    speedLines: lerp(a.speedLines, b.speedLines, u),
    hovering: u < 0.5 ? a.hovering : b.hovering,
    peek: u < 0.5 ? a.peek : b.peek,
  };
}

/**
 * Dynamic 3/4 directional superhero flight pose!
 * - When flightTurn = -1 (flying left) or +1 (flying right): turns 3/4 into the
 *   flight path, leans heroically forward, sweeps trailing arm & boot back into
 *   the slipstream, tucks leading knee, and streams plasma trails backward.
 * - As flightTurn smoothly returns toward 0 during landing flare (or hover),
 *   pitches gracefully upright into balanced retro-braking stance.
 */
function evalFlightPose(t: number, tilt: number, power: number, hover = false, flightTurn = 0): BearRigPose {
  const p = basePose();
  const s = t / 1000;
  const breath = Math.sin(s * (hover ? 4.2 : 7.0));
  const lag = Math.sin(s * (hover ? 4.2 : 7.0) - 0.65);
  const bank = clamp(tilt, -16, 16) / 16;

  const yaw = hover ? 0 : clamp(flightTurn, -1, 1);
  const dir = yaw >= 0 ? 1 : -1;
  const turnAmt = Math.abs(yaw);

  p.hovering = hover;
  p.faceYaw = yaw;
  p.speedLines = hover ? 0 : clamp(turnAmt * power * 1.15, 0, 1);

  // Heroic forward pitch into the flight vector during 3/4 cruise, upright on hover/flare
  p.bodyY = hover ? Math.sin(s * 3.0) * 1.4 : breath * 0.9 - turnAmt * 2.5;
  p.bodyTilt = hover
    ? Math.sin(s * 2.0) * 3.6
    : yaw * 29 + bank * 4.0 + Math.sin(s * 5.2) * 1.4;
  p.squashX = hover ? 1 + breath * 0.018 : lerp(0.97, 0.93, turnAmt) - breath * 0.014;
  p.squashY = hover ? 1 - breath * 0.018 : lerp(1.035, 1.075, turnAmt) + breath * 0.014;

  // Counter-tilt head slightly so Vini Jr. looks eagerly ahead along the flight path!
  p.headX = hover ? Math.sin(s * 1.6) * 1.5 : yaw * 2.4;
  p.headY = -0.8 + lag * 0.55 - turnAmt * 1.4;
  p.headTilt = hover ? Math.sin(s * 1.6) * 7.5 : -yaw * 14 + lag * 1.8;

  // Wind sweeps trailing ear further back while leading ear stays alert
  p.leftEarAngle = hover ? -3 + lag * 4 : -10 - yaw * 10 + lag * 3.0;
  p.rightEarAngle = hover ? 3 - lag * 4 : 10 - yaw * 10 - lag * 3.0;
  p.earPerk = hover ? 0.35 : -0.15;

  const armWave = Math.sin(s * (hover ? 4.2 : 8.2)) * 0.9;
  const kick = Math.sin(s * (hover ? 3.8 : 8.5)) * 1.0;
  const glow = clamp(0.55 + power * 0.45, 0, 1);

  // Upright hover / braking flare stance (turnAmt = 0)
  const frontLeftArm: LimbTarget = { x: 20, y: 65 + armWave, cx: 24.5, cy: 55.5, angle: 26, glow };
  const frontRightArm: LimbTarget = { x: 76, y: 66 - armWave, cx: 71.5, cy: 56.5, angle: -26, glow };
  const frontLeftLeg: LimbTarget = { x: 34, y: 83 + kick * 0.5, cx: 36.5, cy: 74, angle: 10, glow };
  const frontRightLeg: LimbTarget = { x: 62, y: 80 - kick * 0.5, cx: 58, cy: 73, angle: -10, glow };

  // Dynamic 3/4 Superhero Flight stance (defined for dir = +1 facing RIGHT, mirrored cleanly for dir = -1!)
  const mx = (x: number) => (dir === 1 ? x : 96 - x);
  // Leading arm reaches forward-outward stabilizing; trailing arm sweeps sleekly back like a jet wing!
  const leadArm: LimbTarget = { x: mx(68), y: 54.5 - armWave, cx: mx(65), cy: 53.5, angle: dir * 24, glow };
  const trailArm: LimbTarget = { x: mx(22), y: 67.5 + armWave, cx: mx(29), cy: 58.5, angle: dir * 48, glow };
  // Leading leg tucks playfully forward (hero flight knee!); trailing leg extends smoothly back!
  const leadLeg: LimbTarget = { x: mx(56), y: 76.5 - kick * 0.6, cx: mx(59), cy: 71, angle: dir * 26, glow };
  const trailLeg: LimbTarget = { x: mx(31), y: 84.5 + kick * 0.6, cx: mx(36), cy: 76.5, angle: dir * 44, glow };

  const cruiseLeftArm = dir === 1 ? trailArm : leadArm;
  const cruiseRightArm = dir === 1 ? leadArm : trailArm;
  const cruiseLeftLeg = dir === 1 ? trailLeg : leadLeg;
  const cruiseRightLeg = dir === 1 ? leadLeg : trailLeg;

  p.leftArm = lerpLimb(frontLeftArm, cruiseLeftArm, turnAmt);
  p.rightArm = lerpLimb(frontRightArm, cruiseRightArm, turnAmt);
  p.leftLeg = lerpLimb(frontLeftLeg, cruiseLeftLeg, turnAmt);
  p.rightLeg = lerpLimb(frontRightLeg, cruiseRightLeg, turnAmt);

  // Near/trailing arm cleanly overlaps torso with subtle Xo-style crease during 3/4 flight
  p.leftArmFront = turnAmt > 0.35 && dir === 1;
  p.rightArmFront = turnAmt > 0.35 && dir === -1;

  p.packLift = hover ? 0.8 : 1.0;
  p.eyeMode = hover ? 'normal' : 'focused';
  p.mouthMode = hover ? 'smile' : 'determined';
  p.blink = blinkPulse(t, hover ? 2600 : 3400, 900);
  p.lookX = hover ? Math.sin(s * 1.55) * 0.72 : clamp(yaw * 0.78, -0.82, 0.82);
  p.lookY = hover ? Math.cos(s * 1.3) * 0.25 : 0.05;
  p.blush = hover ? 0.68 : 0.52;
  p.coreMode = 'overdrive';
  p.corePhase = s * 3.4;
  p.nozzleFlare = clamp(power, 0, 1);
  return p;
}

function evalSeatedPose(t: number, reduced: boolean): BearRigPose {
  const p = basePose();
  const s = reduced ? 0 : t / 1000;
  const breath = Math.sin(s * 2.4);
  const lag = Math.sin(s * 2.4 - 0.55);
  const glanceCycle = Math.sin(s * 0.85);
  const swing = Math.sin(s * 2.8);

  p.seated = true;
  p.bodyY = breath * 0.6;
  p.squashX = 1.02 - breath * 0.018;
  p.squashY = 0.985 + breath * 0.018;
  p.bodyTilt = Math.sin(s * 1.2) * 1.8;
  p.headX = glanceCycle * 1.0;
  p.headY = lag * 0.7;
  p.headTilt = glanceCycle * 4.5 + Math.sin(s * 1.7) * 1.5;

  p.leftEarAngle = -lag * 3.2 - p.headTilt * 0.35;
  p.rightEarAngle = lag * 3.2 - p.headTilt * 0.35;
  p.earPerk = 0.15 + breath * 0.12;

  // Chubby mittens resting softly on the card/chat top border
  p.leftArm = { x: 27.5, y: 67.5 + breath * 0.35, cx: 24.5, cy: 58.5, angle: 12, glow: 0 };
  p.rightArm = { x: 68.5, y: 67.5 + breath * 0.35, cx: 71.5, cy: 58.5, angle: -12, glow: 0 };
  p.leftArmFront = true;
  p.rightArmFront = true;

  // Stubby cute rocket-boots dangling playfully over the edge (y ~ 79..85)
  p.leftLeg = { x: 37.5 + swing * 1.6, y: 80.2 - Math.abs(swing) * 1.1, cx: 38.5, cy: 73.5, angle: 7 + swing * 11, glow: 0 };
  p.rightLeg = { x: 58.5 - swing * 1.6, y: 80.2 - Math.abs(swing) * 1.1, cx: 57.5, cy: 73.5, angle: -7 - swing * 11, glow: 0 };

  p.packLift = 0.08;
  p.eyeMode = 'normal';
  p.mouthMode = 'smile';
  p.blink = reduced ? 0 : blinkPulse(t, 3200, 1250);
  p.lookX = reduced ? 0 : clamp(glanceCycle * 0.65, -0.7, 0.7);
  p.lookY = reduced ? 0 : Math.sin(s * 0.6) * 0.15;
  p.blush = 0.62;
  p.coreMode = 'idle';
  p.corePhase = s * 1.4;
  return p;
}

function evalIdlePose(t: number, reduced: boolean): BearRigPose {
  const p = basePose();
  const s = reduced ? 0 : t / 1000;
  const cycle = reduced ? 0 : (t % 3400) / 3400;
  const breath = Math.sin(s * 3.0);
  const lag = Math.sin(s * 3.0 - 0.55);

  // Playful Xo-style friendly lean & high arm wave
  const leanEnv = Math.sin(clamp((cycle - 0.32) / 0.52, 0, 1) * Math.PI);
  const wavePhase = Math.sin(clamp((cycle - 0.38) / 0.4, 0, 1) * Math.PI * 3);

  p.bodyX = leanEnv * 2.0;
  p.bodyY = breath * 0.85 - leanEnv * 1.2;
  p.squashX = 1 - breath * 0.02 + leanEnv * 0.014;
  p.squashY = 1 + breath * 0.02 - leanEnv * 0.01;
  p.bodyTilt = leanEnv * 5.0 + Math.sin(s * 1.5) * 1.2;

  p.headX = leanEnv * 1.5;
  p.headY = lag * 0.8 - leanEnv * 0.6;
  p.headTilt = leanEnv * 8.5 + Math.sin(s * 1.8) * 1.6;

  p.leftEarAngle = -lag * 3.5 - leanEnv * 5;
  p.rightEarAngle = lag * 3.5 + leanEnv * 6;
  p.earPerk = 0.2 + leanEnv * 0.35;

  // Left arm relaxed against side, right arm sweeps up in a joyful fluid wave
  p.leftArm = {
    x: 25 + leanEnv * 1.4,
    y: 66 + breath * 0.8,
    cx: 23.5,
    cy: 58,
    angle: 14 - leanEnv * 6,
    glow: 0,
  };
  p.rightArm = {
    x: lerp(71, 80 + wavePhase * 2.6, leanEnv),
    y: lerp(66 + breath * 0.8, 38 - Math.abs(wavePhase) * 2.5, leanEnv),
    cx: lerp(72.5, 77, leanEnv),
    cy: lerp(58, 53, leanEnv),
    angle: lerp(-14, -68 + wavePhase * 18, leanEnv),
    glow: leanEnv > 0.35 ? 0.32 * leanEnv : 0,
  };
  p.rightArmFront = false;

  // Grounded stubby rocket-boots
  p.leftLeg = { x: 36.5, y: 80.5, cx: 37, cy: 75, angle: 4 - leanEnv * 3, glow: 0 };
  p.rightLeg = { x: 59.5, y: 80.5 - leanEnv * 1.2, cx: 59, cy: 75, angle: -4 - leanEnv * 5, glow: 0 };

  p.packLift = 0.1 + leanEnv * 0.08;
  p.eyeMode = 'normal';
  p.mouthMode = leanEnv > 0.42 ? 'openHappy' : 'smile';
  p.blink = reduced ? 0 : blinkPulse(t, 3400, 2200);
  p.lookX = reduced ? 0 : leanEnv * 0.5;
  p.lookY = reduced ? 0 : -leanEnv * 0.16;
  p.blush = 0.62 + leanEnv * 0.25;
  p.coreMode = 'idle';
  p.corePhase = s * 1.6;
  return p;
}

function evalTakeoffPose(t: number, power: number, tilt: number, isDepart: boolean, flightTurn = 0): BearRigPose {
  const total = clipDuration(isDepart ? 'depart' : 'takeoff');
  const u = clamp(t / total, 0, 1);
  const flight = evalFlightPose(t, tilt, Math.max(power, 0.78), false, flightTurn);
  const crouch = evalSeatedPose(0, true);

  if (u < 0.4) {
    const a = smoothstep(u / 0.4);
    crouch.bodyY = a * 3.6;
    crouch.squashX = 1 + a * 0.13;
    crouch.squashY = 1 - a * 0.13;
    crouch.headY = a * 2.0;
    crouch.headTilt = isDepart ? -a * 6 : a * 4;
    crouch.leftEarAngle = -a * 12;
    crouch.rightEarAngle = a * 12;
    crouch.leftArm = { x: 25 - a * 4, y: 65 + a * 2, cx: 23, cy: 58, angle: 24 + a * 10, glow: a * 0.6 };
    crouch.rightArm = { x: 71 + a * 4, y: 65 + a * 2, cx: 73, cy: 58, angle: -24 - a * 10, glow: a * 0.6 };
    crouch.leftLeg = { x: 36 - a * 2, y: 81 + a * 1.5, cx: 37, cy: 75, angle: 6 + a * 6, glow: a * 0.6 };
    crouch.rightLeg = { x: 60 + a * 1, y: 80 + a * 1, cx: 59, cy: 75, angle: -6 - a * 6, glow: a * 0.6 };
    crouch.eyeMode = 'focused';
    crouch.mouthMode = 'determined';
    crouch.coreMode = 'overdrive';
    crouch.corePhase = u * 8;
    crouch.packLift = 0.25 + a * 0.65;
    return crouch;
  }

  const b = (u - 0.4) / 0.6;
  const pose = blendPoses(crouch, flight, easeOutCubic(b));
  const stretch = Math.sin(b * Math.PI);
  pose.squashX -= stretch * 0.08;
  pose.squashY += stretch * 0.1;
  pose.bodyY -= stretch * 2.2;
  pose.nozzleFlare = clamp(b * 1.4, 0, 1);
  return pose;
}

function evalHopPose(t: number, power: number, tilt: number, flightTurn = 0): BearRigPose {
  const total = clipDuration('hop');
  const u = clamp(t / total, 0, 1);
  const flight = evalFlightPose(t, tilt, Math.max(power, 0.72), false, flightTurn);
  const crouch = evalSeatedPose(0, true);
  if (u < 0.28) {
    const a = smoothstep(u / 0.28);
    crouch.bodyY = a * 4.2;
    crouch.squashX = 1 + a * 0.14;
    crouch.squashY = 1 - a * 0.14;
    crouch.leftEarAngle = -a * 14;
    crouch.rightEarAngle = a * 14;
    crouch.eyeMode = 'focused';
    crouch.coreMode = 'overdrive';
    return crouch;
  }
  const b = (u - 0.28) / 0.72;
  const pose = blendPoses(crouch, flight, easeOutCubic(b));
  const tuck = Math.sin(b * Math.PI);
  pose.squashX -= tuck * 0.07;
  pose.squashY += tuck * 0.09;
  pose.bodyTilt = tuck * 8 * (tilt >= 0 ? 1 : -1);
  return pose;
}

function evalLandPose(t: number, reduced: boolean): BearRigPose {
  const seated = evalSeatedPose(0, reduced);
  if (reduced) return seated;
  const total = clipDuration('land');
  const u = clamp(t / total, 0, 1);
  // Start from an upright, zero-tilt touchdown stance so landing has zero sideways wobble!
  const touchdown = evalFlightPose(0, 0, 0, true, 0);
  touchdown.bodyTilt = 0;
  touchdown.headTilt = 0;
  touchdown.headX = 0;
  touchdown.faceYaw = 0;
  touchdown.lookX = 0;

  // Pure vertical squash-and-stretch settle onto the border
  const impact = Math.sin(clamp(u / 0.55, 0, 1) * Math.PI);
  const bounce = Math.sin(clamp((u - 0.52) / 0.48, 0, 1) * Math.PI) * 0.3;
  const pose = blendPoses(touchdown, seated, easeOutCubic(clamp(u * 1.15, 0, 1)));
  pose.seated = true;
  pose.bodyTilt = 0;
  pose.headTilt = 0;
  pose.faceYaw = 0;
  pose.bodyY += impact * 3.0 - bounce * 1.3;
  pose.squashX += impact * 0.13 - bounce * 0.04;
  pose.squashY -= impact * 0.12 - bounce * 0.04;
  pose.headY += impact * 1.8 - bounce * 0.6;
  // Soft symmetrical ear follow-through on touchdown
  pose.leftEarAngle = -impact * 13 + bounce * 7;
  pose.rightEarAngle = impact * 13 - bounce * 7;
  pose.blink = u > 0.18 && u < 0.52 ? Math.sin(((u - 0.18) / 0.34) * Math.PI) : 0;
  pose.eyeMode = 'normal';
  pose.mouthMode = 'smile';
  pose.nozzleFlare = 0;
  return pose;
}

function evalFallPose(t: number, reduced: boolean): BearRigPose {
  const p = basePose();
  const s = reduced ? 0.3 : t / 1000;
  const flail = Math.sin(s * 21);
  const kick = Math.cos(s * 18);

  p.bodyY = -1.5;
  p.squashX = 0.95 + Math.abs(flail) * 0.03;
  p.squashY = 1.06 - Math.abs(flail) * 0.03;
  p.bodyTilt = flail * 7;
  p.headY = -1.2;
  p.headTilt = -flail * 8;
  p.leftEarAngle = 16 + flail * 6;
  p.rightEarAngle = -16 + flail * 6;
  p.earPerk = 0.85;

  p.leftArm = { x: 18 + flail * 3, y: 36 + flail * 3.5, cx: 22, cy: 49, angle: 70 + flail * 15, glow: 0 };
  p.rightArm = { x: 78 + flail * 3, y: 36 - flail * 3.5, cx: 74, cy: 49, angle: -70 + flail * 15, glow: 0 };
  p.leftLeg = { x: 35 + kick * 2.8, y: 81 - Math.abs(kick) * 2.4, cx: 37, cy: 75, angle: 16 + kick * 18, glow: 0 };
  p.rightLeg = { x: 61 - kick * 2.8, y: 81 - Math.abs(kick) * 2.4, cx: 59, cy: 75, angle: -16 - kick * 18, glow: 0 };

  p.packLift = 0.55;
  p.eyeMode = 'surprised';
  p.mouthMode = 'surprised';
  p.lookX = flail * 0.25;
  p.lookY = -0.2;
  p.blush = 0.35;
  p.coreMode = 'offline';
  p.corePhase = s * 8;
  p.nozzleFlare = 0;
  return p;
}

function evalThinkingPose(t: number, reduced: boolean): BearRigPose {
  const p = evalSeatedPose(t, reduced);
  const s = reduced ? 0 : t / 1000;
  const enter = reduced ? 1 : easeOutBack(clamp(t / 220, 0, 1), 0.85);
  const ponder = Math.sin(s * 2.1);

  p.bodyTilt = (-4.5 + ponder * 1.5) * enter;
  p.headX = -1.2 * enter;
  p.headY = (-0.5 + ponder * 0.6) * enter;
  p.headTilt = (-9.5 + ponder * 2.8) * enter;

  p.leftEarAngle = (8 + ponder * 3) * enter;
  p.rightEarAngle = (-4 - ponder * 2) * enter;
  p.earPerk = 0.35 * enter;

  // Smooth rounded left paw tucked thoughtfully right under the chin!
  p.leftArm = lerpLimb(
    p.leftArm,
    { x: 39.5, y: 52.5 + ponder * 0.6, cx: 23.5, cy: 59.5, angle: -34, glow: 0 },
    enter
  );
  p.leftArmFront = true;

  // Right paw gently resting/tapping on the rim
  const tap = reduced ? 0 : Math.max(0, Math.sin(s * 4.8)) * 2.0;
  p.rightArm = { x: 68.5, y: 67.5 - tap, cx: 72, cy: 58.5, angle: -12, glow: 0 };
  p.rightArmFront = true;

  p.eyeMode = 'thinking';
  p.mouthMode = 'thinking';
  p.blink = reduced ? 0 : blinkPulse(t, 3800, 1500);
  p.lookX = (0.55 + Math.sin(s * 1.2) * 0.2) * enter;
  p.lookY = (-0.42 + Math.cos(s * 1.1) * 0.12) * enter;
  p.blush = 0.55;
  p.coreMode = 'thinking';
  p.corePhase = s * 3.8;
  return p;
}

function evalReadyPose(t: number, reduced: boolean, sustained = false): BearRigPose {
  const p = evalSeatedPose(t, reduced);
  const s = reduced ? 0 : t / 1000;
  const pop = reduced || sustained ? 1 : easeOutBack(clamp(t / 240, 0, 1), 1.5);
  const bounce = reduced ? 0 : sustained ? Math.sin(s * 4.2) * 0.8 : Math.sin(clamp(t / 460, 0, 1) * Math.PI) * 2.6;
  const cheerWave = reduced ? 0 : Math.sin(s * 7.5) * 2.2;

  p.bodyY = -bounce - (sustained ? 0.8 : 0);
  p.squashX = 1 - bounce * 0.025;
  p.squashY = 1 + bounce * 0.03;
  p.headY = -bounce * 0.45;
  p.headTilt = Math.sin(s * 3.8) * 3.5;

  p.leftEarAngle = 9 + Math.sin(s * 6) * 4;
  p.rightEarAngle = -9 - Math.sin(s * 6) * 4;
  p.earPerk = 0.65;

  // Both mittens shoot high in joyful Xo-style celebration!
  p.leftArm = lerpLimb(
    p.leftArm,
    { x: 17 - cheerWave * 0.6, y: 34 + cheerWave * 0.7, cx: 21, cy: 52, angle: 62, glow: 0.35 },
    pop
  );
  p.rightArm = lerpLimb(
    p.rightArm,
    { x: 79 + cheerWave * 0.6, y: 34 - cheerWave * 0.7, cx: 75, cy: 52, angle: -62, glow: 0.35 },
    pop
  );
  p.leftArmFront = false;
  p.rightArmFront = false;

  const kick = reduced ? 0 : Math.sin(s * 8.2) * 2.2;
  p.leftLeg = { x: 37 + kick, y: 79.5 - Math.abs(kick) * 0.6, cx: 38, cy: 73.5, angle: 12 + kick * 5, glow: 0 };
  p.rightLeg = { x: 59 - kick, y: 79.5 - Math.abs(kick) * 0.6, cx: 58, cy: 73.5, angle: -12 - kick * 5, glow: 0 };

  p.eyeMode = 'happy';
  p.mouthMode = 'openHappy';
  p.blink = 0;
  p.lookX = 0;
  p.lookY = -0.1;
  p.blush = 0.94;
  p.coreMode = 'ready';
  p.corePhase = s * 4.5;
  return p;
}

function evalFaceTouchPose(t: number, reduced: boolean): BearRigPose {
  const p = evalSeatedPose(t, reduced);
  const total = clipDuration('faceTouch');
  const u = reduced ? 0.5 : clamp(t / total, 0, 1);
  const env = u < 0.24 ? easeOutCubic(u / 0.24)
    : u > 0.76 ? easeOutCubic((1 - u) / 0.24)
    : 1;
  const sway = reduced ? 0 : Math.sin(u * Math.PI * 3.5);

  p.bodyY = env * 0.8;
  p.squashX = 1 + env * 0.045;
  p.squashY = 1 - env * 0.035;
  p.headTilt = sway * 6.5 * env;
  p.bodyTilt = sway * 2.5 * env;
  p.leftEarAngle = (-6 - sway * 5) * env;
  p.rightEarAngle = (6 - sway * 5) * env;
  p.earPerk = -0.1 * env;

  // Both soft mittens cup high on Vini Jr.'s rosy cheeks!
  p.leftArm = lerpLimb(p.leftArm, { x: 27.5, y: 42.5 + sway * 0.7, cx: 20, cy: 55.5, angle: -24, glow: 0 }, env);
  p.rightArm = lerpLimb(p.rightArm, { x: 68.5, y: 42.5 - sway * 0.7, cx: 76, cy: 55.5, angle: 24, glow: 0 }, env);
  p.leftArmFront = true;
  p.rightArmFront = true;

  p.eyeMode = env > 0.25 ? 'happy' : 'normal';
  p.mouthMode = 'smile';
  p.blush = 0.62 + env * 0.38;
  p.coreMode = 'ready';
  p.corePhase = u * 4;
  return p;
}

function evalShakePose(t: number, reduced: boolean): BearRigPose {
  const p = evalSeatedPose(t, reduced);
  const total = clipDuration('shake');
  const u = reduced ? 0.4 : clamp(t / total, 0, 1);
  const env = Math.sin(u * Math.PI);
  const wiggle = Math.sin(u * Math.PI * 5);
  const earLag = Math.sin(u * Math.PI * 5 - 0.75);

  p.bodyX = wiggle * 2.4 * env;
  p.bodyY = -Math.abs(wiggle) * 1.8 * env;
  p.bodyTilt = wiggle * 7 * env;
  p.headTilt = wiggle * 13 * env;
  p.squashX = 1 - Math.abs(wiggle) * 0.04 * env;
  p.squashY = 1 + Math.abs(wiggle) * 0.04 * env;
  p.leftEarAngle = -earLag * 14 * env;
  p.rightEarAngle = -earLag * 14 * env;
  p.earPerk = 0.45 * env;

  p.leftArm = { x: 21 - wiggle * 2, y: 52 + wiggle * 5, cx: 22, cy: 57, angle: 34 - wiggle * 14, glow: 0 };
  p.rightArm = { x: 75 - wiggle * 2, y: 52 - wiggle * 5, cx: 74, cy: 57, angle: -34 - wiggle * 14, glow: 0 };
  p.leftArmFront = false;
  p.rightArmFront = false;

  p.leftLeg = { x: 36 + wiggle * 2.8, y: 79.5, cx: 38, cy: 73.5, angle: 12 + wiggle * 14, glow: 0 };
  p.rightLeg = { x: 60 + wiggle * 2.8, y: 79.5, cx: 58, cy: 73.5, angle: -12 + wiggle * 14, glow: 0 };

  p.eyeMode = u > 0.15 && u < 0.85 ? 'wink' : 'happy';
  p.mouthMode = 'openHappy';
  p.blush = 0.88;
  p.coreMode = 'ready';
  p.corePhase = u * 6;
  return p;
}

function evalPeekPose(peek: Peek, elapsed: number, reduced: boolean): BearRigPose {
  const p = basePose();
  const totalHold = peek.hold;
  let pawGrip = 1;
  let headOut = 1;
  let lookX = 0;
  let lookY = 0;
  let headTilt = 0;
  let blink = 0;

  if (!reduced) {
    if (elapsed < PEEK_APPROACH) {
      const u = elapsed / PEEK_APPROACH;
      pawGrip = easeOutCubic(clamp(u / 0.42, 0, 1));
      headOut = easeOutBack(clamp((u - 0.16) / 0.84, 0, 1), 1.15);
      headTilt = (1 - headOut) * -6;
    } else if (elapsed < PEEK_APPROACH + totalHold) {
      const looking = elapsed - PEEK_APPROACH;
      const u = looking / Math.max(1, totalHold);
      pawGrip = 1;
      headOut = 1 + Math.sin(looking / 380) * 0.035;
      lookX = Math.sin(u * Math.PI * 2.2 - 0.6) * 0.72;
      lookY = -0.1 + Math.cos(u * Math.PI * 2) * 0.14;
      headTilt = lookX * 7.5;
      const blinkAt = totalHold * 0.43;
      if (looking >= blinkAt && looking < blinkAt + 190) {
        blink = Math.sin(((looking - blinkAt) / 190) * Math.PI) ** 1.4;
      }
    } else {
      const release = elapsed - PEEK_APPROACH - totalHold;
      const u = clamp(release / PEEK_RELEASE, 0, 1);
      headOut = 1 - easeOutCubic(clamp(u / 0.78, 0, 1));
      pawGrip = 1 - easeOutCubic(clamp((u - 0.52) / 0.48, 0, 1));
      headTilt = u * 5;
    }
  }

  p.headTilt = headTilt;
  p.leftEarAngle = -headTilt * 0.45 + Math.sin(elapsed / 290) * 3 * headOut;
  p.rightEarAngle = -headTilt * 0.45 - Math.sin(elapsed / 290) * 3 * headOut;
  p.earPerk = 0.35 * headOut;
  p.eyeMode = 'normal';
  p.mouthMode = 'smile';
  p.blink = blink;
  p.lookX = lookX;
  p.lookY = lookY;
  p.blush = 0.76;
  p.coreMode = 'idle';
  p.corePhase = elapsed / 500;
  p.peek = { edge: peek.edge, headOut: clamp(headOut, 0, 1.15), pawGrip: clamp(pawGrip, 0, 1) };
  return p;
}

function evalVaultPose(t: number, reduced: boolean, gazeX = 0): BearRigPose {
  const p = basePose();
  if (reduced) {
    const proud = evalReadyPose(0, true, true);
    proud.seated = false;
    proud.bodyY = 0;
    proud.leftLeg = { x: 35.5, y: 80.5, cx: 36.5, cy: 74.5, angle: 6, glow: 0 };
    proud.rightLeg = { x: 60.5, y: 80.5, cx: 59.5, cy: 74.5, angle: -6, glow: 0 };
    proud.leftArm = { x: 16.5, y: 34.5, cx: 21, cy: 52, angle: 62, glow: 0.35 };
    proud.rightArm = { x: 79.5, y: 34.5, cx: 75, cy: 52, angle: -62, glow: 0.35 };
    return proud;
  }

  const s = t / 1000;
  // 4.4s proud achievement showcase rhythm:
  // Breathing & scanning the achievements -> periodic joyful mini-cheer & wink!
  const cycle = (t % 4400) / 4400;
  const cheerEnv = Math.sin(clamp((cycle - 0.52) / 0.34, 0, 1) * Math.PI);
  const wave = Math.sin(clamp((cycle - 0.54) / 0.30, 0, 1) * Math.PI * 3);
  const breath = Math.sin(s * 2.8);
  const lag = Math.sin(s * 2.8 - 0.5);

  const lookTarget = gazeX !== 0 ? clamp(gazeX, -1, 1) : Math.sin(s * 0.9) * 0.65;

  p.bodyY = breath * 0.7 - cheerEnv * 3.0;
  p.squashX = 1 - breath * 0.018 - cheerEnv * 0.04;
  p.squashY = 1 + breath * 0.018 + cheerEnv * 0.05;
  p.bodyTilt = lookTarget * 3.8 + cheerEnv * wave * 3.0;

  p.headX = lookTarget * 1.4;
  p.headY = lag * 0.6 - cheerEnv * 0.8;
  p.headTilt = lookTarget * 6.5 - cheerEnv * wave * 4.0;
  p.faceYaw = lookTarget * 0.22;

  p.leftEarAngle = -lag * 3 + cheerEnv * 8;
  p.rightEarAngle = lag * 3 - cheerEnv * 8;
  p.earPerk = 0.25 + cheerEnv * 0.45;

  // One arm proudly on hip/resting, lifting both arms high during periodic trophy cheer!
  p.leftArm = {
    x: lerp(23.5, 16.5 - wave * 1.6, cheerEnv),
    y: lerp(62.5 + breath * 0.6, 33.5 + wave * 1.6, cheerEnv),
    cx: lerp(22, 20.5, cheerEnv),
    cy: lerp(57, 51, cheerEnv),
    angle: lerp(18, 64, cheerEnv),
    glow: cheerEnv > 0.3 ? 0.36 * cheerEnv : 0,
  };
  p.rightArm = {
    x: lerp(74.5 + Math.sin(s * 2.2) * 1.2, 79.5 + wave * 1.6, cheerEnv),
    y: lerp(47.5 - breath * 0.8, 33.5 - wave * 1.6, cheerEnv),
    cx: lerp(74, 75.5, cheerEnv),
    cy: lerp(55, 51, cheerEnv),
    angle: lerp(-46, -64, cheerEnv),
    glow: 0.2 + cheerEnv * 0.25,
  };

  p.leftLeg = { x: 36, y: 80.5 - cheerEnv * 1.4, cx: 36.5, cy: 74.5, angle: 5 + cheerEnv * 6, glow: 0 };
  p.rightLeg = { x: 60, y: 80.5 - cheerEnv * 1.4, cx: 59.5, cy: 74.5, angle: -5 - cheerEnv * 6, glow: 0 };

  p.eyeMode = cheerEnv > 0.35 ? 'happy' : (cycle > 0.88 && cycle < 0.96 ? 'wink' : 'normal');
  p.mouthMode = cheerEnv > 0.25 ? 'openHappy' : 'smile';
  p.blink = cheerEnv > 0.2 ? 0 : blinkPulse(t, 3600, 1400);
  p.lookX = cheerEnv > 0.35 ? 0 : lookTarget * 0.72;
  p.lookY = cheerEnv > 0.35 ? -0.1 : 0.32;
  p.blush = 0.68 + cheerEnv * 0.3;
  p.coreMode = cheerEnv > 0.3 ? 'ready' : 'idle';
  p.corePhase = s * 2.4;
  return p;
}

function evalVaultHopPose(t: number, reduced: boolean): BearRigPose {
  if (reduced) return evalVaultPose(0, true, 0);
  const total = 1200;
  const u = clamp(t / total, 0, 1);
  const p = basePose();

  if (u < 0.20) {
    // Cute anticipation crouch before mini thruster hop
    const a = smoothstep(u / 0.20);
    p.bodyY = a * 3.8;
    p.squashX = 1 + a * 0.14;
    p.squashY = 1 - a * 0.14;
    p.leftEarAngle = -a * 12;
    p.rightEarAngle = a * 12;
    p.leftArm = { x: 24, y: 65 + a * 2, cx: 22, cy: 58, angle: 22, glow: a * 0.7 };
    p.rightArm = { x: 72, y: 65 + a * 2, cx: 74, cy: 58, angle: -22, glow: a * 0.7 };
    p.leftLeg = { x: 36, y: 81, cx: 36.5, cy: 75, angle: 6, glow: a * 0.7 };
    p.rightLeg = { x: 60, y: 81, cx: 59.5, cy: 75, angle: -6, glow: a * 0.7 };
    p.eyeMode = 'happy';
    p.mouthMode = 'smile';
    p.coreMode = 'overdrive';
    p.corePhase = u * 10;
    return p;
  }

  if (u < 0.76) {
    // Joyful mid-air rocket-hop with arms raised high and cheeky celebratory wiggle!
    const airU = (u - 0.20) / 0.56;
    const arc = Math.sin(airU * Math.PI);
    const wiggle = Math.sin(airU * Math.PI * 2);
    p.bodyY = -arc * 12.5;
    p.squashX = 1 - arc * 0.06;
    p.squashY = 1 + arc * 0.08;
    p.bodyTilt = wiggle * 9;
    p.headTilt = -wiggle * 6;
    p.leftEarAngle = 10 + wiggle * 6;
    p.rightEarAngle = -10 + wiggle * 6;
    p.earPerk = 0.7;
    p.leftArm = { x: 15.5, y: 32 + wiggle * 2, cx: 20, cy: 50, angle: 66, glow: 0.45 };
    p.rightArm = { x: 80.5, y: 32 - wiggle * 2, cx: 76, cy: 50, angle: -66, glow: 0.45 };
    p.leftLeg = { x: 35, y: 82 - arc * 2, cx: 36.5, cy: 74, angle: 12, glow: arc > 0.35 ? 0.9 : 0.3 };
    p.rightLeg = { x: 61, y: 82 - arc * 2, cx: 59.5, cy: 74, angle: -12, glow: arc > 0.35 ? 0.9 : 0.3 };
    p.packLift = 0.5 + arc * 0.4;
    p.eyeMode = airU > 0.35 && airU < 0.72 ? 'wink' : 'happy';
    p.mouthMode = 'openHappy';
    p.blush = 0.95;
    p.coreMode = 'ready';
    p.corePhase = airU * 8;
    p.nozzleFlare = arc;
    return p;
  }

  // Elastic landing squash settle
  const landU = (u - 0.76) / 0.24;
  const impact = Math.sin(landU * Math.PI);
  const rest = evalVaultPose(0, false, 0);
  rest.bodyY += impact * 3.0;
  rest.squashX += impact * 0.13;
  rest.squashY -= impact * 0.12;
  rest.leftEarAngle = -impact * 12;
  rest.rightEarAngle = impact * 12;
  rest.eyeMode = 'happy';
  rest.mouthMode = 'openHappy';
  rest.blush = 0.9;
  rest.coreMode = 'ready';
  return rest;
}

function evalSingleClip(clip: ClipName, elapsed: number, input: PoseInput): BearRigPose {
  const reduced = !!input.reduced;
  const power = input.power ?? 0;
  const tilt = input.tilt ?? 0;
  const turn = input.flightTurn ?? 0;

  switch (clip) {
    case 'idle': return evalIdlePose(elapsed, reduced);
    case 'seated': return evalSeatedPose(elapsed, reduced);
    case 'takeoff': return evalTakeoffPose(elapsed, power, tilt, false, turn);
    case 'depart': return evalTakeoffPose(elapsed, power, tilt, true, turn);
    case 'flight': return evalFlightPose(elapsed, tilt, power, false, turn);
    case 'hover': return evalFlightPose(elapsed, tilt, Math.max(power, 0.4), true, 0);
    case 'hop': return evalHopPose(elapsed, power, tilt, turn);
    case 'land': return evalLandPose(elapsed, reduced);
    case 'fall': return evalFallPose(elapsed, reduced);
    case 'thinking': return evalThinkingPose(elapsed, reduced);
    case 'thinkStill': return evalThinkingPose(0, true);
    case 'ready': return evalReadyPose(elapsed, reduced, false);
    case 'happy': return evalReadyPose(elapsed, reduced, true);
    case 'proud': {
      const p = evalReadyPose(elapsed, true, true);
      p.seated = false;
      p.bodyY = 0;
      p.leftLeg = { x: 35.5, y: 80.5, cx: 36.5, cy: 74.5, angle: 6, glow: 0 };
      p.rightLeg = { x: 60.5, y: 80.5, cx: 59.5, cy: 74.5, angle: -6, glow: 0 };
      p.leftArm = { x: 16.5, y: 34.5, cx: 21, cy: 52, angle: 62, glow: 0.35 };
      p.rightArm = { x: 79.5, y: 34.5, cx: 75, cy: 52, angle: -62, glow: 0.35 };
      return p;
    }
    case 'vault': return evalVaultPose(elapsed, reduced, input.gazeX ?? 0);
    case 'vaultHop': return evalVaultHopPose(elapsed, reduced);
    case 'faceTouch': return evalFaceTouchPose(elapsed, reduced);
    case 'shake': return evalShakePose(elapsed, reduced);
    case 'peekTop':
    case 'peekSide':
      return evalPeekPose(input.peek ?? { edge: clip === 'peekTop' ? 'top' : 'left', hold: 2500 }, elapsed, reduced);
  }
}

export function evaluatePose(input: PoseInput): BearRigPose {
  if (input.peek) return evalPeekPose(input.peek, input.elapsed, !!input.reduced);

  const primaryDuration = clipDuration(input.clip);
  let pose: BearRigPose;

  if (input.after && input.elapsed >= primaryDuration) {
    const afterElapsed = input.elapsed - primaryDuration;
    const nextPose = evalSingleClip(input.after, afterElapsed, input);
    const blendWindow = 140;
    if (afterElapsed < blendWindow && !input.reduced) {
      const endPose = evalSingleClip(input.clip, primaryDuration, input);
      pose = blendPoses(endPose, nextPose, afterElapsed / blendWindow);
    } else {
      pose = nextPose;
    }
  } else {
    pose = evalSingleClip(input.clip, input.elapsed, input);
  }

  if (input.expression && !input.peek) {
    if (input.expression === 'happy' && pose.eyeMode !== 'wink') {
      pose.eyeMode = 'happy';
      if (pose.mouthMode === 'smile') pose.mouthMode = 'openHappy';
      pose.blush = Math.max(pose.blush, 0.85);
    } else if (input.expression === 'surprised') {
      pose.eyeMode = 'surprised';
      pose.mouthMode = 'surprised';
    } else if (input.expression === 'thinking') {
      pose.eyeMode = 'thinking';
      pose.mouthMode = 'thinking';
    } else if (input.expression === 'flight') {
      pose.eyeMode = 'focused';
      if (pose.mouthMode === 'smile') pose.mouthMode = 'determined';
    }
  }

  return pose;
}
