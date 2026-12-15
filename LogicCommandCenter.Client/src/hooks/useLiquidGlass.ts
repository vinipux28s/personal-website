import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import type { LiquidGlassAttachOptions, LiquidGlassHandle } from '../lib/liquid-glass';

type AttachFn = typeof import('../lib/liquid-glass').attachLiquidGlass;

let cachedAttach: AttachFn | null = null;
let loadingPromise: Promise<AttachFn> | null = null;

function loadLiquidGlass(): Promise<AttachFn> {
  if (cachedAttach) return Promise.resolve(cachedAttach);
  return (loadingPromise ??= import('../lib/liquid-glass').then(({ attachLiquidGlass }) => {
    cachedAttach = attachLiquidGlass;
    return attachLiquidGlass;
  }));
}

// Pre-warm the optical engine once on the client so modals attach synchronously on first open.
if (typeof window !== 'undefined') {
  void loadLiquidGlass();
}

/** Shared crystal-clear optical preset for modal panels and drawers. */
export const MODAL_LIQUID_GLASS: LiquidGlassAttachOptions = {
  material: 'clear',
  refraction: 20,
  bezel: 32,
  dispersion: 0.14,
  blur: 4,
  interactive: false,
};

const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Attaches the optical liquid glass engine to a React element via a ref callback.
 * Attaches synchronously on frame 0 once loaded so modals never flash opaque before turning glassy.
 */
export function useLiquidGlassRef<T extends HTMLElement>(
  options: LiquidGlassAttachOptions,
  enabled = true,
) {
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const elementRef = useRef<T | null>(null);
  const handleRef = useRef<LiquidGlassHandle | null>(null);
  const mountedIdRef = useRef(0);

  const detach = useCallback(() => {
    mountedIdRef.current++;
    handleRef.current?.dispose();
    handleRef.current = null;
  }, []);

  const attach = useCallback((node: T | null) => {
    detach();
    if (!node || !enabled || typeof window === 'undefined') return;
    if (cachedAttach) {
      handleRef.current = cachedAttach(node, optionsRef.current);
      return;
    }
    const id = ++mountedIdRef.current;
    void loadLiquidGlass().then((attachLiquidGlass) => {
      if (id !== mountedIdRef.current || !node.isConnected) return;
      handleRef.current = attachLiquidGlass(node, optionsRef.current);
    });
  }, [detach, enabled]);

  const setRef = useCallback((node: T | null) => {
    elementRef.current = node;
    attach(node);
  }, [attach]);

  useIsoLayoutEffect(() => {
    attach(elementRef.current);
    return detach;
  }, [attach, detach, options.material, options.refraction, options.dispersion, options.blur, options.interactive, options.elastic, options.tint]);

  return setRef;
}
