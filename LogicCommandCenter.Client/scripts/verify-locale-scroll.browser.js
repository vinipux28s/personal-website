// Shared regression for the static shell and React development route.
async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const results = [];
  for (const width of [390, 1440]) {
    const context = await page.context().browser().newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    const target = await context.newPage();
    const errors = [];
    target.on('pageerror', error => errors.push(error.message));
    await target.route('**/api/**', route => new URL(route.request().url()).pathname.startsWith('/api/') ? route.fulfill({ json: [] }) : route.fallback());
    await target.route('**/hubs/**', route => route.abort());
    try {
      await target.goto(`${baseURL}/en/`);
      await target.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
      const navigations = [];
      target.on('request', request => { if (request.isNavigationRequest() && request.frame() === target.mainFrame()) navigations.push(request.url()); });
      if (await target.locator('.navigation-toggle').isVisible()) await target.locator('.navigation-toggle').click();
      await target.locator('#section-links a[href="#background"]').click();
      await target.waitForFunction(() => document.activeElement.id === 'background-heading');
      await target.locator('.background-filters button').last().click();
      await target.evaluate(() => window.scrollBy({ top: 120, behavior: 'instant' }));
      await target.waitForTimeout(200);
      const expanded = await target.locator('#background-list > li').evaluateAll(nodes => nodes.map(node => node.dataset.entry).join());
      const snapshot = await target.evaluate(() => {
        window.__localeScrollNodes = [document.querySelector('#about h1'), document.querySelector('#background-heading'), document.querySelector('#background-list')];
        return { top: document.querySelector('[data-section-id=background]').getBoundingClientRect().top, heading: document.querySelector('#background-heading').textContent };
      });
      const settled = locale => target.waitForFunction(locale => document.documentElement.lang === locale && document.querySelector('[data-locale-toggle]').getAttribute('aria-busy') !== 'true', locale);
      const verify = async () => {
        await target.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        const state = await target.evaluate(() => ({ top: document.querySelector('[data-section-id=background]').getBoundingClientRect().top,
          retained: window.__localeScrollNodes.every(node => node.isConnected), active: document.querySelector('.portfolio-page').dataset.activeSection }));
        if (!state.retained || state.active !== 'background' || Math.abs(state.top - snapshot.top) > 4) throw new Error(JSON.stringify({ width, snapshot, state }));
        if (await target.locator('#background-list > li').evaluateAll(nodes => nodes.map(node => node.dataset.entry).join()) !== expanded) throw new Error('Locale change lost education filter.');
      };
      await target.locator('[data-locale-toggle]').selectOption('bg'); await settled('bg');
      await target.waitForFunction(text => document.querySelector('#background-heading').textContent !== text, snapshot.heading);
      await verify();
      await target.goBack(); await settled('en'); await verify();
      await target.goForward(); await settled('bg'); await verify();
      if (navigations.length || errors.length) throw new Error(JSON.stringify({ navigations, errors }));
      results.push({ width, noReload: true, retainedNodes: true, retainedReadingPosition: true, retainedCategory: true, history: true });
    } finally { await context.close(); }
  }
  return results;
}
