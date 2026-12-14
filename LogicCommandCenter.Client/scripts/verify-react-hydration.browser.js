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
      await target.waitForSelector('.leaflet-map-pane', { state: 'attached' });
      assert(await target.locator('.leaflet-map-pane').evaluate(node => getComputedStyle(node).position === 'absolute'), 'Leaflet runtime panes require full CSS, not just critical CSS');
      assert(await target.locator('.leaflet-tile').first().evaluate(node => getComputedStyle(node).position === 'absolute'), 'Map tiles must not enter normal layout and stretch the hero');
      await target.waitForTimeout(300);
      assert(await target.evaluate(() => window.__hydrationHero === document.querySelector('h1')), `${locale}: retain the prerendered hero`);
      assert(!errors.length, `${locale}: ${errors.join('\n')}`);
      const toolbar = target.locator('[data-site-controls] [role=toolbar]');
      await target.mouse.move(10, 400);
      await target.waitForTimeout(300);
      const idle = await toolbar.boundingBox();
      await target.locator('[data-theme-toggle]').hover();
      await target.waitForTimeout(700);
      const expanded = await toolbar.boundingBox();
      assert(expanded.width > idle.width + 20, `${locale}: Motion must resize the actual panel`);
      await target.locator('[data-theme-toggle]').click();
      await target.waitForFunction(() => document.documentElement.dataset.theme === 'dark');
      await target.locator('[data-locale-toggle]').click();
      const next = ['en', 'bg', 'de', 'uk', 'ru'][(['en', 'bg', 'de', 'uk', 'ru'].indexOf(locale) + 1) % 5];
      await target.waitForURL(`**/${next}/`);
      assert(await target.evaluate(() => window.__hydrationHero === document.querySelector('h1')), 'Locale changes retain the React tree');
      await target.emulateMedia({ reducedMotion: 'reduce' });
      await target.mouse.move(10, 400);
      await target.waitForTimeout(300);
      const width = await target.locator('[data-theme-toggle]').evaluate(node => node.getBoundingClientRect().width);
      assert(Math.abs(width - 44) < 1, 'Reduced motion keeps fixed button sizes');
      results.push(`${locale}: retained HTML, resizing dock, theme, locale, reduced motion`);
    } finally { await context.close(); }
  }
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  try {
    const target = await context.newPage();
    await context.addInitScript(() => localStorage.setItem('lcc-theme-mode', 'light'));
    let release;
    const blocked = new Promise(resolve => { release = resolve; });
    await target.route('**/assets/entry-client-*.js', async route => { await blocked; await route.continue(); });
    await target.route('**/api/**', route => route.fulfill({ json: [] }));
    await target.goto(`${baseURL}/en/`, { waitUntil: 'domcontentloaded' });
    await target.locator('[data-theme-toggle]').click();
    await target.locator('[data-locale-toggle]').click();
    assert(await target.evaluate(() => window.__portfolioBoot.clicks.length === 2), 'Queue both early clicks');
    release();
    await target.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
    await target.waitForURL('**/bg/');
    await target.waitForFunction(() => document.documentElement.dataset.theme === 'dark');
    assert(await target.evaluate(() => window.__portfolioBoot.clicks.length === 0), 'Drain clicks exactly once');
    results.push('mobile delayed React: first theme and language clicks replay exactly once');
    const map = target.locator('.about-map');
    assert(await map.evaluate(node => node.getBoundingClientRect().top > innerHeight && !node.querySelector('.leaflet-container')), 'Off-screen mobile map keeps the static preview');
    await map.scrollIntoViewIfNeeded();
    await target.waitForSelector('.leaflet-map-pane', { state: 'attached' });
    assert(await target.locator('.leaflet-tile').first().evaluate(tile => tile.width > 0 && tile.height > 0), 'Visible map activates with explicit tile dimensions');
    results.push('mobile map: preview below viewport, interactive map on scroll, explicit tile dimensions');
  } finally { await context.close(); }
  const noJs = await browser.newContext({ javaScriptEnabled: false });
  try {
    const target = await noJs.newPage();
    await target.goto(`${baseURL}/en/`);
    for (const section of ['about', 'background', 'projects', 'achievements', 'contact']) assert(await target.locator(`#${section}`).count() === 1, `${section}: static content without JavaScript`);
    assert(await target.locator('#about h1').innerText(), 'Hero renders without JavaScript');
    results.push('no JavaScript: all sections prerendered');
  } finally { await noJs.close(); }
  return results;
}
