// AXE is a verification tool, not a shipped dependency. Set AXE_CORE_PATH.
async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const assert = (value, message) => { if (!value) throw new Error(message); };
  const results = [];
  for (const width of [1440, 390]) for (const theme of ['dark', 'light']) {
    const context = await page.context().browser().newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    const target = await context.newPage();
    const errors = [];
    target.on('pageerror', error => errors.push(error.message));
    await target.route('**/api/**', route => route.fulfill({ json: [] }));
    await target.route('**/hubs/**', route => route.abort());
    await target.addInitScript(theme => localStorage.setItem('lcc-theme-mode', theme), theme);
    try {
      await target.goto(`${baseURL}/en/`);
      await target.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
      const ids = ['about', 'background', 'projects', 'achievements', 'contact'];
      const violations = [];
      for (const id of ids) {
        await target.locator(`#section-toc-${id}`).click();
        await target.waitForFunction(id => {
          const h = document.querySelector(`[data-section-id="${id}"] [data-section-heading]`);
          return h === document.activeElement && h.getBoundingClientRect().top >= document.querySelector('.portfolio-navigation-dock').getBoundingClientRect().bottom && h.getBoundingClientRect().bottom < innerHeight;
        }, id);
        assert(await target.locator(`#${id}-heading`).getAttribute('tabindex') === '-1', 'Heading focus must not add a Tab stop.');
        if (id !== 'about') await target.locator(`[data-portfolio-island=${id}][data-island-ready=true]`).waitFor();
        await target.addScriptTag({ path: process.env.AXE_CORE_PATH });
        const findings = await target.evaluate(async id => (await axe.run({ include: [[`[data-section-id=${id}]`], ['.portfolio-navigation-dock']] }, {
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
        })).violations.map(item => ({ id: item.id, nodes: item.nodes.map(node => ({ target: node.target, summary: node.failureSummary })) })), id);
        violations.push(...findings.map(finding => ({ section: id, ...finding })));
        if (id === 'about' || id === 'projects') await target.screenshot({ path: `../artifacts/startup-accessibility/${width}-${theme}-${id}.png` });
      }
      violations.push(...await target.evaluate(async () => (await axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
      })).violations.map(item => ({ section: 'document', id: item.id, nodes: item.nodes.map(node => ({ target: node.target, summary: node.failureSummary })) }))));
      assert(violations.length === 0, JSON.stringify({ width, theme, violations }));
      const controls = await target.locator('.project-gallery button').evaluateAll(buttons => buttons.map(button => ({
        name: button.getAttribute('aria-label'), width: button.getBoundingClientRect().width, height: button.getBoundingClientRect().height,
      })));
      assert(controls.every(button => button.name && button.width >= 44 && button.height >= 44), JSON.stringify(controls));
      // Reload to exercise keyboard entry across still-inert template boundaries.
      await target.goto(`${baseURL}/en/?keyboard-flow=true`);
      await target.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
      await target.evaluate(() => { document.body.tabIndex = -1; document.body.focus(); });
      const visited = new Set();
      let stops = 0;
      for (; stops < 220; stops++) {
        await target.keyboard.press('Tab');
        const focused = await target.evaluate(() => {
          const element = document.activeElement;
          const section = element.closest('[data-section-id]');
          const rect = element.getBoundingClientRect();
          const header = document.querySelector('.portfolio-navigation-dock').getBoundingClientRect();
          return { section: section?.dataset.sectionId, visible: element.checkVisibility(), tag: element.tagName,
            occluded: Boolean(section && rect.top < header.bottom - 1), top: rect.top,
            loop: element.classList.contains('portfolio-skip-link') };
        });
        if (focused.section) {
          visited.add(focused.section);
          assert(focused.visible && !focused.occluded, JSON.stringify({ width, theme, stops, focused }));
        }
        if (visited.size === 5 && focused.loop) break;
      }
      assert(visited.size === 5, `Keyboard flow skipped a section: ${JSON.stringify([...visited])}`);
      assert([...visited].join() === ids.join(), `Keyboard order differs from the document: ${JSON.stringify([...visited])}`);
      assert(errors.length === 0, JSON.stringify(errors));
      results.push({ width, theme, axeViolations: 0, documentScan: true, keyboardSections: [...visited], tabStops: stops, headingFocus: true, galleryTargets: true });
    } finally { await context.close(); }
  }
  return results;
}
