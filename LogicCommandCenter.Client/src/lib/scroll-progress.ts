// Shared document progress; updates the transform without React renders on scroll.
export function observeScrollProgress(fill: HTMLElement) {
  let frame = 0;
  let resizeFrame = 0;
  let range = 0;
  const documentRoot = document.documentElement;
  const update = () => {
    frame = 0;
    const fraction = range > 1 ? Math.max(0, Math.min(1, documentRoot.scrollTop / range)) : 1;
    fill.style.transform = `scaleX(${fraction})`;
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
  // ResizeObserver runs after layout. Reading the range in the initial rAF
  // instead forces a second startup layout after the shell's style writes.
  const measure = () => {
    cancelAnimationFrame(frame);
    range = documentRoot.scrollHeight - documentRoot.clientHeight;
    update();
  };
  const resize = () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => { resizeFrame = 0; measure(); });
  };
  const observer = new ResizeObserver(measure);
  observer.observe(documentRoot);
  observer.observe(document.body, { box: 'border-box' });
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', resize);
  return () => {
    cancelAnimationFrame(frame);
    cancelAnimationFrame(resizeFrame);
    observer.disconnect();
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', resize);
  };
}
