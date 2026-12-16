// axe-core is a test dependency, loaded from AXE_CORE_PATH only in this browser.
async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const results = [];
  const sections = ['about', 'background', 'projects', 'achievements', 'contact'];
  for (const width of [1440, 390]) for (const theme of ['light', 'dark']) {
    const context = await page.context().browser().newContext({
      viewport: { width, height: width < 600 ? 844 : 900 }, reducedMotion: 'reduce', colorScheme: theme,
    });
    try {
      context.setDefaultTimeout(7500);
      const target = await context.newPage();
      const errors = [];
      target.on('pageerror', error => errors.push(error.message));
      await target.route('**/api/**', route => route.fulfill({ json: [] }));
      await target.route('https://basemaps.cartocdn.com/**', route => route.fulfill({
        contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"/>',
      }));
      await target.goto(baseURL + '/en/');
      await target.waitForSelector('html[data-hydrated=true]');
      await target.addScriptTag({ path: process.env.AXE_CORE_PATH });
      const scan = async label => {
        const violations = await target.evaluate(async () => {
          await document.fonts.ready;
          const result = await axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] });
          return result.violations.map(item => ({ id: item.id, nodes: item.nodes.map(node => [node.target, node.failureSummary]) }));
        });
        assert(!violations.length, JSON.stringify({ width, theme, label, violations }));
      };
      await scan('homepage');
      await target.keyboard.press('Tab');
      assert(await target.locator('.portfolio-skip-link:focus').count() === 1, 'First tab reaches skip link');
      await target.keyboard.press('Enter');
      await target.waitForSelector('#about-heading:focus');
      const menu = target.locator('.navigation-toggle');
      if (await menu.isVisible()) {
        await menu.focus();
        await target.keyboard.press('Enter');
        await target.keyboard.press('Tab');
        await target.waitForSelector('#section-links a:focus');
        await scan('mobile menu');
        await target.keyboard.press('Escape');
        await target.waitForSelector('.navigation-toggle[aria-expanded=false]:focus');
      }
      for (const id of sections) {
        if (await menu.isVisible()) await menu.click();
        await target.locator('#section-links a[href="#' + id + '"]').press('Enter');
        await target.waitForFunction(id => {
          const h = document.querySelector('#' + id + '-heading');
          const rect = h.getBoundingClientRect();
          return h === document.activeElement && h.tabIndex === -1 && rect.top >= document.querySelector('header').getBoundingClientRect().bottom && rect.bottom < innerHeight;
        }, id);
      }
      await target.locator('.map-toggle').click();
      await target.waitForSelector('.leaflet-container');
      await scan('map');
      await target.locator('.map-toggle').click();
      for (const [label, opener, content] of [
        ['gallery', '.project-links button', 'dialog h2'],
        ['award', '.award-highlights button', 'dialog h2'],
        ['contact', '.contact-actions button', 'dialog input'],
        ['chat', '[data-assistant-toggle]', '#assistant-panel textarea'],
      ]) {
        const trigger = target.locator(opener).first();
        await trigger.press('Enter');
        await target.locator(content).first().waitFor();
        await scan(label);
        await target.keyboard.press('Escape');
        await target.locator(content).first().waitFor({ state: 'hidden' });
        await target.waitForFunction(el => document.activeElement === el, await trigger.elementHandle());
      }

      await target.goto(baseURL + '/en/?keyboard-flow=true');
      await target.waitForSelector('html[data-hydrated=true]');
      const visited = new Set();
      let stops = 0;
      for (; stops < 160; stops++) {
        await target.keyboard.press('Tab');
        const focused = await target.evaluate(() => {
          const element = document.activeElement;
          const section = element.closest('[data-section-id]');
          const rect = element.getBoundingClientRect();
          const header = document.querySelector('.portfolio-navigation-dock').getBoundingClientRect();
          return { section: section?.dataset.sectionId, visible: element.checkVisibility(), tag: element.tagName,
            occluded: Boolean(section && (rect.top < header.bottom - 1 || rect.top >= innerHeight)), top: rect.top,
            loop: element.classList.contains('portfolio-skip-link') };
        });
        if (focused.section) {
          visited.add(focused.section);
          assert(focused.visible && !focused.occluded, JSON.stringify({ width, theme, stops, focused }));
        }
        if (visited.size === sections.length && focused.loop) break;
      }
      assert([...visited].join() === sections.join() && stops < 160, 'Keyboard order ' + [...visited].join());
      assert(!errors.length, errors.join('\n'));
      results.push({ width, theme, violations: 0, stops });
    } finally { await context.close(); }
  }
  return results;
}
