// Hold deferred CSS and the carousel module independently to expose the real
// prerendered layout, then verify that Embla takes ownership without moving it.
async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  const results = [];
  const browser = page.context().browser();
  const scenarios = [];
  for (const theme of ['dark', 'light']) for (const locale of ['en', 'bg', 'de', 'uk', 'ru'])
    for (const width of [390, 1440]) scenarios.push({ theme, locale, width });
  for (const width of [320, 639, 640, 767, 768]) scenarios.push({ theme: 'dark', locale: 'en', width });
  for (const width of [390, 1440]) scenarios.push({ theme: 'dark', locale: 'en', width, coldClick: true });

  const measure = target => target.locator('.project-gallery-viewport').evaluate(viewport => {
    const bounds = viewport.getBoundingClientRect();
    return {
      center: bounds.width / 2,
      cards: [...viewport.querySelectorAll('.embla__slide')].map(card => {
        const rect = card.getBoundingClientRect();
        return { x: rect.x - bounds.x, y: rect.y - bounds.y, width: rect.width, height: rect.height };
      }),
    };
  });
  const same = (before, after, phase) => {
    assert(before.cards.length === after.cards.length, `${phase}: retain every card`);
    before.cards.forEach((card, index) => {
      for (const field of ['x', 'y', 'width', 'height']) assert(Math.abs(card[field] - after.cards[index][field]) < 1,
        `${phase}: card ${index} ${field} changed from ${card[field]} to ${after.cards[index][field]}`);
    });
  };

  for (const { theme, locale, width, coldClick = false } of scenarios) {
    const context = await browser.newContext({ viewport: { width, height: 950 }, reducedMotion: 'reduce' });
    await context.addInitScript(theme => localStorage.setItem('lcc-theme-mode', theme), theme);
    const target = await context.newPage();
    const errors = [];
    target.on('pageerror', error => errors.push(error.message));
    target.on('console', message => { if (message.type() === 'error' && /hydrat|Cannot activate/i.test(message.text())) errors.push(message.text()); });
    let releaseCss, releaseModule;
    const cssGate = new Promise(resolve => { releaseCss = resolve; });
    const moduleGate = new Promise(resolve => { releaseModule = resolve; });
    let moduleRequested = false;
    await target.route('**/assets/*.css', async route => { await cssGate; await route.continue(); });
    await target.route('**/assets/ProjectSlider-*.js', async route => { moduleRequested = true; await moduleGate; await route.continue(); });
    await target.route('**/api/**', route => route.fulfill({ json: [] }));
    await target.route('**/hubs/**', route => route.abort());
    try {
      await target.goto(`${baseURL}/${locale}/`);
      await target.locator('#section-toc-projects').click();
      const host = target.locator('[data-portfolio-island=projects]');
      await host.locator('.project-gallery-viewport').waitFor();
      await target.evaluate(() => document.fonts.ready);
      const before = await measure(target);
      assert(Math.abs(before.cards[0].x + before.cards[0].width / 2 - before.center) < 1, `${theme}/${locale}/${width}: first paint must be centered`);
      assert(await host.getAttribute('data-island-ready') !== 'true', 'Fixture must measure unhydrated markup');
      assert(await host.locator('button:has(.lucide-chevron-right)').isEnabled(), 'First next action is available before hydration');
      if (coldClick) await host.locator('button:has(.lucide-chevron-right)').click();
      if (locale === 'ru' && width === 1440 && theme === 'dark') await target.screenshot({ path: 'artifacts/carousel-before-hydration.png' });
      releaseCss();
      await target.waitForFunction(() => [...document.styleSheets].some(sheet => sheet.href?.includes('/assets/')));
      // A module request proves the stylesheet load and framework preparation finished.
      for (let attempt = 0; !moduleRequested && attempt < 100; attempt++) await target.waitForTimeout(50);
      assert(moduleRequested, 'Carousel module should be requested after styles load');
      await target.evaluate(() => document.fonts.ready);
      same(before, await measure(target), 'Deferred stylesheet');
      releaseModule();
      await target.waitForFunction(() => document.querySelector('[data-portfolio-island=projects]')?.dataset.islandReady === 'true');
      if (coldClick) {
        await target.waitForFunction(() => document.querySelectorAll('.project-gallery-dot')[1]?.hasAttribute('aria-current'));
      } else {
        for (let frame = 0; frame < 5; frame++) {
          await target.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)));
          same(before, await measure(target), 'Hydration frame');
        }
      }
      if (locale === 'ru' && width === 1440 && theme === 'dark') await target.screenshot({ path: 'artifacts/carousel-after-hydration.png' });
      if (locale === 'en' && width === 1440 && !coldClick) {
        await target.setViewportSize({ width: 390, height: 950 });
        await target.waitForTimeout(150);
        const resized = await measure(target);
        assert(Math.abs(resized.cards[0].x + resized.cards[0].width / 2 - resized.center) < 1, 'Reinitialization keeps the first card centered after resizing');
      }
      assert(errors.length === 0, errors.join('\n'));
      results.push(`${theme}/${locale}/${width}: ${coldClick ? 'first click survives deferred hydration' : 'stable before CSS, after CSS and through hydration'}`);
    } finally { releaseCss(); releaseModule(); await context.close(); }
  }
  return results;
}
