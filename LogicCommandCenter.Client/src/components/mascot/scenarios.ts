import type {
  AnchorBox,
  MascotClipMask,
  MascotScenario,
  MascotScenarioId,
  ScenarioContext,
  ScenarioController,
} from './types';

const TOP_NAV_CLEARANCE = 84;
const CARD_MIN_WIDTH = 100;
const CARD_MIN_HEIGHT = 72;

function clamp(value: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.max(min, Math.min(max, value));
}

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function buildCardClipMask(anchor: AnchorBox): MascotClipMask {
  const inset = 1;
  const l = Math.round(anchor.left + inset);
  const t = Math.round(anchor.top + inset);
  const r = Math.round(anchor.right - inset);
  const b = Math.round(anchor.bottom - inset);
  return {
    anchorElement: anchor.element,
    clipPath: `polygon(evenodd, 0px 0px, 100vw 0px, 100vw 100vh, 0px 100vh, 0px 0px, ${l}px ${t}px, ${l}px ${b}px, ${r}px ${b}px, ${r}px ${t}px, ${l}px ${t}px)`,
  };
}

function getPerchableCards(ctx: ScenarioContext): AnchorBox[] {
  return ctx.cardAnchors.filter(
    (card) =>
      card.width >= CARD_MIN_WIDTH &&
      card.height >= CARD_MIN_HEIGHT &&
      card.top >= TOP_NAV_CLEARANCE &&
      card.top <= ctx.viewportHeight - 96 &&
      card.right > 60 &&
      card.left < ctx.viewportWidth - 60,
  );
}

type PeekEdge = 'left' | 'right' | 'top';

function getPeekEdges(card: AnchorBox, ctx: ScenarioContext): PeekEdge[] {
  const edges: PeekEdge[] = [];
  const clearance = ctx.mascotSize * 0.65;
  if (card.width >= ctx.mascotSize * 0.85 && card.height >= ctx.mascotSize * 0.85) {
    if (card.left >= clearance + 12 && card.top + card.height / 2 > TOP_NAV_CLEARANCE) {
      edges.push('left');
    }
    if (ctx.viewportWidth - card.right >= clearance + 12 && card.top + card.height / 2 > TOP_NAV_CLEARANCE) {
      edges.push('right');
    }
    if (card.top >= TOP_NAV_CLEARANCE + clearance * 0.7 && card.width >= ctx.mascotSize + 40) {
      edges.push('top');
    }
  }
  return edges;
}

function getPeekGeometry(
  card: AnchorBox,
  edge: PeekEdge,
  size: number,
): { hiddenX: number; hiddenY: number; peekX: number; peekY: number; rotate: number } {
  const cornerMargin = 26;
  if (edge === 'left') {
    const minY = card.top + cornerMargin;
    const maxY = Math.max(minY, card.bottom - size - cornerMargin);
    const y = clamp(card.top + card.height * 0.35 - size / 2, minY, maxY);
    return {
      hiddenX: card.left + 8,
      hiddenY: y,
      peekX: card.left - size * 0.52,
      peekY: y,
      rotate: -22,
    };
  }
  if (edge === 'right') {
    const minY = card.top + cornerMargin;
    const maxY = Math.max(minY, card.bottom - size - cornerMargin);
    const y = clamp(card.top + card.height * 0.35 - size / 2, minY, maxY);
    return {
      hiddenX: card.right - size - 8,
      hiddenY: y,
      peekX: card.right - size * 0.48,
      peekY: y,
      rotate: 22,
    };
  }
  const minX = card.left + cornerMargin;
  const maxX = Math.max(minX, card.right - size - cornerMargin);
  const x = clamp(card.left + card.width * 0.5 - size / 2, minX, maxX);
  return {
    hiddenX: x,
    hiddenY: card.top + 8,
    peekX: x,
    peekY: card.top - size * 0.52,
    rotate: 0,
  };
}

function getAdjacentCardPairs(ctx: ScenarioContext): Array<[AnchorBox, AnchorBox]> {
  const cards = getPerchableCards(ctx);
  const pairs: Array<[AnchorBox, AnchorBox]> = [];
  for (let i = 0; i < cards.length; i += 1) {
    for (let j = i + 1; j < cards.length; j += 1) {
      const a = cards[i];
      const b = cards[j];
      const verticalDiff = Math.abs(a.top - b.top);
      const centerA = a.left + a.width / 2;
      const centerB = b.left + b.width / 2;
      const centerDist = Math.abs(centerA - centerB);
      if (verticalDiff <= 90 && centerDist >= 120 && centerDist <= 560) {
        pairs.push(centerA < centerB ? [a, b] : [b, a]);
      }
    }
  }
  return pairs;
}

