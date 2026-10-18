// Run through Playwright MCP. Article fixtures are read-only; no backend writes.
async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const assert = (value, message) => { if (!value) throw new Error(message); };
  const results = [];
  const browser = page.context().browser();
  for (const state of ['empty', 'failed', 'three']) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, colorScheme: 'dark' });
    const target = await context.newPage();
    let release;
    const ready = new Promise(resolve => { release = resolve; });
    const requests = [];
    target.on('request', request => requests.push(request.url()));
    await target.route('**/api/**', async route => {
      assert(['GET', 'OPTIONS'].includes(route.request().method()), 'UI checks must not write to APIs.');
      if (!new URL(route.request().url()).pathname.endsWith('/api/blog/posts')) return route.fulfill({ json: [] });
      await ready;
      if (state === 'failed') return route.fulfill({ status: 503, json: {} });
      return route.fulfill({ json: state === 'empty' ? [] : Array.from({ length: 3 }, (_, index) => ({
        id: String(index), slug: `test-${index}`, status: 'Published',
        title: 'An engineering article title that wraps across two lines', publishedAt: '2026-10-10T08:00:00Z',
      })) });
    });
    await target.route('**/hubs/**', route => route.fulfill({ status: 503, body: '' }));
    try {
      await target.goto(`${baseURL}/en/`);
      await target.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
      await target.evaluate(() => document.fonts.ready);
      const activity = target.locator('#about section[aria-busy]');
      const loadingHeight = (await activity.boundingBox()).height;
      assert(loadingHeight < 100, 'Loading activity must retain its compact natural height.');
      assert(await activity.locator('[aria-hidden=true]').count() > 0, 'Retain the loading animation.');
      const grid = await target.locator('#about .grid').first().boundingBox();
      // Chromium versions differ slightly in emoji/font metrics; reject resizing.
      assert(Math.abs(grid.height - 455.1) < 3, `Preserve the compact ~455px desktop bento; measured ${grid.height}px.`);
      release();
      await target.waitForFunction(() => document.querySelector('#about section[aria-busy]')?.getAttribute('aria-busy') === 'false');
      if (state === 'three') {
        assert(await activity.locator('li').count() === 3, 'Show all three published articles.');
        assert((await activity.boundingBox()).height > loadingHeight, 'Articles must grow naturally without a reserved area.');
      } else assert(await activity.locator('[role=status]').count() === 1, 'Preserve the empty/error state.');
      for (const width of [1440, 390, 320]) {
        await target.setViewportSize({ width, height: 1000 });
        assert(await target.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `No overflow at ${width}px.`);
        assert(await activity.evaluate(e => e.scrollHeight <= e.clientHeight), 'Activity must not clip.');
        await target.screenshot({ path: `artifacts/performance/ssg/ui-${state}-${width}-dark.png` });
      }
      await target.setViewportSize({ width: 1440, height: 1000 });
      await target.emulateMedia({ colorScheme: 'light' });
      await target.waitForFunction(() => document.documentElement.dataset.theme === 'light');
      await target.waitForFunction(() => document.querySelector('.portfolio-page').getAnimations().every(animation => animation.playState !== 'running'));
      await target.screenshot({ path: `artifacts/performance/ssg/ui-${state}-1440-light.png` });
      await target.emulateMedia({ colorScheme: 'dark' });
      await target.waitForFunction(() => document.documentElement.dataset.theme === 'dark');
      await target.waitForFunction(() => document.querySelector('.portfolio-page').getAnimations().every(animation => animation.playState !== 'running'));

      for (const [label, id] of [['Background', 'background'], ['Projects', 'projects'], ['Vault', 'achievements'], ['Contact', 'contact'], ['About', 'about']]) {
        await target.locator('[data-section-toc]').getByRole('button', { name: label, exact: true }).click();
        await target.waitForFunction(id => getComputedStyle(document.querySelector(`[data-section-id="${id}"]`)).visibility === 'visible', id);
        assert(await target.locator(`#${id} h1, #${id} h2, #${id} h3`).count() > 0, `${id} content must be ready.`);
        assert(await target.locator(`#${id} .animate-pulse[aria-busy]`).count() === 0, 'No section skeletons.');
        await target.waitForTimeout(700);
      }
      assert(await target.evaluate(() => document.querySelectorAll('[data-portfolio-island]').length + [...document.querySelectorAll('template[data-portfolio-pane]')].reduce((n, t) => n + t.content.querySelectorAll('[data-portfolio-island]').length, 0)) >= 7, 'Retain independent section roots and all static content.');
      await target.locator('[data-section-id=about]').evaluate(e => { e.scrollTop = e.scrollHeight; e.dispatchEvent(new WheelEvent('wheel', { deltaY: 120, bubbles: true, cancelable: true })); });
      await target.waitForFunction(() => document.querySelector('.portfolio-page').dataset.activeSection === 'background');
      results.push({ state, loadingHeight, compactBentoHeight: grid.height, sectionsReady: true, systemTheme: true, wheel: true });
    } finally { release(); await context.close(); }
  }
  return results;
}
