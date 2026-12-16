// Run with scripts/run-browser-checks.mjs or the Playwright browser connector.
async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const browser = page.context().browser();
  const assert = (value, message) => { if (!value) throw new Error(message); };
  const results = [];
  for (const locale of ['en', 'bg', 'de', 'uk', 'ru']) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    try {
      await context.addInitScript(() => {
        localStorage.setItem('lcc-theme-mode', 'light');
        window.__hydrationCLS = 0;
        window.__hydrationShifts = [];
        new PerformanceObserver(list => {
          for (const entry of list.getEntries()) if (!entry.hadRecentInput) {
            window.__hydrationCLS += entry.value;
            window.__hydrationShifts.push({ value: entry.value, nodes: entry.sources.map(source => source.node?.className) });
          }
        }).observe({ type: 'layout-shift', buffered: true });
        document.addEventListener('DOMContentLoaded', () => { window.__hydrationHero = document.querySelector('h1'); });
      });
      const target = await context.newPage();
      const errors = [];
      target.on('pageerror', error => errors.push(error.message));
      target.on('console', message => { if (message.type() === 'error' && /hydrat|match/i.test(message.text())) errors.push(message.text()); });
      await target.route('**/api/**', route => route.fulfill({ json: [] }));
      await target.route('**/hubs/**', route => route.fulfill({ status: 503, body: '' }));
      await target.goto(`${baseURL}/${locale}/`);
      await target.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
      assert(await target.locator('link[data-portfolio-full-styles]').evaluate(link => Boolean(link.sheet)), 'Complete component CSS must load before hydration');
      await target.waitForTimeout(150);
      const shifts = await target.evaluate(() => ({ cls: window.__hydrationCLS, shifts: window.__hydrationShifts }));
      assert(shifts.cls === 0, `${locale}: stylesheet handoff and hydration preserve zero CLS: ${JSON.stringify(shifts)}`);
      await target.route('https://basemaps.cartocdn.com/**', route => route.fulfill({
        contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"/>',
      }));
      await target.locator('.map-toggle').click();
      await target.waitForSelector('.leaflet-map-pane', { state: 'attached' });
      assert(await target.locator('.leaflet-map-pane').evaluate(node => getComputedStyle(node).position === 'absolute'), 'Leaflet runtime panes require full CSS, not just critical CSS');
      assert(await target.locator('.leaflet-tile').first().evaluate(node => getComputedStyle(node).position === 'absolute'), 'Map tiles must not enter normal layout and stretch the hero');
      await target.waitForTimeout(300);
      assert(await target.evaluate(() => window.__hydrationHero === document.querySelector('h1')), `${locale}: retain the prerendered hero`);
      assert(!errors.length, `${locale}: ${errors.join('\n')}`);
      results.push({ locale, cls: shifts.cls, retainedHero: true, map: true });
    } finally { await context.close(); }
  }
  return results;
}