function getHeadingHoverTargets(
  ctx: ScenarioContext,
): Array<{ heading: AnchorBox; hoverX: number; hoverY: number; spawnFromLeft: boolean }> {
  const results: Array<{ heading: AnchorBox; hoverX: number; hoverY: number; spawnFromLeft: boolean }> = [];
  for (const heading of ctx.headingAnchors) {
    if (heading.top < TOP_NAV_CLEARANCE + 8 || heading.bottom > ctx.viewportHeight - 120) {
      continue;
    }
    const spaceRight = ctx.viewportWidth - heading.right;
    const spaceLeft = heading.left;
    const hoverY = clamp(heading.top - ctx.mascotSize * 0.25, TOP_NAV_CLEARANCE + 4, ctx.viewportHeight - ctx.mascotSize - 24);
    if (spaceRight >= ctx.mascotSize + 24) {
      results.push({
        heading,
        hoverX: Math.min(heading.right + 16, ctx.viewportWidth - ctx.mascotSize - 16),
        hoverY,
        spawnFromLeft: false,
      });
    } else if (spaceLeft >= ctx.mascotSize + 24) {
      results.push({
        heading,
        hoverX: Math.max(16, heading.left - ctx.mascotSize - 16),
        hoverY,
        spawnFromLeft: true,
      });
    }
  }
  return results;
}

async function runCardPeek(
  card: AnchorBox,
  edge: PeekEdge,
  holdMs: number,
  ctx: ScenarioContext,
  ctrl: ScenarioController,
): Promise<boolean> {
  const geom = getPeekGeometry(card, edge, ctx.mascotSize);
  ctrl.setClipMask(buildCardClipMask(card));
  ctrl.setAnchorAttachment(card.element);
  ctrl.setPosition({ x: geom.hiddenX, y: geom.hiddenY, rotate: geom.rotate, scale: 1, opacity: 1 });
  ctrl.setPose({
    expression: 'idle',
    armPose: 'seatedGrip',
    legPose: 'dangling',
    thrusterMode: 'off',
    thrusterIntensity: 0,
    bankAngle: 0,
    headTilt: 0,
  });
  ctrl.setVisible(true);

  if (!(await ctrl.moveTo({ x: geom.peekX, y: geom.peekY }, { duration: 0.42, ease: [0.22, 1, 0.36, 1] }))) {
    return false;
  }

  ctrl.setPose({ headTilt: edge === 'left' ? -6 : 6 });
  if (!(await ctrl.wait(holdMs * 0.48))) return false;
  ctrl.setPose({ headTilt: edge === 'left' ? 5 : -5 });
  if (!(await ctrl.wait(holdMs * 0.52))) return false;
  ctrl.setPose({ headTilt: 0 });

  if (!(await ctrl.moveTo({ x: geom.hiddenX, y: geom.hiddenY }, { duration: 0.36, ease: 'easeIn' }))) {
    return false;
  }

  ctrl.setVisible(false);
  ctrl.setClipMask(null);
  ctrl.setAnchorAttachment(null);
  return true;
}

