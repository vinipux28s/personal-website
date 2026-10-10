import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import { usePageVisibility } from '../../hooks/usePageVisibility';

interface Particle { x: number; y: number; vx: number; vy: number; }

export function ParticleMesh({ active = true }: { active?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const visible = usePageVisibility();
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !active || !visible) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let frame = 0;
    let lastFrame = 0;
    const mouse = { x: -1000, y: -1000 };
    const resize = () => {
      canvas.width = Math.min(canvas.clientWidth || window.innerWidth, 1440);
      canvas.height = Math.min(canvas.clientHeight || window.innerHeight, 1000);
    };
    resize();
    const count = Math.min(56, Math.max(24, Math.floor(canvas.width * canvas.height / 18000)));
    const particles: Particle[] = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width, y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.5, vy: (Math.random() - 0.5) * 0.5,
    }));
    const onPointerMove = (event: PointerEvent) => {
      const bounds = canvas.getBoundingClientRect();
      mouse.x = (event.clientX - bounds.left) * canvas.width / Math.max(1, bounds.width);
      mouse.y = (event.clientY - bounds.top) * canvas.height / Math.max(1, bounds.height);
    };
    const draw = (now: number) => {
      if (!reducedMotion && now - lastFrame < 1000 / 30) {
        frame = requestAnimationFrame(draw);
        return;
      }
      const step = lastFrame ? Math.min((now - lastFrame) / (1000 / 60), 3) : 1;
      lastFrame = now;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const particle of particles) {
        particle.x += particle.vx * step;
        particle.y += particle.vy * step;
        if (particle.x < 0 || particle.x > canvas.width) particle.vx *= -1;
        if (particle.y < 0 || particle.y > canvas.height) particle.vy *= -1;
        const dx = mouse.x - particle.x;
        const dy = mouse.y - particle.y;
        if (dx * dx + dy * dy < 22500) {
          particle.x -= dx * 0.01 * step;
          particle.y -= dy * 0.01 * step;
        }
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, 2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,112,243,0.6)';
        ctx.fill();
      }
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const distanceSquared = dx * dx + dy * dy;
          if (distanceSquared >= 14400) continue;
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = `rgba(0,112,243,${0.15 * (1 - Math.sqrt(distanceSquared) / 120)})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
      if (!reducedMotion) frame = requestAnimationFrame(draw);
    };
    const onResize = () => {
      resize();
      for (const particle of particles) {
        particle.x = Math.max(0, Math.min(canvas.width, particle.x));
        particle.y = Math.max(0, Math.min(canvas.height, particle.y));
      }
      if (reducedMotion) draw(performance.now());
    };
    window.addEventListener('resize', onResize);
    if (!reducedMotion) window.addEventListener('pointermove', onPointerMove, { passive: true });
    draw(performance.now());
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      canvas.width = 0;
      canvas.height = 0;
    };
  }, [active, visible, reducedMotion]);

  return <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full pointer-events-none" style={{ opacity: 0.4 }} />;
}
