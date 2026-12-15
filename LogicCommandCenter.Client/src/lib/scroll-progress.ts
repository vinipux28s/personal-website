// Shared document progress; updates the transform without React renders on scroll.
export function observeScrollProgress(fill: HTMLElement) {
  let frame = 0;
  let dirtyRange = true;
  let range = 0;
  const documentRoot = document.documentElement;
  const update = () => {
    frame = 0;
    if (dirtyRange) {
      dirtyRange = false;
      range = documentRoot.scrollHeight - documentRoot.clientHeight;
    }
    const fraction = range > 1 ? Math.max(0, Math.min(1, documentRoot.scrollTop / range)) : 1;
    fill.style.transform = `scaleX(${fraction})`;
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
  const markDirty = () => {
    dirtyRange = true;
    schedule();
  };
  const observer = new ResizeObserver(markDirty);
  observer.observe(documentRoot);
  observer.observe(document.body, { box: 'border-box' });
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', markDirty);
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', markDirty);
  };
}
