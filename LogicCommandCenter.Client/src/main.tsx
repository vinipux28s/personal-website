// Static CSS and the bootstrap already provide the first usable frame. Keep
// controller evaluation behind that paint; ordinary SPA routes start directly.
let started = false
const start = () => {
  if (started) return
  started = true
  if (document.getElementById('portfolio-state')) import('./portfolio-shell')
  else import('./entry-client')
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
