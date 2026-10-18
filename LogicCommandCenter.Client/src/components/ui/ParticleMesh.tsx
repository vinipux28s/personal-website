import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { usePageVisibility } from '../../hooks/usePageVisibility';

import { startParticleMesh } from './particle-mesh-engine';

export function ParticleMesh({ active = true }: { active?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const visible = usePageVisibility();
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !active || !visible) return;
    return startParticleMesh(canvas, Boolean(reducedMotion));
  }, [active, visible, reducedMotion]);

  return <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full pointer-events-none" style={{ opacity: 0.4 }} />;
}
