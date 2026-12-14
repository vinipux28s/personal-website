import type { BearRigPose, LimbTarget } from './mascotPose';

export const POWERED_NOZZLES = [
  [18, 68, 15],
  [78, 70, -15],
  [32, 89, 8],
  [62, 84, -8],
] as const;

export interface RenderEffects {
  power: number;
  tilt: number;
  thinking: boolean;
  lightbulb: boolean;
  burst: boolean;
  smoke: boolean;
  reduced: boolean;
  elapsed: number;
  readyTime: number;
  timestamp: number;
}

const INK = '#182152';
const INK_WIDTH = 3.7;
const CREASE = '#253b9e';
const DEG = Math.PI / 180;

function bodyGradient(ctx: CanvasRenderingContext2D, x0 = 24, y0 = 10, x1 = 74, y1 = 84) {
  const grad = ctx.createLinearGradient(x0, y0, x1, y1);
  grad.addColorStop(0, '#80aeff');
  grad.addColorStop(0.42, '#4d78f7');
  grad.addColorStop(1, '#2f4cc4');
  return grad;
}

function bootGradient(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const grad = ctx.createLinearGradient(x - 6, y - 6, x + 6, y + 7);
  grad.addColorStop(0, '#3e60db');
  grad.addColorStop(0.55, '#273da6');
  grad.addColorStop(1, '#1b2b78');
  return grad;
}

function visorGradient(ctx: CanvasRenderingContext2D) {
  const grad = ctx.createLinearGradient(24, 22, 68, 52);
  grad.addColorStop(0, '#18255c');
  grad.addColorStop(0.55, '#101840');
  grad.addColorStop(1, '#0b102d');
  return grad;
}

function bellyGradient(ctx: CanvasRenderingContext2D) {
  const grad = ctx.createLinearGradient(38, 55, 56, 76);
  grad.addColorStop(0, '#f4f9ff');
  grad.addColorStop(1, '#cee1ff');
  return grad;
}

/** Organic plump bear-helmet head path centered around (0, 0) */
function traceHeadPath(ctx: CanvasRenderingContext2D) {
  ctx.beginPath();
  ctx.moveTo(0, -21.8);
  ctx.bezierCurveTo(15.8, -21.8, 24.8, -13.6, 25.6, -2.4);
  ctx.bezierCurveTo(26.6, 10.6, 19.6, 20.0, 0, 20.4);
  ctx.bezierCurveTo(-19.6, 20.0, -26.6, 10.6, -25.6, -2.4);
  ctx.bezierCurveTo(-24.8, -13.6, -15.8, -21.8, 0, -21.8);
  ctx.closePath();
}

/** Organic rounded bear-mask OLED visor screen inside head local space */
function traceVisorPath(ctx: CanvasRenderingContext2D) {
  ctx.beginPath();
  ctx.moveTo(0, -10.2);
  ctx.bezierCurveTo(6.4, -13.8, 18.4, -12.4, 21.0, -1.8);
  ctx.bezierCurveTo(23.0, 7.6, 16.6, 15.6, 0, 16.0);
  ctx.bezierCurveTo(-16.6, 15.6, -23.0, 7.6, -21.0, -1.8);
  ctx.bezierCurveTo(-18.4, -12.4, -6.4, -13.8, 0, -10.2);
  ctx.closePath();
}

/** Plump organic pear-shaped torso in local body space */
function traceTorsoPath(ctx: CanvasRenderingContext2D, seated: boolean) {
  const bottomY = seated ? 70.2 : 75.5;
  const hipHalf = seated ? 18.6 : 17.6;
  ctx.beginPath();
  ctx.moveTo(31.0, 49.0);
  ctx.bezierCurveTo(36, 46.2, 60, 46.2, 65.0, 49.0);
  ctx.bezierCurveTo(69.2, 55.2, 48 + hipHalf + 1.4, bottomY - 6.8, 48 + hipHalf - 2.6, bottomY - 1.4);
  ctx.bezierCurveTo(48 + hipHalf * 0.52, bottomY + 1.8, 48 - hipHalf * 0.52, bottomY + 1.8, 48 - hipHalf + 2.6, bottomY - 1.4);
  ctx.bezierCurveTo(48 - hipHalf - 1.4, bottomY - 6.8, 26.8, 55.2, 31.0, 49.0);
  ctx.closePath();
}

/** Smooth tapered fluid cartoon arm emerging directly from the shoulder */
function traceArmPath(ctx: CanvasRenderingContext2D, sx: number, sy: number, limb: LimbTarget, side: -1 | 1) {
  const dx = limb.x - sx;
  const dy = limb.y - sy;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  const shoulderW = 6.2;
  const wristW = 5.1;
  const sign = side === -1 ? 1 : -1;
  const ox = nx * sign;
  const oy = ny * sign;

  const ux = dx / len;
  const uy = dy / len;
  const tipX = limb.x + ux * 4.2;
  const tipY = limb.y + uy * 4.2;

  ctx.beginPath();
  ctx.moveTo(sx + ox * shoulderW, sy + oy * shoulderW);
  ctx.quadraticCurveTo(limb.cx + ox * 5.8, limb.cy + oy * 5.8, limb.x + ox * wristW, limb.y + oy * wristW);
  ctx.bezierCurveTo(
    tipX + ox * 4.5, tipY + oy * 4.5,
    tipX - ox * 4.5, tipY - oy * 4.5,
    limb.x - ox * wristW, limb.y - oy * wristW
  );
  ctx.quadraticCurveTo(limb.cx - ox * 5.0, limb.cy - oy * 5.0, sx - ox * shoulderW, sy - oy * shoulderW);
  ctx.closePath();
}

/** Cute chubby stubby Xo-proportioned rocket-boot leg path */
function traceLegPath(ctx: CanvasRenderingContext2D, hx: number, hy: number, limb: LimbTarget, side: -1 | 1) {
  const dx = limb.x - hx;
  const dy = limb.y - hy;
  const len = Math.max(1, Math.hypot(dx, dy));
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy * (side === -1 ? 1 : -1);
  const ny = ux * (side === -1 ? 1 : -1);

  const thighW = 6.4;
  const ankleW = 5.6;
  const footCenterX = limb.x + side * 1.6;
  const footCenterY = limb.y + 1.6;

  ctx.beginPath();
  ctx.moveTo(hx + nx * thighW, hy + ny * thighW);
  ctx.quadraticCurveTo(limb.cx + nx * 6.0, limb.cy + ny * 6.0, footCenterX + side * 8.2, footCenterY - 2.4);
  ctx.bezierCurveTo(
    footCenterX + side * 10.2, footCenterY + 4.0,
    footCenterX - side * 7.6, footCenterY + 6.4,
    footCenterX - side * 6.8, footCenterY - 0.8
  );
  ctx.quadraticCurveTo(limb.cx - nx * ankleW, limb.cy - ny * ankleW, hx - nx * thighW, hy - ny * thighW);
  ctx.closePath();
}

