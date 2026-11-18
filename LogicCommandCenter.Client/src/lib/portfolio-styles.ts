let pending: Promise<void> | undefined;

// Prerendered documents inline critical CSS only. Vite's single CSS bundle
// also contains styles for lazy components, so load it before hydration.
export function preparePortfolioStyles(): Promise<void> {
  const source = document.querySelector<HTMLElement>('[data-portfolio-styles]');
  if (!source) return Promise.resolve(); // SPA documents already link the bundle.
  return pending ??= new Promise<void>((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = source.dataset.portfolioStyles!;
    link.dataset.portfolioFullStyles = '';
    link.onload = () => resolve();
    link.onerror = () => {
      pending = undefined;
      link.remove();
      reject(new Error('Portfolio stylesheet unavailable'));
    };
    document.head.append(link);
  });
}
