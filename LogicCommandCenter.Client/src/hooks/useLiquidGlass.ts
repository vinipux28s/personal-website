import { useCallback, useEffect, useRef } from 'react';
import type { LiquidGlassAttachOptions, LiquidGlassHandle } from '../lib/liquid-glass';

/**
 * Attaches the optical liquid glass engine to a React element via a ref callback.
 * Lazily imports lib/liquid-glass so SSR stays safe and zero-dependency.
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
    const id = ++mountedIdRef.current;
    void import('../lib/liquid-glass').then(({ attachLiquidGlass }) => {
      if (id !== mountedIdRef.current || !node.isConnected) return;
      handleRef.current = attachLiquidGlass(node, optionsRef.current);
    });
  }, [detach, enabled]);

  const setRef = useCallback((node: T | null) => {
    elementRef.current = node;
    attach(node);
  }, [attach]);

  useEffect(() => {
    attach(elementRef.current);
    return detach;
  }, [attach, detach, options.material, options.refraction, options.dispersion, options.blur, options.interactive, options.elastic, options.tint]);

  return setRef;
}
