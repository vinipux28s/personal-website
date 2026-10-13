// Run through Playwright MCP or the local browser-suite runner. Read-only fixtures.
async page => {
  const browser = page.context().browser();
  const assert = (value, message) => { if (!value) throw new Error(message); };
  const results = [];
  for (const locale of ['en', 'bg', 'de', 'uk', 'ru']) {
    for (const theme of ['light', 'dark']) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: theme });
      context.setDefaultTimeout(15000);
      await context.addInitScript(preference => localStorage.setItem('lcc-theme-mode', preference), theme);
      const target = await context.newPage();
      const errors = [];
      target.on('pageerror', error => errors.push(error.message));
      target.on('console', message => { if (message.type() === 'error' && /hydration failed|didn't match/i.test(message.text())) errors.push(message.text()); });
      await target.route('**/api/**', route => {
        assert(['GET', 'OPTIONS'].includes(route.request().method()), 'Checks must not write API data.');
        return route.fulfill({ json: [] });
      });
      await target.route('**/hubs/**', route => route.fulfill({ status: 503, body: '' }));
      let release;
      const rendererReady = new Promise(resolve => { release = resolve; });
      await target.route('**/assets/portfolio-island-client-*.js', async route => { await rendererReady; await route.continue(); });
      try {
        await target.goto(`http://127.0.0.1:4173/${locale}/#background`);
        await target.locator('.background-panel').waitFor();
        const before = await target.locator('.background-panel').evaluate(panel => {
          window.__backgroundHeading = panel.querySelector('h2');
          return { ink: getComputedStyle(panel).color, theme: panel.getAttribute('data-theme'), opacity: [...panel.querySelectorAll('.background-list-item')].map(row => getComputedStyle(row).opacity) };
        });
        assert(before.theme === null, 'Panel appearance must not wait for a React theme attribute.');
        assert(before.opacity.every(value => value === '1'), 'Every timeline row must be visible before hydration.');
        assert(theme === 'light' ? before.ink === 'rgb(15, 23, 42)' : before.ink.startsWith('oklch('), `${locale}/${theme} must have the correct first-paint ink: ${before.ink}`);
        release();
        await target.locator('[data-portfolio-island=background][data-island-ready=true]').waitFor();
        assert(await target.locator('.background-panel').evaluate(panel => getComputedStyle(panel).color) === before.ink, 'Hydration must not change panel color.');
        assert(await target.evaluate(() => window.__backgroundHeading === document.querySelector('#background h2')), 'Hydration must retain the existing heading.');
        const opposite = theme === 'light' ? 'dark' : 'light';
        await target.evaluate(mode => { document.documentElement.dataset.theme = mode; }, opposite);
        const changed = await target.locator('.background-panel').evaluate(panel => getComputedStyle(panel).color);
        assert(changed !== before.ink, 'Root theme changes must style the panel without React updates.');
        assert(await target.locator('.background-panel').getAttribute('data-theme') === null, 'React must not recreate a local theme attribute.');
        assert(errors.length === 0, errors.join('\n'));
        results.push({ locale, theme, firstPaintInk: before.ink, retainedHeading: true, visibleBeforeHydration: true });
      } finally { release(); await context.close(); }
    }
  }
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const target = await context.newPage();
  await target.route('**/api/**', route => route.fulfill({ json: [] }));
  try {
    await target.goto('http://127.0.0.1:4173/en/');
    await target.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
    assert(await target.locator('.section-embla__container').evaluate(element => element.style.getPropertyValue('--portfolio-index')) === '', 'Default startup must reuse the static pane position.');
    assert(await target.locator('#section-toc-about').getAttribute('aria-current') === 'location', 'Static navigation state must remain correct.');
  } finally { await context.close(); }
  return results;
}
