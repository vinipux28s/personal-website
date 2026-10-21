interface Particle { x: number; y: number; vx: number; vy: number; }

export function startParticleMesh(canvas: HTMLCanvasElement, reducedMotion: boolean) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  let frame = 0;
  let lastFrame = 0;
  let engaged = false;
  let resumeTimer = 0;
  const mouse = { x: -1000, y: -1000 };
  let bounds: DOMRect | undefined;
  canvas.width = Math.min(window.innerWidth, 1440);
  canvas.height = Math.min(window.innerHeight, 1000);
  const count = Math.min(56, Math.max(24, Math.floor(canvas.width * canvas.height / 18000)));
  const particles: Particle[] = Array.from({ length: count }, () => ({
    x: Math.random() * canvas.width, y: Math.random() * canvas.height,
    vx: (Math.random() - 0.5) * 0.5, vy: (Math.random() - 0.5) * 0.5,
  }));
  const onPointerMove = (event: PointerEvent) => {
    bounds ??= canvas.getBoundingClientRect();
    mouse.x = (event.clientX - bounds.left) * canvas.width / Math.max(1, bounds.width);
    mouse.y = (event.clientY - bounds.top) * canvas.height / Math.max(1, bounds.height);
    engaged = true;
    if (!frame && !resumeTimer) frame = requestAnimationFrame(draw);
  };
  const draw = (now: number) => {
    frame = 0;
    if (engaged && !reducedMotion && now - lastFrame < 1000 / 30) {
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
    if (!reducedMotion && engaged && !resumeTimer) frame = requestAnimationFrame(draw);
  };
  // Read the layout supplied by the observer instead of forcing layout in a
  // React effect (or reading height after changing the canvas width).
  const observer = new ResizeObserver(([entry]) => {
    const width = Math.min(entry.contentRect.width, 1440);
    const height = Math.min(entry.contentRect.height, 1000);
    // Hidden/detached panes can report zero. Preserve normalized positions so
    // resizing or returning to About never collapses the mesh into an edge.
    if (!width || !height) return;
    bounds = canvas.getBoundingClientRect();
    for (const particle of particles) {
      particle.x *= width / Math.max(1, canvas.width);
      particle.y *= height / Math.max(1, canvas.height);
    }
    canvas.width = width;
    canvas.height = height;
    if (!frame) { lastFrame = 0; frame = requestAnimationFrame(draw); }
  });
  observer.observe(canvas);
  const pauseForScroll = () => {
    bounds = undefined;
    mouse.x = mouse.y = -1000;
    if (!engaged || reducedMotion) return;
    cancelAnimationFrame(frame);
    frame = 0;
    clearTimeout(resumeTimer);
    resumeTimer = 0;
    resumeTimer = window.setTimeout(() => {
      resumeTimer = 0;
      lastFrame = 0;
      frame = requestAnimationFrame(draw);
    }, 1000);
  };
  // Preserve the painted mesh at startup and during scrolling. Motion starts on
  // pointer intent, leaving first paint and native scrolling free of canvas work.
  for (const event of ['scroll', 'wheel', 'touchmove']) window.addEventListener(event, pauseForScroll, { passive: true });
  if (!reducedMotion) window.addEventListener('pointermove', onPointerMove, { passive: true });
  frame = requestAnimationFrame(draw);
  return () => {
    cancelAnimationFrame(frame);
    clearTimeout(resumeTimer);
    observer.disconnect();
    for (const event of ['scroll', 'wheel', 'touchmove']) window.removeEventListener(event, pauseForScroll);
    window.removeEventListener('pointermove', onPointerMove);
    canvas.width = 0;
    canvas.height = 0;
  };
}
