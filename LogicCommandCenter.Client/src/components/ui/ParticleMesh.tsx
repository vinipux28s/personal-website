import { useEffect } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { usePageVisibility } from '../../hooks/usePageVisibility';
import { useViewportVisibility } from '../../hooks/useViewportVisibility';

import { startParticleMesh } from './particle-mesh-engine';

export function ParticleMesh({ active = true }: { active?: boolean }) {
  const viewport = useViewportVisibility<HTMLCanvasElement>();
  const visible = usePageVisibility();
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const canvas = viewport.ref.current;
    if (!canvas || !active || !visible || !viewport.visible) return;
    return startParticleMesh(canvas, Boolean(reducedMotion));
  }, [active, visible, viewport.visible, reducedMotion]);

  return <canvas ref={viewport.ref} aria-hidden="true" className="absolute inset-0 h-full w-full pointer-events-none" style={{ opacity: 0.4 }} />;
}