function drawAeroPack(ctx: CanvasRenderingContext2D, lift: number, faceYaw: number, inkPass: boolean) {
  if (lift < 0.14) return;
  const yaw = Math.max(-1, Math.min(1, faceYaw));
  const spread = 16.5 + lift * 4.4;
  const topY = 50.5 - lift * 2.2;
  for (const side of [-1, 1] as const) {
    // In 3/4 turn, the trailing-side jetpack pod steps prominently into view while the far pod tucks behind
    const isTrailing = (yaw > 0 && side === -1) || (yaw < 0 && side === 1);
    const xOffset = side * spread - yaw * (isTrailing ? 5.2 : 6.5);
    const scale = isTrailing ? 1 + Math.abs(yaw) * 0.24 : Math.max(0.65, 1 - Math.abs(yaw) * 0.35);
    ctx.save();
    ctx.translate(48 + xOffset, topY + 6);
    ctx.rotate((side * (0.22 + lift * 0.15)) - yaw * 0.12);
    ctx.scale(scale, scale);
    ctx.beginPath();
    ctx.roundRect(-4.6, -7.2, 9.2, 14.5, 4.4);
    if (inkPass) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = INK_WIDTH / scale;
      ctx.stroke();
    } else {
      const grad = ctx.createLinearGradient(-4, -7, 4, 7);
      grad.addColorStop(0, '#d2e6ff');
      grad.addColorStop(0.42, '#587ef2');
      grad.addColorStop(1, '#243898');
      ctx.fillStyle = grad;
      ctx.fill();
      // Glowing cyan aero-vent strip
      ctx.fillStyle = '#7ef8ff';
      ctx.beginPath();
      ctx.roundRect(-2.0, 3.2, 4.0, 2.8, 1.3);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawEar(ctx: CanvasRenderingContext2D, side: -1 | 1, angleDeg: number, perk: number, faceYaw: number, inkPass: boolean) {
  const yaw = Math.max(-1, Math.min(1, faceYaw));
  const isFar = (yaw > 0 && side === 1) || (yaw < 0 && side === -1);
  const absYaw = Math.abs(yaw);
  const earX = side * (20.6 - absYaw * (isFar ? 4.8 : 2.2)) + yaw * 1.4;
  const earScaleX = isFar ? 1 - absYaw * 0.16 : 1 + absYaw * 0.04;
  ctx.save();
  ctx.translate(earX, -16.4 - perk * 1.4);
  ctx.rotate((side * 24 + angleDeg) * DEG);
  ctx.scale(earScaleX, 1);
  ctx.beginPath();
  ctx.ellipse(0, 0, 8.9, 9.3, 0, 0, Math.PI * 2);
  if (inkPass) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = INK_WIDTH;
    ctx.stroke();
  } else {
    const grad = ctx.createLinearGradient(-6, -8, 6, 8);
    grad.addColorStop(0, '#88b4ff');
    grad.addColorStop(0.55, '#4d77f6');
    grad.addColorStop(1, '#2f4cc4');
    ctx.fillStyle = grad;
    ctx.fill();

    // Inner acoustic dish (soft luminous ice-porcelain)
    const dishGrad = ctx.createRadialGradient(side * -1, -1.5, 0.8, 0, 0.5, 5.8);
    dishGrad.addColorStop(0, '#f5feff');
    dishGrad.addColorStop(0.55, '#b8f3ff');
    dishGrad.addColorStop(1, '#77d7ff');
    ctx.fillStyle = dishGrad;
    ctx.beginPath();
    ctx.ellipse(yaw * 0.9, 0.5, 4.9, 5.1, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(38, 62, 160, 0.28)';
    ctx.lineWidth = 0.95;
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.beginPath();
    ctx.ellipse(side * -1.4 + yaw * 0.6, -1.7, 1.4, 2.0, side * -0.35, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBootDetails(ctx: CanvasRenderingContext2D, hx: number, hy: number, limb: LimbTarget, side: -1 | 1) {
  ctx.save();
  traceLegPath(ctx, hx, hy, limb, side);
  ctx.clip();

  const footX = limb.x + side * 1.6;
  const footY = limb.y + 1.6;

  // Plush deep-cobalt rounded rocket-boot shell (clean Xo-style dark feet!)
  ctx.fillStyle = bootGradient(ctx, footX, footY);
  ctx.beginPath();
  ctx.ellipse(footX, footY + 0.6, 11.8, 7.6, side * 0.06, 0, Math.PI * 2);
  ctx.fill();

  // Soft glossy boot toe highlight (no harsh sock stripe!)
  ctx.strokeStyle = 'rgba(150, 198, 255, 0.62)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(footX + side * 1.2, footY + 0.2, 4.6, Math.PI * 1.15, Math.PI * 1.76);
  ctx.stroke();
  ctx.restore();

  // Recessed glowing cyan sole repulsor nozzle (only lights up during charging / flight!)
  if (limb.glow > 0.12) {
    ctx.save();
    ctx.translate(limb.x + side * 0.4, limb.y + 5.2);
    ctx.rotate(limb.angle * 0.3 * DEG);
    ctx.fillStyle = '#162052';
    ctx.beginPath();
    ctx.ellipse(0, 0, 4.5, 2.0, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = limb.glow > 0.45 ? '#b6fdff' : '#5ee9ff';
    ctx.globalAlpha = Math.min(1, 0.4 + limb.glow * 0.6);
    ctx.beginPath();
    ctx.ellipse(0, 0, 3.2, 1.35, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawMittenDetails(ctx: CanvasRenderingContext2D, sx: number, sy: number, limb: LimbTarget, side: -1 | 1, showCrease: boolean) {
  const dx = limb.x - sx;
  const dy = limb.y - sy;
  const len = Math.max(1, Math.hypot(dx, dy));
  const ux = dx / len;
  const uy = dy / len;

  // Xo-style delicate overlap crease only where the arm folds over the torso
  if (showCrease) {
    ctx.save();
    ctx.strokeStyle = CREASE;
    ctx.lineWidth = 1.75;
    ctx.lineCap = 'round';
    const nx = -uy * (side === -1 ? -1 : 1);
    const ny = ux * (side === -1 ? -1 : 1);
    ctx.beginPath();
    ctx.moveTo(sx + nx * 4.8 + ux * 1.5, sy + ny * 4.8 + uy * 1.5);
    ctx.quadraticCurveTo(limb.cx + nx * 4.4, limb.cy + ny * 4.4, limb.x + nx * 4.0, limb.y + ny * 4.0);
    ctx.stroke();
    ctx.restore();
  }

  // Palm repulsor glow emitter (only shown when charging, flying, or waving open-palm!)
  if (limb.glow > 0.12) {
    ctx.save();
    ctx.translate(limb.x + ux * 1.6, limb.y + uy * 1.6);
    ctx.rotate(Math.atan2(uy, ux) + Math.PI / 2);

    ctx.fillStyle = '#162052';
    ctx.beginPath();
    ctx.arc(0, 1.2, 2.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = limb.glow > 0.45 ? '#c2fdff' : '#67efff';
    ctx.globalAlpha = Math.min(1, 0.45 + limb.glow * 0.55);
    ctx.beginPath();
    ctx.arc(0, 1.2, 1.75, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawChestCore(ctx: CanvasRenderingContext2D, pose: BearRigPose) {
  const y = pose.seated ? 54.8 : 55.6;
  const yaw = pose.faceYaw ?? 0;
  ctx.save();
  ctx.translate(48 + yaw * 5.2, y);
  ctx.scale(1 - Math.abs(yaw) * 0.16, 1);

  ctx.fillStyle = '#141c48';
  ctx.strokeStyle = 'rgba(134, 184, 255, 0.48)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.roundRect(-6.8, -3.0, 13.6, 6.0, 3.0);
  ctx.fill();
  ctx.stroke();

  if (pose.coreMode === 'offline') {
    const blink = Math.sin(pose.corePhase * 3.5) > 0.2 ? 0.9 : 0.2;
    ctx.fillStyle = `rgba(255, 166, 94, ${blink})`;
    ctx.beginPath();
    ctx.arc(0, 0, 1.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (pose.coreMode === 'thinking') {
    for (let i = -1; i <= 1; i++) {
      const wave = 0.42 + 0.58 * Math.sin(pose.corePhase * 2.2 - i * 1.1);
      ctx.fillStyle = `rgba(110, 246, 255, ${wave})`;
      ctx.beginPath();
      ctx.arc(i * 3.4, 0, 1.2 + wave * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pose.coreMode === 'ready') {
    const pulse = 0.82 + 0.18 * Math.sin(pose.corePhase * 2.4);
    ctx.fillStyle = `rgba(255, 224, 118, ${0.38 * pulse})`;
    ctx.beginPath();
    ctx.roundRect(-6.0, -2.3, 12.0, 4.6, 2.3);
    ctx.fill();
    ctx.fillStyle = '#fff5b8';
    ctx.beginPath();
    ctx.roundRect(-4.5, -1.35, 9.0, 2.7, 1.35);
    ctx.fill();
  } else {
    const overdrive = pose.coreMode === 'overdrive';
    const pulse = overdrive ? 0.88 + 0.12 * Math.sin(pose.corePhase * 4) : 0.72 + 0.28 * Math.sin(pose.corePhase);
    ctx.fillStyle = overdrive ? `rgba(120, 248, 255, ${0.44 * pulse})` : `rgba(92, 238, 255, ${0.26 * pulse})`;
    ctx.beginPath();
    ctx.roundRect(-5.9, -2.3, 11.8, 4.6, 2.3);
    ctx.fill();
    ctx.fillStyle = overdrive ? '#e8ffff' : '#7ef6ff';
    ctx.beginPath();
    ctx.roundRect(-4.5, -1.3, overdrive ? 9.0 : 6.4, 2.6, 1.3);
    ctx.fill();
    if (!overdrive) {
      ctx.fillStyle = '#c8fdff';
      ctx.beginPath();
      ctx.arc(3.8, 0, 1.15, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawVisorFace(ctx: CanvasRenderingContext2D, pose: BearRigPose) {
  const yaw = pose.faceYaw ?? 0;
  const absYaw = Math.abs(yaw);
  ctx.save();
  // True 3/4 perspective shift & gentle horizontal foreshortening across the curved helmet dome!
  ctx.translate(yaw * 5.4, 0);
  ctx.scale(1 - absYaw * 0.14, 1);
  traceVisorPath(ctx);
  ctx.fillStyle = visorGradient(ctx);
  ctx.fill();

  ctx.strokeStyle = 'rgba(134, 192, 255, 0.44)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  traceVisorPath(ctx);
  ctx.clip();

  // Soft curved glass glare
  ctx.save();
  ctx.translate(-9 + pose.headTilt * 0.12, -7.8);
  ctx.rotate(-0.4);
  ctx.fillStyle = 'rgba(210, 238, 255, 0.11)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 15, 4.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const gx = pose.lookX * 2.6;
  const gy = pose.lookY * 1.9;

  if (pose.blush > 0.05) {
    ctx.fillStyle = `rgba(255, 122, 160, ${0.6 * pose.blush})`;
    ctx.beginPath();
    ctx.ellipse(-14.0 + gx * 0.4, 6.6 + gy * 0.35, 3.7, 1.95, -0.08, 0, Math.PI * 2);
    ctx.ellipse(14.0 + gx * 0.4, 6.6 + gy * 0.35, 3.7, 1.95, 0.08, 0, Math.PI * 2);
    ctx.fill();
  }

  const eyeY = -0.3 + gy;
  const leftEyeX = -8.7 + gx;
  const rightEyeX = 8.7 + gx;

  const drawOpenEye = (ex: number, ey: number, rx: number, ry: number, tiltAngle = 0) => {
    const openScale = Math.max(0.1, 1 - pose.blink * 0.92);
    if (openScale < 0.24) {
      ctx.strokeStyle = '#75f7ff';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - rx * 0.95, ey + 0.5);
      ctx.quadraticCurveTo(ex, ey + 2.3, ex + rx * 0.95, ey + 0.5);
      ctx.stroke();
      return;
    }

    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(tiltAngle);
    ctx.fillStyle = 'rgba(84, 238, 255, 0.26)';
    ctx.beginPath();
    ctx.ellipse(0, 0, rx + 1.5, ry * openScale + 1.5, 0, 0, Math.PI * 2);
    ctx.fill();

    const eyeGrad = ctx.createLinearGradient(0, -ry, 0, ry);
    eyeGrad.addColorStop(0, '#b0fdff');
    eyeGrad.addColorStop(0.55, '#5cedff');
    eyeGrad.addColorStop(1, '#36c7ff');
    ctx.fillStyle = eyeGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry * openScale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (openScale > 0.48) {
      ctx.fillStyle = '#f6ffff';
      ctx.beginPath();
      ctx.ellipse(-rx * 0.28, -ry * 0.32 * openScale, rx * 0.35, rx * 0.35, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(rx * 0.28, ry * 0.26 * openScale, rx * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  const drawHappyArc = (ex: number, ey: number, width = 5.0, height = 3.6) => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(88, 240, 255, 0.34)';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(ex - width, ey + 1.5);
    ctx.quadraticCurveTo(ex, ey - height * 1.45, ex + width, ey + 1.5);
    ctx.stroke();
    ctx.strokeStyle = '#92faff';
    ctx.lineWidth = 2.65;
    ctx.beginPath();
    ctx.moveTo(ex - width, ey + 1.5);
    ctx.quadraticCurveTo(ex, ey - height * 1.45, ex + width, ey + 1.5);
    ctx.stroke();
    ctx.restore();
  };

  if (pose.eyeMode === 'happy') {
    drawHappyArc(leftEyeX, eyeY);
    drawHappyArc(rightEyeX, eyeY);
  } else if (pose.eyeMode === 'wink') {
    drawOpenEye(leftEyeX, eyeY, 4.9, 6.0, -0.06);
    drawHappyArc(rightEyeX, eyeY + 0.2, 4.8, 3.3);
  } else if (pose.eyeMode === 'surprised') {
    for (const ex of [leftEyeX, rightEyeX]) {
      ctx.save();
      ctx.translate(ex, eyeY - 0.3);
      ctx.fillStyle = 'rgba(88, 240, 255, 0.22)';
      ctx.beginPath();
      ctx.arc(0, 0, 5.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8ef9ff';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 4.6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#eaffff';
      ctx.beginPath();
      ctx.arc(0, 0, 1.75, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (pose.eyeMode === 'focused') {
    drawOpenEye(leftEyeX, eyeY, 4.7, 5.2, 0.08);
    drawOpenEye(rightEyeX, eyeY, 4.7, 5.2, -0.08);
    ctx.fillStyle = '#121b46';
    ctx.beginPath();
    ctx.moveTo(leftEyeX - 5.6, eyeY - 6.6);
    ctx.lineTo(leftEyeX + 6.0, eyeY - 2.9);
    ctx.lineTo(leftEyeX + 6.0, eyeY - 7.6);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(rightEyeX + 5.6, eyeY - 6.6);
    ctx.lineTo(rightEyeX - 6.0, eyeY - 2.9);
    ctx.lineTo(rightEyeX - 6.0, eyeY - 7.6);
    ctx.closePath();
    ctx.fill();
  } else if (pose.eyeMode === 'thinking') {
    drawOpenEye(leftEyeX, eyeY - 0.5, 4.8, 5.5, -0.04);
    drawOpenEye(rightEyeX, eyeY + 0.4, 4.4, 3.8, 0.08);
  } else if (pose.eyeMode === 'sleepy') {
    ctx.strokeStyle = '#75f7ff';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    for (const ex of [leftEyeX, rightEyeX]) {
      ctx.beginPath();
      ctx.moveTo(ex - 4.6, eyeY + 0.6);
      ctx.quadraticCurveTo(ex, eyeY + 3.2, ex + 4.6, eyeY + 0.6);
      ctx.stroke();
    }
  } else {
    drawOpenEye(leftEyeX, eyeY, 4.8, 5.8, -0.04);
    drawOpenEye(rightEyeX, eyeY, 4.8, 5.8, 0.04);
  }

  // Bear nose pip + luminous animated mouth
  const mx = gx * 0.72;
  const my = 5.9 + gy * 0.55;

  ctx.fillStyle = '#92f9ff';
  ctx.beginPath();
  ctx.ellipse(mx, my - 2.1, 2.0, 1.25, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(mx, my);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (pose.mouthMode === 'openHappy') {
    ctx.fillStyle = '#36c9ff';
    ctx.beginPath();
    ctx.moveTo(-4.8, -0.3);
    ctx.quadraticCurveTo(0, 1.4, 4.8, -0.3);
    ctx.bezierCurveTo(5.0, 5.4, -5.0, 5.4, -4.8, -0.3);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#9efbff';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#ff7d9f';
    ctx.beginPath();
    ctx.ellipse(0, 2.9, 2.75, 1.45, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (pose.mouthMode === 'surprised') {
    ctx.fillStyle = '#4de2ff';
    ctx.strokeStyle = '#b6fdff';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(0, 1.9, 2.4, 3.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (pose.mouthMode === 'thinking') {
    ctx.strokeStyle = '#7ef6ff';
    ctx.lineWidth = 1.85;
    ctx.beginPath();
    ctx.moveTo(-2.6, 1.4);
    ctx.quadraticCurveTo(0, 0.2, 3.2, 1.6);
    ctx.stroke();
  } else if (pose.mouthMode === 'determined' || pose.mouthMode === 'smirk') {
    ctx.strokeStyle = '#92f9ff';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-3.4, 0.8);
    ctx.quadraticCurveTo(0.8, 2.9, 4.2, -0.1);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#92f9ff';
    ctx.lineWidth = 1.85;
    ctx.beginPath();
    ctx.moveTo(-4.4, 0.5);
    ctx.quadraticCurveTo(-2.2, 3.0, 0, 0.9);
    ctx.quadraticCurveTo(2.2, 3.0, 4.4, 0.5);
    ctx.stroke();
  }
  ctx.restore();

  ctx.restore();
}

function drawHead(ctx: CanvasRenderingContext2D, pose: BearRigPose, inkPass: boolean) {
  const yaw = pose.faceYaw ?? 0;
  ctx.save();
  ctx.translate(48 + pose.headX, 34.2 + pose.headY);
  ctx.rotate(pose.headTilt * DEG);

  if (inkPass) {
    drawEar(ctx, -1, pose.leftEarAngle, pose.earPerk, yaw, true);
    drawEar(ctx, 1, pose.rightEarAngle, pose.earPerk, yaw, true);
    traceHeadPath(ctx);
    ctx.strokeStyle = INK;
    ctx.lineWidth = INK_WIDTH;
    ctx.lineJoin = 'round';
    ctx.stroke();
  } else {
    // Draw far ear behind head dome, near ear subtly forward for rich 3/4 depth!
    const farSide: -1 | 1 = yaw >= 0 ? 1 : -1;
    const nearSide: -1 | 1 = yaw >= 0 ? -1 : 1;
    drawEar(ctx, farSide, farSide === -1 ? pose.leftEarAngle : pose.rightEarAngle, pose.earPerk, yaw, false);
    drawEar(ctx, nearSide, nearSide === -1 ? pose.leftEarAngle : pose.rightEarAngle, pose.earPerk, yaw, false);

    traceHeadPath(ctx);
    ctx.fillStyle = bodyGradient(ctx, -22 - yaw * 6, -22, 24 - yaw * 6, 22);
    ctx.fill();

    ctx.save();
    traceHeadPath(ctx);
    ctx.clip();
    ctx.strokeStyle = 'rgba(26, 38, 114, 0.26)';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.arc(-4 - yaw * 4, -5, 25, 0.15, Math.PI * 0.65);
    ctx.stroke();

    // Sleek glossy ceramic highlight slides smoothly with the 3/4 dome turn
    ctx.strokeStyle = 'rgba(220, 240, 255, 0.8)';
    ctx.lineWidth = 2.15;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-18.0 + yaw * 2.5, -6.5);
    ctx.quadraticCurveTo(-13.5 + yaw * 2.5, -17.0, -1.5 + yaw * 2.5, -18.4);
    ctx.stroke();

    ctx.fillStyle = 'rgba(228, 244, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(3.8 + yaw * 2.5, -18.2, 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawVisorFace(ctx, pose);
  }
  ctx.restore();
}

/** Lush rounded cartoon plasma jet with soft outer bloom, hot core & trailing plasma bubble */
function drawPlasmaPlume(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  power: number,
  angleDeg: number,
  timeMs: number,
  seed: number
) {
  const flicker = 0.89 + Math.sin(timeMs / 40 - seed * 1.6) * 0.08 + Math.cos(timeMs / 25 + seed) * 0.03;
  const sway = Math.sin(timeMs / 56 + seed * 2.1) * 1.15;
  const length = (9 + 17 * power) * flicker;
  const alpha = Math.min(1, power * 2.6);

  ctx.save();
  ctx.translate(x, y - 3.5);
  ctx.rotate(angleDeg * DEG);

  // Soft outer luminous aura
  ctx.globalAlpha = alpha * 0.34;
  ctx.fillStyle = '#4ad8ff';
  ctx.beginPath();
  ctx.moveTo(-5.4, 0);
  ctx.bezierCurveTo(-7.0, length * 0.42, sway - 3.0, length * 0.88, sway, length * 1.12);
  ctx.bezierCurveTo(sway + 3.0, length * 0.88, 7.0, length * 0.42, 5.4, 0);
  ctx.closePath();
  ctx.fill();

  // Main plump cartoon plasma teardrop
  ctx.globalAlpha = alpha;
  const grad = ctx.createLinearGradient(0, 0, 0, length);
  grad.addColorStop(0, '#c0fdff');
  grad.addColorStop(0.45, '#52d6ff');
  grad.addColorStop(1, 'rgba(60, 195, 255, 0.25)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-4.0, 0);
  ctx.bezierCurveTo(-5.3, length * 0.38, sway - 2.2, length * 0.84, sway, length);
  ctx.bezierCurveTo(sway + 2.2, length * 0.84, 5.3, length * 0.38, 4.0, 0);
  ctx.closePath();
  ctx.fill();

  // White-hot rounded inner flame core
  ctx.fillStyle = '#f2ffff';
  ctx.beginPath();
  ctx.ellipse(sway * 0.14, length * 0.24, 1.9, length * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();

  // Floating plasma spark bubble
  const sparkPhase = ((timeMs / 200 + seed * 0.37) % 1);
  ctx.globalAlpha = alpha * (1 - sparkPhase) * 0.85;
  ctx.fillStyle = '#c4fcff';
  ctx.beginPath();
  ctx.arc(sway * (0.4 + sparkPhase * 0.5), length * (0.58 + sparkPhase * 0.55), 1.35 * (1 - sparkPhase * 0.45), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawSmokePuffs(ctx: CanvasRenderingContext2D, elapsed: number) {
  if (elapsed >= 420) return;
  const p = elapsed / 420;
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const px = 21 + i * 17 + (i - 1.5) * p * 6;
    const py = 74 + (i % 2) * 6 + p * 12;
    const r = 2.8 + p * 4.2;
    ctx.fillStyle = '#b4c4e2';
    ctx.globalAlpha = 0.62 * (1 - p);
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dce6f8';
    ctx.globalAlpha = 0.45 * (1 - p);
    ctx.beginPath();
    ctx.arc(px - r * 0.25, py - r * 0.25, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Curved cartoon mitten wrapping cleanly from behind a card edge onto its face */
function drawPeekMitten(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  orientation: 'top' | 'side',
  sideSign: -1 | 1,
  scale: number
) {
  if (scale <= 0.02) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (orientation === 'top') {
    ctx.rotate(sideSign * 8 * DEG);
    // Soft contact shadow cast onto the card surface below the mitten
    ctx.fillStyle = 'rgba(12, 18, 48, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 3.0, 7.2, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Plump curved mitten wrapping over top card edge (y=64)
    ctx.fillStyle = bodyGradient(ctx, -7, -6, 7, 6);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-6.8, -1.6);
    ctx.bezierCurveTo(-7.2, -5.4, 7.2, -5.4, 6.8, -1.6);
    ctx.bezierCurveTo(7.4, 3.6, 4.2, 6.2, 0, 6.2);
    ctx.bezierCurveTo(-4.2, 6.2, -7.4, 3.6, -6.8, -1.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle soft finger-pad/knuckle highlight (clean back-of-mitten, no orb dot!)
    ctx.strokeStyle = 'rgba(218, 238, 255, 0.72)';
    ctx.lineWidth = 1.45;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-3.4, -1.6);
    ctx.quadraticCurveTo(0, -3.2, 3.4, -1.6);
    ctx.stroke();

    // Delicate mitten thumb crease
    ctx.strokeStyle = 'rgba(25, 34, 82, 0.35)';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(sideSign * -2.2, 2.2);
    ctx.lineTo(sideSign * -2.2, 4.4);
    ctx.stroke();
  } else {
    // Side-edge gripping mitten: merges smoothly from behind the vertical card edge (x=54)
    // and curls forward onto the card face (x=54..61.8), like grabbing a doorframe!
    ctx.rotate(sideSign * 6 * DEG);
    // Contact shadow onto card face
    ctx.fillStyle = 'rgba(12, 18, 48, 0.28)';
    ctx.beginPath();
    ctx.ellipse(2.6, 1.4, 5.2, 6.0, 0, 0, Math.PI * 2);
    ctx.fill();

    // Smooth curved gripping mitten hugging the vertical edge
    ctx.fillStyle = bodyGradient(ctx, -4, -6, 8, 6);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-1.8, -5.8);
    ctx.bezierCurveTo(4.2, -6.4, 7.8, -3.6, 7.8, 0);
    ctx.bezierCurveTo(7.8, 3.6, 4.2, 6.4, -1.8, 5.8);
    ctx.bezierCurveTo(-3.6, 3.2, -3.6, -3.2, -1.8, -5.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Clean ceramic top highlight on the back of the gripping mitten
    ctx.strokeStyle = 'rgba(218, 238, 255, 0.72)';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(1.2, -3.4);
    ctx.quadraticCurveTo(4.2, -2.4, 4.6, 0.2);
    ctx.stroke();

    // Subtle thumb-grip line on the inner edge of the mitten
    ctx.strokeStyle = 'rgba(25, 34, 82, 0.36)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(3.4, sideSign * 1.8);
    ctx.lineTo(5.6, sideSign * 1.8);
    ctx.stroke();
  }

  ctx.restore();
}

function drawPeekBear(ctx: CanvasRenderingContext2D, pose: BearRigPose) {
  const peek = pose.peek!;
  const isTop = peek.edge === 'top';
  const headOut = peek.headOut;
  const pawGrip = peek.pawGrip;

  ctx.save();
  if (peek.edge === 'right') {
    ctx.translate(96, 0);
    ctx.scale(-1, 1);
  }

  // 1. Clipped region strictly BEHIND the card edge:
  // Top edge y = 64 -> clip y <= 64 (pixel(49, 70).alpha === 0)
  // Left edge x = 54 -> clip x <= 54 (pixel(57, 52).alpha === 0)
  ctx.save();
  ctx.beginPath();
  if (isTop) {
    ctx.rect(-20, -20, 136, 84);
  } else {
    ctx.rect(-20, -20, 74, 136);
  }
  ctx.clip();

  if (headOut > 0.01) {
    ctx.save();
    if (isTop) {
      const riseY = (1 - headOut) * 44;
      ctx.translate(0, 10 + riseY);
      ctx.save();
      traceTorsoPath(ctx, true);
      ctx.strokeStyle = INK;
      ctx.lineWidth = INK_WIDTH;
      ctx.stroke();
      drawHead(ctx, pose, true);
      ctx.restore();

      traceTorsoPath(ctx, true);
      ctx.fillStyle = bodyGradient(ctx);
      ctx.fill();
      drawChestCore(ctx, pose);
      drawHead(ctx, pose, false);
    } else {
      // Natural cartoon doorframe-peek: body leans smoothly out from BEHIND x = 54
      // so the curved shoulder + hint of belly/core tuck neatly behind the card edge
      // (no floating disconnected lump) and connect naturally to the gripping paws!
      const slideX = (1 - headOut) * 38;
      const sidePose: BearRigPose = {
        ...pose,
        faceYaw: -0.25 * headOut,
      };
      ctx.translate(54, 56);
      ctx.rotate(-22 * headOut * DEG);
      ctx.scale(0.86, 0.86);
      ctx.translate(-58 + slideX, -42);

      // Connected gripping arm stubs leading straight into the card edge paws
      const traceShoulderSweep = () => {
        ctx.beginPath();
        // Smooth torso + shoulder silhouette curving naturally back behind the card edge
        ctx.moveTo(31.5, 48.5);
        ctx.bezierCurveTo(38, 45.5, 62, 46.0, 68, 50.5);
        ctx.bezierCurveTo(73, 56.5, 73, 74, 65, 81);
        ctx.bezierCurveTo(54, 83.5, 42, 81.5, 36.5, 75.5);
        ctx.bezierCurveTo(30.5, 69, 27.5, 56, 31.5, 48.5);
        ctx.closePath();
      };

      // Unified outer ink pass
      ctx.save();
      traceShoulderSweep();
      ctx.strokeStyle = INK;
      ctx.lineWidth = INK_WIDTH;
      ctx.lineJoin = 'round';
      ctx.stroke();
      drawHead(ctx, sidePose, true);
      ctx.restore();

      // Unified cobalt interior fill
      traceShoulderSweep();
      ctx.fillStyle = bodyGradient(ctx);
      ctx.fill();

      // Soft chin shadow + subtle edge of porcelain belly & chest core peeking from behind card
      ctx.save();
      traceShoulderSweep();
      ctx.clip();
      ctx.fillStyle = 'rgba(24, 34, 108, 0.24)';
      ctx.beginPath();
      ctx.ellipse(48, 51, 19, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = bellyGradient(ctx);
      ctx.beginPath();
      ctx.ellipse(51, 68.5, 10.5, 8.2, 0, 0, Math.PI * 2);
      ctx.fill();
      drawChestCore(ctx, sidePose);
      ctx.restore();

      drawHead(ctx, sidePose, false);
    }
    ctx.restore();
  }
  ctx.restore();

  // 2. Unclipped curved gripping mittens wrapping cleanly OVER the card edge!
  // Verified pixel contacts: Top (34, 67) & (63, 67); Left (57, 38) & (57, 66).
  if (isTop) {
    drawPeekMitten(ctx, 34, 65.5, 'top', -1, pawGrip);
    drawPeekMitten(ctx, 63, 65.5, 'top', 1, pawGrip);
  } else {
    drawPeekMitten(ctx, 54.0, 38, 'side', -1, pawGrip);
    drawPeekMitten(ctx, 54.0, 66, 'side', 1, pawGrip);
  }

  ctx.restore();
}

function drawFeedbackVFX(ctx: CanvasRenderingContext2D, effects: RenderEffects) {
  const { thinking, lightbulb, burst, reduced, elapsed, readyTime } = effects;

  if (thinking) {
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const phase = reduced ? 1 : 0.62 + 0.38 * Math.sin(elapsed / 155 - i * 0.95);
      const x = 80 + i * 5.2;
      const y = 20 - phase * 3.4 - i * 2.4;
      ctx.fillStyle = `rgba(110, 232, 255, ${0.28 * phase})`;
      ctx.beginPath();
      ctx.arc(x, y, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(148, 246, 255, ${0.45 + 0.55 * phase})`;
      ctx.beginPath();
      ctx.arc(x, y, 1.75, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (lightbulb) {
    ctx.save();
    const rise = reduced ? 1 : Math.min(1, readyTime / 185);
    const settle = 1 - (1 - rise) ** 3;
    const pulse = reduced ? 1 : 0.94 + 0.06 * Math.sin(readyTime / 160);
    ctx.globalAlpha = settle;
    ctx.translate(48, -8 + (1 - settle) * 6);
    ctx.scale((0.84 + 0.16 * settle) * pulse, (0.84 + 0.16 * settle) * pulse);

    ctx.fillStyle = 'rgba(255, 224, 118, 0.28)';
    ctx.beginPath();
    ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffe27a';
    ctx.strokeStyle = '#9e621c';
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.arc(0, 0, 6.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fff9d8';
    ctx.beginPath();
    ctx.ellipse(-2.0, -2.0, 1.9, 1.3, -0.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e5a446';
    ctx.beginPath();
    ctx.roundRect(-2.8, 5.2, 5.6, 3.5, 1.2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#ffd96e';
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const [rx, ry] of [[-11.5, 0], [-8.4, -8.4], [0, -11.5], [8.4, -8.4], [11.5, 0]]) {
      ctx.moveTo(rx * 0.78, ry * 0.78);
      ctx.lineTo(rx, ry);
    }
    ctx.stroke();
    ctx.restore();
  }

  if (burst && !reduced) {
    ctx.save();
    const sparkle = (x: number, y: number, r: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.quadraticCurveTo(x + 1.1, y - 1.1, x + r, y);
      ctx.quadraticCurveTo(x + 1.1, y + 1.1, x, y + r);
      ctx.quadraticCurveTo(x - 1.1, y + 1.1, x - r, y);
      ctx.quadraticCurveTo(x - 1.1, y - 1.1, x, y - r);
      ctx.fill();
    };
    const r1 = 5.2 + Math.sin(elapsed / 75) * 1.7;
    const r2 = 3.2 + Math.cos(elapsed / 90) * 1.1;
    sparkle(86, 10, r1, '#ffd466');
    sparkle(12, 16, r2, '#7ef6ff');
    ctx.restore();
  }
}

function drawSpeedLines(ctx: CanvasRenderingContext2D, pose: BearRigPose, timeMs: number) {
  if (pose.speedLines < 0.12) return;
  const yaw = pose.faceYaw;
  const dir = yaw >= 0 ? 1 : -1;
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const phase = ((timeMs / 240 + i * 0.37) % 1);
    const alpha = Math.sin(phase * Math.PI) * pose.speedLines * 0.42;
    const len = 10 + (i % 2) * 5;
    const startX = 48 - dir * (16 + i * 6 + phase * 18);
    const y = 22 + i * 24 + Math.sin(timeMs / 180 + i) * 1.5;
    ctx.strokeStyle = `rgba(148, 232, 255, ${alpha})`;
    ctx.lineWidth = 1.55 - i * 0.2;
    ctx.beginPath();
    ctx.moveTo(startX, y);
    ctx.lineTo(startX - dir * len, y + 2.5);
    ctx.stroke();
  }
  ctx.restore();
}

function transformBodyPoint(pose: BearRigPose, lx: number, ly: number): [number, number] {
  const rad = pose.bodyTilt * DEG;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const sx = (lx - 48) * pose.squashX;
  const sy = (ly - 70) * pose.squashY;
  return [
    48 + pose.bodyX + sx * cos - sy * sin,
    70 + pose.bodyY + sx * sin + sy * cos,
  ];
}

export function renderMechanicalBear(
  ctx: CanvasRenderingContext2D,
  pose: BearRigPose,
  effects: RenderEffects
): [number, number][] {
  if (pose.peek) {
    drawPeekBear(ctx, pose);
    drawFeedbackVFX(ctx, effects);
    return [];
  }

  // 1. Free-fall power-cut smoke puffs
  if (effects.smoke && !effects.reduced) {
    drawSmokePuffs(ctx, effects.elapsed);
  }

  // 2. Subtle cartoon aero wind-rush speed lines during fast 3/4 cruise
  if (!effects.reduced && pose.speedLines > 0.12) {
    drawSpeedLines(ctx, pose, effects.timestamp);
  }

  // 3. Organic squash-and-stretch character pass around seat anchor (48, 70)
  ctx.save();
  ctx.translate(48 + pose.bodyX, 70 + pose.bodyY);
  ctx.rotate(pose.bodyTilt * DEG);
  ctx.scale(pose.squashX, pose.squashY);
  ctx.translate(-48, -70);

  const lShoulderX = 33.5;
  const rShoulderX = 62.5;
  const shoulderY = 54.0;
  const lHipX = 40.0;
  const rHipX = 56.0;
  const hipY = pose.seated ? 67.2 : 70.5;
  const yaw = pose.faceYaw ?? 0;

  // Limb-locked Plasma Thruster Plumes (drawn in exact body space right behind cuffs & boots!)
  const plumeSamples: [number, number][] = [];
  if (effects.power > 0.01) {
    const p = Math.min(1, effects.power);
    const armNozzle = (sx: number, sy: number, limb: LimbTarget, fallbackAngle: number): [number, number, number] => {
      const dx = limb.x - sx;
      const dy = limb.y - sy;
      const len = Math.max(1, Math.hypot(dx, dy));
      const nx = limb.x + (dx / len) * 2.2;
      const ny = limb.y + (dy / len) * 2.2;
      // In 3/4 cruise, angle plasma jets smoothly backward into the slipstream!
      const slipAngle = pose.hovering
        ? fallbackAngle * 0.35
        : fallbackAngle * (1 - Math.abs(yaw) * 0.45) + yaw * 26 + effects.tilt * 0.45;
      return [nx, ny, slipAngle];
    };
    const bootNozzle = (limb: LimbTarget, side: -1 | 1, fallbackAngle: number): [number, number, number] => {
      const nx = limb.x + side * 0.4;
      const ny = limb.y + 5.2;
      const slipAngle = pose.hovering
        ? fallbackAngle * 0.35
        : fallbackAngle * (1 - Math.abs(yaw) * 0.3) + yaw * 24 + effects.tilt * 0.35;
      return [nx, ny, slipAngle];
    };

    const nozzles: [number, number, number][] = [
      armNozzle(lShoulderX, shoulderY, pose.leftArm, 14),
      armNozzle(rShoulderX, shoulderY, pose.rightArm, -14),
      bootNozzle(pose.leftLeg, -1, 8),
      bootNozzle(pose.rightLeg, 1, -8),
    ];
    nozzles.forEach(([nx, ny, angle], index) => {
      drawPlasmaPlume(ctx, nx, ny, p, angle, effects.timestamp, index);
      // Sample point ~5.5px down the flame core in 96x96 canvas coords for runtime checks
      const rad = angle * DEG;
      const sx = nx - Math.sin(rad) * 5.5;
      const sy = ny - 3.5 + Math.cos(rad) * 5.5;
      plumeSamples.push(transformBodyPoint(pose, sx, sy));
    });
  } else if (pose.nozzleFlare > 0.1 && !effects.reduced) {
    // Cute mini boot micro-thrusters for celebratory vault hop!
    const p = Math.min(0.65, pose.nozzleFlare * 0.65);
    drawPlasmaPlume(ctx, pose.leftLeg.x - 0.4, pose.leftLeg.y + 5.2, p, 8, effects.timestamp, 2);
    drawPlasmaPlume(ctx, pose.rightLeg.x + 0.4, pose.rightLeg.y + 5.2, p, -8, effects.timestamp, 3);
  }

  // PASS 1: UNIFIED OUTER INK SILHOUETTE
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = INK_WIDTH;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  drawAeroPack(ctx, pose.packLift, yaw, true);
  traceLegPath(ctx, lHipX, hipY, pose.leftLeg, -1);
  ctx.stroke();
  traceLegPath(ctx, rHipX, hipY, pose.rightLeg, 1);
  ctx.stroke();

  if (!pose.leftArmFront) {
    traceArmPath(ctx, lShoulderX, shoulderY, pose.leftArm, -1);
    ctx.stroke();
  }
  if (!pose.rightArmFront) {
    traceArmPath(ctx, rShoulderX, shoulderY, pose.rightArm, 1);
    ctx.stroke();
  }

  traceTorsoPath(ctx, pose.seated);
  ctx.stroke();

  if (pose.leftArmFront) {
    traceArmPath(ctx, lShoulderX, shoulderY, pose.leftArm, -1);
    ctx.stroke();
  }
  if (pose.rightArmFront) {
    traceArmPath(ctx, rShoulderX, shoulderY, pose.rightArm, 1);
    ctx.stroke();
  }

  drawHead(ctx, pose, true);
  ctx.restore();

  // PASS 2: UNIFIED INTERIOR COBALT FILLS (seamless hand-drawn body!)
  drawAeroPack(ctx, pose.packLift, yaw, false);

  const fillGrad = bodyGradient(ctx, 24 - yaw * 6, 10, 74 - yaw * 6, 84);

  traceLegPath(ctx, lHipX, hipY, pose.leftLeg, -1);
  ctx.fillStyle = fillGrad;
  ctx.fill();
  drawBootDetails(ctx, lHipX, hipY, pose.leftLeg, -1);

  traceLegPath(ctx, rHipX, hipY, pose.rightLeg, 1);
  ctx.fillStyle = fillGrad;
  ctx.fill();
  drawBootDetails(ctx, rHipX, hipY, pose.rightLeg, 1);

  if (!pose.leftArmFront) {
    traceArmPath(ctx, lShoulderX, shoulderY, pose.leftArm, -1);
    ctx.fillStyle = fillGrad;
    ctx.fill();
    drawMittenDetails(ctx, lShoulderX, shoulderY, pose.leftArm, -1, false);
  }
  if (!pose.rightArmFront) {
    traceArmPath(ctx, rShoulderX, shoulderY, pose.rightArm, 1);
    ctx.fillStyle = fillGrad;
    ctx.fill();
    drawMittenDetails(ctx, rShoulderX, shoulderY, pose.rightArm, 1, false);
  }

  // Torso fill + soft cel-shading
  traceTorsoPath(ctx, pose.seated);
  ctx.fillStyle = fillGrad;
  ctx.fill();

  ctx.save();
  traceTorsoPath(ctx, pose.seated);
  ctx.clip();
  ctx.fillStyle = 'rgba(24, 34, 108, 0.24)';
  ctx.beginPath();
  ctx.ellipse(48 + pose.headX * 0.6, 51.2 + pose.headY * 0.5, 19.5, 5.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(22, 33, 102, 0.16)';
  ctx.beginPath();
  ctx.ellipse(61 - yaw * 6, 65.5, 12, 16, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Porcelain ice-white rounded belly panel (shifts smoothly with 3/4 yaw!)
  const bellyY = pose.seated ? 64.2 : 66.2;
  const bellyRy = pose.seated ? 5.9 : 7.8;
  ctx.fillStyle = bellyGradient(ctx);
  ctx.beginPath();
  ctx.ellipse(48 + yaw * 5.4, bellyY, 10.8 * (1 - Math.abs(yaw) * 0.16), bellyRy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(46, 70, 175, 0.22)';
  ctx.lineWidth = 0.95;
  ctx.stroke();

  // Live glowing chest telemetry core
  drawChestCore(ctx, pose);

  // Head + Ears + Curved OLED Visor
  drawHead(ctx, pose, false);

  // Front-overlapping mittens with delicate Xo-style crease
  if (pose.leftArmFront) {
    traceArmPath(ctx, lShoulderX, shoulderY, pose.leftArm, -1);
    ctx.fillStyle = fillGrad;
    ctx.fill();
    drawMittenDetails(ctx, lShoulderX, shoulderY, pose.leftArm, -1, true);
  }
  if (pose.rightArmFront) {
    traceArmPath(ctx, rShoulderX, shoulderY, pose.rightArm, 1);
    ctx.fillStyle = fillGrad;
    ctx.fill();
    drawMittenDetails(ctx, rShoulderX, shoulderY, pose.rightArm, 1, true);
  }

  ctx.restore();

  // 4. Interactive VFX overlays
  drawFeedbackVFX(ctx, effects);
  return plumeSamples;
}
