// Prerendered HTML owns the first paint; React then hydrates the same DOM.
// Ordinary SPA routes start directly.
import { prefetchBlogIndex } from './lib/blog-startup'
import { preparePortfolioStyles } from './lib/portfolio-styles'
if (/^\/blog\/?$/.test(location.pathname) && !location.search) prefetchBlogIndex()

let started = false
const start = () => {
  if (started) return
  started = true
  // Fetch CSS and React together after paint. The client waits for the CSS
  // before mounting components whose runtime classes are absent from critical CSS.
  void Promise.all([preparePortfolioStyles(), import('./entry-client')]).catch(error => {
    started = false
    console.error('Portfolio startup failed:', error)
  })
}
const boot = (window as any).__portfolioBoot
if (boot) boot.start = start
if (!document.getElementById('portfolio-state') || boot?.action || boot?.explore) start()
else if (performance.getEntriesByName('first-contentful-paint').length) setTimeout(start, 0)
else if (PerformanceObserver.supportedEntryTypes.includes('paint')) {
  const observer = new PerformanceObserver(list => {
    if (list.getEntries().some(entry => entry.name === 'first-contentful-paint')) { observer.disconnect(); setTimeout(start, 0) }
  })
  observer.observe({ type: 'paint', buffered: true })
} else requestAnimationFrame(() => requestAnimationFrame(start))
