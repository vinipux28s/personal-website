async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const context = await page.context().browser().newContext({ viewport: { width: 1073, height: 667 } });
  const target = await context.newPage();
  await target.route('**/api/**', route => route.fulfill({ json: [] }));
  await target.addInitScript(() => {
    window.__exploreCLS = 0;
    new PerformanceObserver(list => { for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__exploreCLS += entry.value; }).observe({ type: 'layout-shift', buffered: true });
  });
  try {
    await target.goto(`${baseURL}/en/`);
    await target.waitForFunction(() => performance.getEntriesByType('resource').filter(entry => /\/(?:particle-mesh-engine|portfolio-activity)-/.test(entry.name)).length === 2);
    await target.waitForFunction(() => document.querySelector('#about section[aria-busy]')?.getAttribute('aria-busy') === 'false');
    await target.waitForTimeout(2200);
    const baseline = await target.evaluate(() => {
      const scripts = performance.getEntriesByType('resource').filter(entry => entry.name.split('?')[0].endsWith('.js'));
      return { cls: window.__exploreCLS, encodedJavaScriptBytes: scripts.reduce((sum, entry) => sum + entry.encodedBodySize, 0), scripts: scripts.map(entry => entry.name.split('/').pop()), domContentLoaded: performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd };
    });
    const forbidden = /(?:react|entry-client|portfolio-island-client|exploration-panel|exploration-copy)/;
    if (baseline.scripts.some(name => forbidden.test(name))) throw new Error('Startup eagerly loaded an exploration panel or framework: ' + JSON.stringify(baseline));
    await target.locator('[data-explore-trigger]').click();
    await target.locator('#website-exploration').waitFor();
    const afterPanel = await target.evaluate(() => ({ cls: window.__exploreCLS, scripts: performance.getEntriesByType('resource').filter(entry => entry.name.split('?')[0].endsWith('.js')).map(entry => entry.name.split('/').pop()) }));
    if (afterPanel.scripts.some(name => /(?:react|entry-client|portfolio-island-client)/.test(name))) throw new Error('Opening the native checklist loaded React');
    if (afterPanel.cls !== baseline.cls) throw new Error('Opening the checklist shifted the page');
    return { startup: baseline, afterPanel, deferredPanel: true, frameworkFree: true };
  } finally { await context.close(); }
}
