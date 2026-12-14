import type { Point } from './types';

export type PeekEdge = 'top' | 'left' | 'right';
export interface Peek {
  edge: PeekEdge;
  hold: number;
}
export const PEEK_APPROACH = 420;
export const PEEK_RELEASE = 420;

export function isPeekSpaceOpen(anchor: HTMLElement, rect: DOMRectReadOnly, edge: PeekEdge): boolean {
  if (typeof document === 'undefined' || !document.elementFromPoint) return true;
  const bandTop = rect.top + Math.max(4, Math.min(20, (rect.height - 85) / 2));
  const probes: [number, number][] = edge === 'top'
    ? [[rect.left + rect.width * 0.5, rect.top - 26]]
    : edge === 'left'
      ? [[rect.left - 18, bandTop + 34], [rect.left - 34, bandTop + 52]]
      : [[rect.right + 18, bandTop + 34], [rect.right + 34, bandTop + 52]];

  for (const [px, py] of probes) {
    if (px < 4 || px > innerWidth - 4 || py < 4 || py > innerHeight - 4) return false;
    const hit = document.elementFromPoint(px, py);
    if (!hit) continue;
    if (hit === document.documentElement || hit === document.body) continue;
    if (hit.closest('[data-mascot-overlay], [data-mascot-debug]')) continue;
    // Reject if the peek space overlaps an image, card, button, carousel, or stacked preview!
    if (hit.closest('img, picture, video, [data-mascot-anchor], .achievement-spotlight, .embla__slide, [data-stacked-cards], button, a, article')) {
      return false;
    }
    // Also reject if the hit element has an opaque/card-like background (not transparent section backdrop)
    if (!anchor.contains(hit)) {
      const style = getComputedStyle(hit);
      if (style.backgroundColor && style.backgroundColor !== 'rgba(0, 0, 0, 0)' && style.backgroundColor !== 'transparent'
        && hit.tagName !== 'MAIN' && hit.tagName !== 'SECTION') {
        return false;
      }
    }
  }
  return true;
}

export function canPeek(
  rect: DOMRectReadOnly,
  edge: PeekEdge,
  viewportWidth: number,
  others: readonly DOMRectReadOnly[] = [],
  anchor?: HTMLElement
) {
  if (edge === 'top') return anchor ? isPeekSpaceOpen(anchor, rect, 'top') : true;
  if (rect.height < 82) return false;
  const hasViewportRoom = edge === 'left' ? rect.left >= 48 : rect.right <= viewportWidth - 48;
  if (!hasViewportRoom) return false;
  const bandTop = rect.top + Math.max(4, Math.min(20, (rect.height - 85) / 2));
  const bandBottom = bandTop + 82;
  const collidesSibling = others.some(other => {
    if (other === rect) return false;
    const overlapsY = other.bottom > bandTop && other.top < bandBottom;
    if (!overlapsY) return false;
    return edge === 'left'
      ? other.right > rect.left - 56 && other.left < rect.left
      : other.left < rect.right + 56 && other.right > rect.right;
  });
  if (collidesSibling) return false;
  return anchor ? isPeekSpaceOpen(anchor, rect, edge) : true;
}

export function peekPoint(rect: DOMRectReadOnly, edge: PeekEdge, topX: number): Point {
  if (edge === 'top') return { x: topX, y: rect.top - 64 };
  const y = rect.top + Math.max(4, Math.min(20, (rect.height - 85) / 2));
  return { x: edge === 'left' ? rect.left - 54 : rect.right - 42, y };
}

type Clip = { first: number; holds: readonly number[]; loopAt?: number };
export const clips = {
  idle: { first: 0, holds: [1350, 42, 62, 48, 70, 66, 72, 58, 58, 58, 58, 270, 58, 58, 58, 58, 58, 58, 66, 62, 62, 70, 75, 85], loopAt: 0 },
  seated: { first: 24, holds: [500, 155, 140, 130, 56, 64, 90, 215], loopAt: 0 },
  takeoff: { first: 32, holds: [38, 42, 48, 52, 60] },
  flight: { first: 37, holds: [95, 80, 74, 105, 80, 85], loopAt: 0 },
  hover: { first: 43, holds: [210, 153, 120, 110, 130, 120, 140], loopAt: 0 },
  hop: { first: 50, holds: [44, 44, 54, 60, 130, 92, 75] },
  land: { first: 57, holds: [43, 49, 58, 75] },
  fall: { first: 61, holds: [64, 58, 49, 600] },
  thinking: { first: 65, holds: [56, 75, 1650, 1100, 105], loopAt: 2 },
  ready: { first: 70, holds: [68, 56, 115, 69, 82, 80] },
  faceTouch: { first: 76, holds: [75, 75, 85, 205, 160, 75, 80, 65] },
  shake: { first: 84, holds: [50, 95, 68, 92, 85, 72, 85, 69, 70] },
  happy: { first: 93, holds: [0] },
  thinkStill: { first: 94, holds: [0] },
  proud: { first: 95, holds: [0] },
  vault: { first: 95, holds: [1600, 1200, 1400], loopAt: 0 },
  vaultHop: { first: 95, holds: [240, 320, 340, 300] },
  peekTop: { first: 96, holds: [0] },
  peekSide: { first: 117, holds: [0] },
  depart: { first: 138, holds: [48, 52, 58, 65, 65] },
} satisfies Record<string, Clip>;

export type ClipName = keyof typeof clips;

export function peekFrame(elapsed: number, hold: number) {
  if (elapsed < PEEK_APPROACH) return Math.min(7, Math.floor(elapsed * 8 / PEEK_APPROACH));
  const looking = elapsed - PEEK_APPROACH;
  if (looking < hold) {
    // Hold the grip while the eyes scan once, then keep looking outward.
    const blinkAt = hold * 0.43;
    if (looking < blinkAt) return 8;
    return Math.min(13, 9 + Math.floor((looking - blinkAt) / 52));
  }
  return Math.min(20, 14 + Math.floor((looking - hold) * 7 / PEEK_RELEASE));
}
