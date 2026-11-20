// Run with Playwright browser_run_code_unsafe(filename) against the client dev server.
async (page, { baseURL = 'http://127.0.0.1:5173' } = {}) => {
  const assert = (value, message) => { if (!value) throw new Error(message); };
  await page.unrouteAll();
  await page.route('**/api/**', route => new URL(route.request().url()).pathname.startsWith('/api/')
    ? route.fulfill({ json: [] }) : route.fallback());
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const results = [];
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(baseURL);
    await page.locator('.background-entry-card').first().waitFor({ state: 'attached' });
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    const cards = page.locator('.background-entry-card');
    assert(await cards.first().evaluate(card => getComputedStyle(card).opacity === '0'), `${width}: cards start hidden`);
    await page.locator('.background-panel').evaluate(panel => window.scrollTo({ top: panel.getBoundingClientRect().top + scrollY - innerHeight * 0.7, behavior: 'instant' }));
    assert(await cards.first().getAttribute('data-revealed') !== 'true', `${width}: section entry does not trigger reveal`);
    await page.evaluate(() => {
      window.__timelineReveals = [];
      new MutationObserver(records => records.forEach(record => {
        if (record.target.dataset.revealed === 'true') window.__timelineReveals.push(record.target.closest('[data-entry-id]').dataset.entryId);
      })).observe(document.querySelector('.background-timeline-list'), { subtree: true, attributes: true, attributeFilter: ['data-revealed'] });
    });
    const ids = await page.locator('.background-entry').evaluateAll(entries => entries.map(entry => entry.dataset.entryId));
    const settle = async () => page.waitForFunction(() => !document.querySelector('.background-timeline').getAnimations({subtree: true}).some(animation => animation.playState === 'running'));
    const moveLine = async (index, before = false) => {
      const target = await page.locator('.background-timeline').evaluate((timeline, {index, before}) => {
        const origin = timeline.getBoundingClientRect();
        const path = timeline.querySelector('[data-timeline-rail]');
        const nodes = timeline.querySelectorAll('.background-entry-node');
        const length = path.getTotalLength();
        const distanceTo = index => {
          const node = nodes[index].getBoundingClientRect();
          const x = node.left + node.width / 2 - origin.left;
          const y = node.top + node.height / 2 - origin.top;
          let nearest = Infinity, distance = 0;
          for (let offset = 0; offset <= length; offset += 1) {
            const point = path.getPointAtLength(offset);
            const error = Math.hypot(point.x - x, point.y - y);
            if (error < nearest) { nearest = error; distance = offset; }
          }
          return distance / length;
        };
        const ratio = before ? (distanceTo(index - 1) + distanceTo(index)) / 2 : Math.min(1, distanceTo(index) + 0.005);
        const start = origin.top + scrollY - innerHeight * 0.35;
        const end = origin.bottom + scrollY - innerHeight * 0.7;
        window.scrollTo({ top: start + (end - start) * ratio, behavior: 'instant' });
        return ratio;
      }, {index, before});
      await page.waitForFunction(target => Math.abs(parseFloat(document.querySelector('.background-timeline-progress').getAttribute('stroke-dasharray')) - target) < 0.003, target);
    };
    await page.waitForFunction(() => document.querySelector('[data-timeline-rail]')?.getAttribute('d')?.length > 5);
    for (let index = 0; index < ids.length; index++) {
      if (index) {
        await moveLine(index, true);
        assert(await cards.nth(index).getAttribute('data-revealed') !== 'true', `${width}/${ids[index]}: waits while line is between dots`);
      }
      await moveLine(index);
      await page.waitForFunction(id => document.querySelector(`[data-entry-id="${id}"] .background-entry-card`).dataset.revealed === 'true', ids[index]);
      await page.waitForFunction(id => document.querySelector('.background-entry[data-expanded=true]')?.dataset.entryId === id, ids[index]);
      await settle();
      assert(JSON.stringify(await page.evaluate(() => window.__timelineReveals)) === JSON.stringify(ids.slice(0, index + 1)), `${width}/${ids[index]}: exactly one reveal per dot`);
      if (index + 1 < ids.length) assert(await cards.nth(index + 1).getAttribute('data-revealed') !== 'true', `${width}: next item stays hidden after focus expansion`);
    }
    const before = await page.evaluate(() => window.__timelineReveals.length);
    await moveLine(0);
    assert(await page.locator('.background-entry[data-expanded=true]').getAttribute('data-entry-id') === ids.at(-1), `${width}: scrolling back does not reopen old cards`);
    await cards.first().locator('button').click();
    assert(await page.locator('.background-entry[data-expanded=true]').getAttribute('data-entry-id') === ids[0], `${width}: manual expansion remains available`);
    assert(await page.evaluate(() => window.__timelineReveals.length) === before, `${width}: manual expansion does not replay entrance`);
    assert(await page.locator('.background-timeline-progress').evaluate(path => getComputedStyle(path).strokeWidth === '3px'), `${width}: accent is thicker`);
    results.push(`${width}px: hidden start, exact path-driven reveals one dot at a time, one-time focus, manual control`);
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(baseURL);
  await page.locator('.background-entry-card').first().waitFor({ state: 'attached' });
  assert(await page.locator('.background-entry-card').last().evaluate(card => getComputedStyle(card).opacity === '1'), 'Reduced motion exposes all cards immediately');
  results.push('Reduced motion shows all content immediately');
  return results;
}
