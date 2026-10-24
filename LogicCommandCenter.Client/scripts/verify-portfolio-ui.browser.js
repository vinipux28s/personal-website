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
      assert(await target.locator('.portfolio-sections-content').count() === 1, 'Preview must serve the current document-scrolling build.');
      await target.evaluate(() => document.fonts.ready);
      const activity = target.locator('#about section[aria-busy]');
      const loadingHeight = (await activity.boundingBox()).height;
      assert(loadingHeight < 100, 'Loading activity must retain its compact natural height.');
      assert(await activity.locator('[aria-hidden=true]').count() > 0, 'Retain the loading animation.');
      const grid = await target.locator('.about-layout').boundingBox();
      assert(grid.height < 600, `The About bento should fit comfortably in the desktop viewport; measured ${grid.height}px.`);
      assert(await target.locator('.about-actions > :first-child').getAttribute('data-portfolio-action') === 'contact', 'Lead with Quick Contact.');
      release();
      await target.waitForFunction(() => document.querySelector('#about section[aria-busy]')?.getAttribute('aria-busy') === 'false');
      const layout = await target.evaluate(() => {
        const intro = document.querySelector('.about-intro');
        const stack = document.querySelector('.about-stack');
        const map = document.querySelector('.about-map');
        const panel = document.querySelector('.about-opportunities');
        const box = el => el.getBoundingClientRect();
        return { intro: box(intro).toJSON(), map: box(map).toJSON(),
          stack: box(stack).toJSON(), panel: box(panel).toJSON() };
      });
      assert(Math.abs(layout.panel.top - layout.intro.top) < 1 && Math.abs(layout.panel.bottom - layout.map.bottom) < 1, 'The opportunity card spans both bento rows.');
      assert(Math.abs(layout.map.width - layout.stack.width) < 1 && Math.abs(layout.map.top - layout.stack.top) < 1 && layout.map.top >= layout.intro.bottom, 'Equal map and stack cards sit below the introduction.');
      if (state === 'three') {
        assert(await activity.locator('li').count() === 2, 'Show only the two latest published articles, even when three are available.');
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
      assert(await target.locator('[data-portfolio-island]').count() >= 7, 'Retain independent section roots and all static content.');
      await target.locator('#background').evaluate(e => e.scrollIntoView({ behavior: 'instant' }));
      await target.waitForFunction(() => document.querySelector('.portfolio-page').dataset.activeSection === 'background');
      results.push({ state, loadingHeight, compactBentoHeight: grid.height, sectionsReady: true, systemTheme: true, wheel: true });
    } finally { release(); await context.close(); }
  }
  return results;
}