export const MASCOT_SCENARIOS: MascotScenario[] = [
  {
    id: 'thruster_fly_perch',
    label: 'Thruster Fly & Perch',
    weight: 3,
    isEligible: (ctx) => getPerchableCards(ctx).length > 0,
    run: async (ctx, ctrl) => {
      const card = pickRandom(getPerchableCards(ctx));
      const size = ctx.mascotSize;
      const perchX = clamp(
        card.left + card.width * randomBetween(0.28, 0.72) - size / 2,
        Math.max(16, card.left + 20),
        Math.min(ctx.viewportWidth - size - 16, card.right - size - 20),
      );
      const perchY = card.top - ctx.seatOffsetY + 1;
      const fromLeft = perchX < ctx.viewportWidth / 2;
      const spawnX = fromLeft ? -size - 48 : ctx.viewportWidth + 48;
      const spawnY = Math.max(36, perchY - randomBetween(110, 180));

      ctrl.setClipMask(null);
      ctrl.setAnchorAttachment(null);
      ctrl.setPosition({ x: spawnX, y: spawnY, rotate: fromLeft ? 10 : -10, scale: 1, opacity: 1 });
      ctrl.setPose({
        expression: 'flight',
        armPose: 'flight',
        legPose: 'flight',
        thrusterMode: 'flight',
        thrusterIntensity: 1,
        bankAngle: fromLeft ? 10 : -10,
        headTilt: 0,
      });
      ctrl.setVisible(true);

      if (!(await ctrl.arcTo({ x: spawnX, y: spawnY }, { x: perchX, y: perchY }, -90, { duration: 0.72, ease: [0.22, 1, 0.36, 1] }))) {
        return;
      }

      ctrl.setAnchorAttachment(card.element);
      ctrl.setPose({
        expression: 'idle',
        armPose: 'seatedGrip',
        legPose: 'dangling',
        thrusterMode: 'off',
        thrusterIntensity: 0,
        bankAngle: 0,
        headTilt: 0,
      });
      if (!(await ctrl.moveTo({ rotate: 0 }, { duration: 0.16, ease: 'easeOut' }))) return;

      const perchDuration = randomBetween(3000, 4000);
      if (!(await ctrl.wait(perchDuration * 0.32))) return;
      ctrl.setPose({ headTilt: -8 });
      if (!(await ctrl.wait(perchDuration * 0.34))) return;
      ctrl.setPose({ headTilt: 7 });
      if (!(await ctrl.wait(perchDuration * 0.34))) return;
      ctrl.setPose({ headTilt: 0 });

      ctrl.setAnchorAttachment(null);
      const exitRight = perchX >= ctx.viewportWidth * 0.45;
      const exitX = exitRight ? ctx.viewportWidth + size + 48 : -size - 48;
      ctrl.setPose({
        expression: 'flight',
        armPose: 'flight',
        legPose: 'flight',
        thrusterMode: 'flight',
        thrusterIntensity: 1,
        bankAngle: exitRight ? 12 : -12,
        headTilt: 0,
      });
      await ctrl.arcTo({ x: perchX, y: perchY }, { x: exitX, y: -size - 70 }, -60, {
        duration: 0.65,
        ease: [0.4, 0, 1, 1],
      });
      if (!ctrl.isCancelled()) {
        ctrl.setVisible(false);
        ctrl.setPose({ thrusterMode: 'off', thrusterIntensity: 0, bankAngle: 0 });
      }
    },
  },

  {
    id: 'card_edge_peek',
    label: 'Card Edge Peek',
    weight: 3,
    isEligible: (ctx) => ctx.cardAnchors.some((card) => getPeekEdges(card, ctx).length > 0),
    run: async (ctx, ctrl) => {
      const candidates = ctx.cardAnchors
        .map((card) => ({ card, edges: getPeekEdges(card, ctx) }))
        .filter((item) => item.edges.length > 0);
      if (!candidates.length) return;
      const chosen = pickRandom(candidates);
      const edge = pickRandom(chosen.edges);
      await runCardPeek(chosen.card, edge, 2500, ctx, ctrl);
    },
  },

  {
    id: 'vanish_and_reappear',
    label: 'Vanish & Reappear',
    weight: 2,
    isEligible: (ctx) => ctx.cardAnchors.some((card) => getPeekEdges(card, ctx).length > 0),
    run: async (ctx, ctrl) => {
      const candidates = ctx.cardAnchors
        .map((card) => ({ card, edges: getPeekEdges(card, ctx) }))
        .filter((item) => item.edges.length > 0);
      if (!candidates.length) return;

      const first = pickRandom(candidates);
      const secondPool = candidates.filter((item) => item.card.element !== first.card.element);
      const second = secondPool.length > 0 ? pickRandom(secondPool) : first;

      // Step 1: Duck quickly behind Card A
      const edgeA = pickRandom(first.edges);
      const geomA = getPeekGeometry(first.card, edgeA, ctx.mascotSize);
      ctrl.setClipMask(buildCardClipMask(first.card));
      ctrl.setAnchorAttachment(first.card.element);
      ctrl.setPosition({ x: geomA.peekX, y: geomA.peekY, rotate: geomA.rotate, scale: 1, opacity: 1 });
      ctrl.setPose({
        expression: 'idle',
        armPose: 'seatedGrip',
        legPose: 'dangling',
        thrusterMode: 'off',
        thrusterIntensity: 0,
        bankAngle: 0,
        headTilt: 0,
      });
      ctrl.setVisible(true);

      if (!(await ctrl.wait(700))) return;
      if (!(await ctrl.moveTo({ x: geomA.hiddenX, y: geomA.hiddenY }, { duration: 0.34, ease: 'easeIn' }))) {
        return;
      }

      // Step 2: Completely vanish for 2-3.5s
      ctrl.setVisible(false);
      ctrl.setClipMask(null);
      ctrl.setAnchorAttachment(null);
      if (!(await ctrl.wait(randomBetween(2000, 3500)))) return;

      // Step 3: Reappear peeking out from behind a different Card B
      const edgeB =
        second.card.element === first.card.element && second.edges.length > 1
          ? pickRandom(second.edges.filter((edge) => edge !== edgeA))
          : pickRandom(second.edges);
      await runCardPeek(second.card, edgeB, 2200, ctx, ctrl);
    },
  },

  {
    id: 'multi_card_hop',
    label: 'Multi-Card Hop',
    weight: 2,
    isEligible: (ctx) => getAdjacentCardPairs(ctx).length > 0,
    run: async (ctx, ctrl) => {
      const pairs = getAdjacentCardPairs(ctx);
      if (!pairs.length) return;
      const [leftCard, rightCard] = pickRandom(pairs);
      const [cardA, cardB] = Math.random() < 0.5 ? [leftCard, rightCard] : [rightCard, leftCard];
      const size = ctx.mascotSize;

      const xA = clamp(cardA.left + cardA.width * 0.5 - size / 2, 16, ctx.viewportWidth - size - 16);
      const yA = cardA.top - ctx.seatOffsetY + 1;
      const xB = clamp(cardB.left + cardB.width * 0.5 - size / 2, 16, ctx.viewportWidth - size - 16);
      const yB = cardB.top - ctx.seatOffsetY + 1;

      const spawnLeft = xA < ctx.viewportWidth / 2;
      const spawnX = spawnLeft ? -size - 48 : ctx.viewportWidth + 48;
      const spawnY = Math.max(36, yA - 140);

      ctrl.setClipMask(null);
      ctrl.setAnchorAttachment(null);
      ctrl.setPosition({ x: spawnX, y: spawnY, rotate: spawnLeft ? 10 : -10, scale: 1, opacity: 1 });
      ctrl.setPose({
        expression: 'flight',
        armPose: 'flight',
        legPose: 'flight',
        thrusterMode: 'flight',
        thrusterIntensity: 0.95,
        bankAngle: spawnLeft ? 10 : -10,
        headTilt: 0,
      });
      ctrl.setVisible(true);

      if (!(await ctrl.arcTo({ x: spawnX, y: spawnY }, { x: xA, y: yA }, -80, { duration: 0.65, ease: [0.22, 1, 0.36, 1] }))) {
        return;
      }

      ctrl.setAnchorAttachment(cardA.element);
      ctrl.setPose({
        expression: 'idle',
        armPose: 'seatedGrip',
        legPose: 'dangling',
        thrusterMode: 'off',
        thrusterIntensity: 0,
        bankAngle: 0,
        headTilt: 0,
      });
      if (!(await ctrl.moveTo({ rotate: 0 }, { duration: 0.14, ease: 'easeOut' }))) return;
      if (!(await ctrl.wait(1200))) return;

      // Hop from Card A to Card B with micro-thrusters
      ctrl.setAnchorAttachment(null);
      const hopRight = xB > xA;
      ctrl.setPose({
        expression: 'flight',
        armPose: 'flight',
        legPose: 'flight',
        thrusterMode: 'flight',
        thrusterIntensity: 0.72,
        bankAngle: hopRight ? 9 : -9,
        headTilt: 0,
      });
      if (!(await ctrl.arcTo({ x: xA, y: yA }, { x: xB, y: yB }, -64, { duration: 0.52, ease: [0.22, 1, 0.36, 1] }))) {
        return;
      }

      ctrl.setAnchorAttachment(cardB.element);
      ctrl.setPose({
        expression: 'happy',
        armPose: 'seatedGrip',
        legPose: 'dangling',
        thrusterMode: 'off',
        thrusterIntensity: 0,
        bankAngle: 0,
        headTilt: 0,
      });
      if (!(await ctrl.moveTo({ rotate: 0 }, { duration: 0.14, ease: 'easeOut' }))) return;
      if (!(await ctrl.wait(2000))) return;

      // Blast off
      ctrl.setAnchorAttachment(null);
      const exitX = hopRight ? ctx.viewportWidth + size + 48 : -size - 48;
      ctrl.setPose({
        expression: 'flight',
        armPose: 'flight',
        legPose: 'flight',
        thrusterMode: 'flight',
        thrusterIntensity: 1,
        bankAngle: hopRight ? 12 : -12,
        headTilt: 0,
      });
      await ctrl.arcTo({ x: xB, y: yB }, { x: exitX, y: -size - 64 }, -55, {
        duration: 0.6,
        ease: [0.4, 0, 1, 1],
      });
      if (!ctrl.isCancelled()) {
        ctrl.setVisible(false);
        ctrl.setPose({ thrusterMode: 'off', thrusterIntensity: 0, bankAngle: 0 });
      }
    },
  },

  {
    id: 'curious_hover',
    label: 'Curious Heading Hover',
    weight: 2,
    isEligible: (ctx) => getHeadingHoverTargets(ctx).length > 0,
    run: async (ctx, ctrl) => {
      const targets = getHeadingHoverTargets(ctx);
      if (!targets.length) return;
      const target = pickRandom(targets);
      const size = ctx.mascotSize;
      const spawnX = target.spawnFromLeft ? -size - 48 : ctx.viewportWidth + 48;
      const spawnY = Math.max(36, target.hoverY - 90);

      ctrl.setClipMask(null);
      ctrl.setAnchorAttachment(null);
      ctrl.setPosition({ x: spawnX, y: spawnY, rotate: target.spawnFromLeft ? 10 : -10, scale: 1, opacity: 1 });
      ctrl.setPose({
        expression: 'flight',
        armPose: 'flight',
        legPose: 'flight',
        thrusterMode: 'flight',
        thrusterIntensity: 0.9,
        bankAngle: target.spawnFromLeft ? 10 : -10,
        headTilt: 0,
      });
      ctrl.setVisible(true);

      if (!(await ctrl.arcTo({ x: spawnX, y: spawnY }, { x: target.hoverX, y: target.hoverY }, -55, { duration: 0.62, ease: [0.22, 1, 0.36, 1] }))) {
        return;
      }

      ctrl.setAnchorAttachment(target.heading.element);
      ctrl.setPose({
        expression: 'thinking',
        armPose: 'idle',
        legPose: 'flight',
        thrusterMode: 'hover',
        thrusterIntensity: 0.48,
        bankAngle: 0,
        headTilt: -8,
      });
      if (!(await ctrl.moveTo({ rotate: 0, y: target.hoverY - 5 }, { duration: 0.4, ease: 'easeInOut' }))) {
        return;
      }
      ctrl.setPose({ headTilt: 9 });
      if (!(await ctrl.moveTo({ y: target.hoverY + 4 }, { duration: 0.95, ease: 'easeInOut' }))) return;
      ctrl.setPose({ headTilt: -5 });
      if (!(await ctrl.moveTo({ y: target.hoverY - 4 }, { duration: 0.95, ease: 'easeInOut' }))) return;
      ctrl.setPose({ headTilt: 0 });

      ctrl.setAnchorAttachment(null);
      const exitX = target.spawnFromLeft ? -size - 48 : ctx.viewportWidth + size + 48;
      ctrl.setPose({
        expression: 'flight',
        armPose: 'flight',
        legPose: 'flight',
        thrusterMode: 'flight',
        thrusterIntensity: 1,
        bankAngle: target.spawnFromLeft ? -12 : 12,
        headTilt: 0,
      });
      await ctrl.arcTo({ x: target.hoverX, y: target.hoverY - 4 }, { x: exitX, y: -size - 60 }, -45, {
        duration: 0.56,
        ease: [0.4, 0, 1, 1],
      });
      if (!ctrl.isCancelled()) {
        ctrl.setVisible(false);
        ctrl.setPose({ thrusterMode: 'off', thrusterIntensity: 0, bankAngle: 0 });
      }
    },
  },
];

export function selectNextScenario(
  ctx: ScenarioContext,
  lastScenarioId: MascotScenarioId | null,
): MascotScenario | null {
  const eligible = MASCOT_SCENARIOS.filter((scenario) => scenario.isEligible(ctx));
  if (!eligible.length) return null;

  // Never run the exact same scenario twice in a row when alternatives exist
  const pool =
    eligible.length > 1 && lastScenarioId
      ? eligible.filter((scenario) => scenario.id !== lastScenarioId)
      : eligible;

  const totalWeight = pool.reduce((sum, item) => sum + item.weight, 0);
  let roll = Math.random() * totalWeight;
  for (const scenario of pool) {
    roll -= scenario.weight;
    if (roll <= 0) return scenario;
  }
  return pool[0];
}
