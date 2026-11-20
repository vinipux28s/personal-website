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
    const columns = await page.locator('.background-timeline-list').evaluate(list => getComputedStyle(list).gridTemplateColumns.split(' ').length);
    const ids = await page.locator('.background-entry').evaluateAll(entries => entries.map(entry => entry.dataset.entryId));
    const moveTo = async index => cards.nth(index).evaluate(card => window.scrollTo({ top: card.getBoundingClientRect().top + scrollY - 160, behavior: 'instant' }));
    await moveTo(0);
    await page.waitForFunction(count => window.__timelineReveals.length >= count, columns);
    assert(JSON.stringify(await page.evaluate(() => window.__timelineReveals.slice(0, 3))) === JSON.stringify(ids.slice(0, columns)), `${width}: row reveals in chronology`);
    await page.waitForFunction(id => document.querySelector('.background-entry[data-expanded=true]')?.dataset.entryId === id, ids[columns - 1]);
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.background-entry-card')).opacity === '1');
    assert(await page.locator('.background-disclosure[aria-expanded=true]').count() === 1, `${width}: one automatic expansion`);
    assert(await page.locator('[data-entry-id="' + ids[columns] + '"] .background-entry-card').getAttribute('data-revealed') !== 'true', `${width}: next row still waits`);
    await moveTo(columns);
    await page.waitForFunction(count => window.__timelineReveals.length >= count, columns * 2);
    await page.waitForFunction(id => document.querySelector('.background-entry[data-expanded=true]')?.dataset.entryId === id, ids[columns * 2 - 1]);
    const before = await page.evaluate(() => window.__timelineReveals.length);
    await moveTo(0);
    await page.waitForFunction(() => document.querySelector('.background-entry-card').getBoundingClientRect().top >= 95);
    assert(await page.locator('.background-entry[data-expanded=true]').getAttribute('data-entry-id') === ids[columns * 2 - 1], `${width}: scrolling back does not reopen old cards`);
    await cards.first().locator('button').click();
    assert(await page.locator('.background-entry[data-expanded=true]').getAttribute('data-entry-id') === ids[0], `${width}: manual expansion remains available`);
    assert(await page.evaluate(() => window.__timelineReveals.length) === before, `${width}: manual expansion does not replay entrance`);
    assert(await page.locator('.background-timeline-progress').evaluate(path => getComputedStyle(path).strokeWidth === '3px'), `${width}: accent is thicker`);
    results.push(`${width}px: hidden start, later trigger, ordered fades, one-time automatic expansion, manual control`);
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(baseURL);
  await page.locator('.background-entry-card').first().waitFor({ state: 'attached' });
  assert(await page.locator('.background-entry-card').last().evaluate(card => getComputedStyle(card).opacity === '1'), 'Reduced motion exposes all cards immediately');
  results.push('Reduced motion shows all content immediately');
  return results;
}
