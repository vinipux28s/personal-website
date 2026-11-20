// Run with Playwright browser_run_code_unsafe(filename) against the client dev server.
async (page, { baseURL = 'http://127.0.0.1:5173' } = {}) => {
  const assert = (value, message) => { if (!value) throw new Error(message); };
  const baseUrl = baseURL;
  const fixturePattern = '**/src/i18n/data/background.ts*';
  const results = [];
  await page.unrouteAll();
  await page.route('**/api/**', (route) => {
    if (!new URL(route.request().url()).pathname.startsWith('/api/')) return route.fallback();
    return route.fulfill({ json: [] });
  });
  await page.addInitScript(() => {
    localStorage.setItem('lcc-locale', 'en');
    localStorage.setItem('lcc-theme-mode', 'dark');
  });
  const openBackground = async () => {
    await page.locator('#background').waitFor({ state: 'attached' });
    await action({ type: 'scroll_to_background' });
    await page.locator('.background-panel').waitFor();
  };
  const filter = (index) => page.locator('.background-filters button').nth(index);
  const control = (id) => page.locator(`[data-entry-id="${id}"] .background-disclosure`);
  const measureGeometry = async () => page.locator('.background-panel').evaluate(async (panel) => {
    for (let frame = 0; frame < 4; frame++) await new Promise(resolve => requestAnimationFrame(resolve));
    const entries = [...panel.querySelectorAll('.background-entry')];
    const width = panel.querySelector('.background-timeline').clientWidth;
    const columns = width >= 864 ? 3 : width >= 576 ? 2 : 1;
    const boxes = entries.map(el => el.getBoundingClientRect());
    const flowing = boxes.every((box, index) => {
      if (!index) return true;
      const previous = boxes[index - 1];
      const row = Math.floor(index / columns);
      if (index % columns === 0) return box.top > previous.top && Math.abs(box.left - previous.left) < 1;
      return Math.abs(box.top - previous.top) < 1 && (row % 2 === 0 ? box.left > previous.right : box.right < previous.left);
    });
    const timeline = panel.querySelector('.background-timeline');
    const origin = timeline.getBoundingClientRect();
    const path = timeline.querySelector('[data-timeline-rail]');
    const length = path.getTotalLength();
    const points = Array.from({length: Math.ceil(length / 2) + 1}, (_, i) => path.getPointAtLength(Math.min(i * 2, length)));
    const connected = entries.every(entry => {
      const node = entry.querySelector('.background-entry-node').getBoundingClientRect();
      const x = node.left + node.width / 2 - origin.left;
      const y = node.top + node.height / 2 - origin.top;
      const date = entry.querySelector('.background-period').getBoundingClientRect();
      return points.some(point => Math.hypot(point.x - x, point.y - y) < 2)
        && (columns === 1 || date.bottom <= node.top && node.top - date.bottom <= 16);
    });
    const clearOfCards = entries.every(entry => {
      const card = entry.querySelector('.background-entry-card').getBoundingClientRect();
      return points.every(point => point.x + origin.left <= card.left || point.x + origin.left >= card.right
        || point.y + origin.top <= card.top || point.y + origin.top >= card.bottom);
    });
    return {
      noOverflow: panel.scrollWidth <= panel.clientWidth + 1,
      aligned: flowing && connected && clearOfCards,
      targets: [...panel.querySelectorAll('button')].every((el) => el.getBoundingClientRect().height >= 44),
    };
  });
  const geometry = async () => {
    // Viewport/device emulation and reserved row sizing settle through ResizeObserver.
    let layout;
    for (let attempt = 0; attempt < 10; attempt++) {
      layout = await measureGeometry();
      if (layout.aligned) return layout;
    }
    return layout;
  };
  const action = async (detail) => page.evaluate((detail) => {
    window.dispatchEvent(new CustomEvent('lcc:assistant-action', { detail }));
  }, detail);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(baseUrl);
  await openBackground();
  assert(await page.locator('.background-entry').count() === 7, 'Initial history contains seven entries');
  assert(await control('vscpi').getAttribute('aria-expanded') === 'true', 'First entry starts open');
  assert(await page.locator('.background-disclosure[aria-expanded="true"]').count() === 1, 'One initial disclosure');
  assert(await page.locator('.background-filter-count').allTextContents().then(values => values.join(',') === '07,05,02'), 'Filter counts use real entries');
  const internship = page.locator('[data-entry-id="technologica-2026"]');
  await internship.locator('.background-entry-summary').click();
  assert(await control('technologica-2026').getAttribute('aria-expanded') === 'true', 'Summary is part of the disclosure target');
  assert(await internship.getAttribute('data-expanded') === 'true', 'Expanded row is visually grouped');
  await internship.locator('.background-organization').click();
  assert(await control('technologica-2026').getAttribute('aria-expanded') === 'false', 'Company toggles the same disclosure');
  await control('technologica-2026').click();
  assert(await control('technologica-2026').getAttribute('aria-expanded') === 'true', 'Title area toggles the same disclosure');
  const rail = await page.locator('.background-timeline').evaluate((list) => ({
    continuous: Boolean(list.querySelector('[data-timeline-rail]')),
    periods: [...list.querySelectorAll('.background-entry')].every((entry) => entry.querySelector('.background-period')),
    singleButton: [...list.querySelectorAll('.background-entry')].every((entry) => entry.querySelectorAll('button').length === 1),
    skills: [...list.querySelectorAll('.background-entry')].every((entry) => entry.querySelectorAll('.background-skill').length >= 2 && entry.querySelectorAll('.background-skill').length <= 5),
  }));
  assert(rail.continuous && rail.periods && rail.singleButton && rail.skills, 'Continuous spine, visible periods, one disclosure and visible skills');
  await control('technologica-2026').click();
  results.push('Summary disclosure, expanded cards, connected rail segments and visible skill tags');
  assert(JSON.stringify(await page.locator('.background-entry').evaluateAll((entries) => entries.map((entry) => entry.dataset.entryId))) === JSON.stringify(['vscpi', 'atomity', 'coding-kids', 'technologica-2026', 'kharkiv-lyceum', 'vectant', 'technologica-2025']), 'Newest-first chronology');
  await control('technologica-2026').focus();
  await page.keyboard.press('Enter');
  await control('vscpi').click();
  assert(await page.locator('.background-disclosure[aria-expanded="true"]').count() === 1, 'Opening an entry closes the previous entry');
  assert(await control('technologica-2026').getAttribute('aria-expanded') === 'false', 'Single-open accordion');
  assert(await page.locator('#background-description-vscpi').getAttribute('aria-hidden') === 'false', 'Expanded description is accessible');
  await filter(1).click();
  assert(await page.locator('.background-entry').count() === 5, 'Work filter');
  assert(await filter(1).getAttribute('aria-pressed') === 'true', 'Selected filter is announced');
  await filter(2).click();
  assert(await page.locator('.background-entry').count() === 2, 'Education filter');
  await filter(0).click();
  assert(await control('vscpi').getAttribute('aria-expanded') === 'true', 'Filtering preserves the open entry');
  await control('vscpi').focus();
  await page.keyboard.press('Space');
  assert(await control('vscpi').getAttribute('aria-expanded') === 'false', 'Space collapses entry');
  await page.keyboard.press('Space');
  await control('technologica-2026').focus();
  assert(await page.locator('#background-description-technologica-2026').getAttribute('inert') !== null, 'Collapsed description is inert');
  assert(await control('technologica-2026').evaluate((el) => getComputedStyle(el).outlineStyle !== 'none'), 'Keyboard focus is visible');
  for (const id of ['atomity', 'coding-kids']) {
    await control(id).focus();
    await page.keyboard.press('Enter');
    assert(await control(id).getAttribute('aria-expanded') === 'true', `${id}: keyboard opens new role`);
    assert(await page.locator(`#background-description-${id} li`).count() === 3, `${id}: all portfolio bullets`);
  }
  results.push('Filters, chronology, keyboard, disclosures, accessible state and new roles');

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  assert(await page.locator('.background-details').first().evaluate((el) => parseFloat(getComputedStyle(el).transitionDuration) > 0), 'Standard motion has a short expansion transition');
  await control('technologica-2026').click();
  await page.waitForFunction(() => document.querySelector('#background-description-technologica-2026').getBoundingClientRect().height > 0);
  await control('technologica-2026').click();
  await page.waitForFunction(() => document.querySelector('#background-description-technologica-2026').getBoundingClientRect().height === 0);
  await control('vscpi').click();
  assert(await page.locator('.background-scroll-hint').innerText() === 'Scroll to follow the timeline', 'Localized scroll cue');
  const scrollToProgress = async end => page.locator('.background-timeline').evaluate((timeline, end) => {
    const box = timeline.getBoundingClientRect();
    window.scrollTo({ top: window.scrollY + (end ? box.bottom - innerHeight * 0.7 : box.top - innerHeight * 0.75), behavior: 'instant' });
  }, end);
  await scrollToProgress(false);
  await page.waitForFunction(() => parseFloat(document.querySelector('.background-timeline-progress').getAttribute('stroke-dasharray')) < 0.02);
  await scrollToProgress(true);
  await page.waitForFunction(() => parseFloat(document.querySelector('.background-timeline-progress').getAttribute('stroke-dasharray')) > 0.98);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForFunction(() => document.querySelector('.background-timeline-progress').getAttribute('stroke-dasharray') === '1px 1px');
  results.push('Scroll-driven path draws from start to finish; reduced motion immediately completes the path');
  await action({ type: 'scroll_to_section', target: 'about' });
  await openBackground();
  assert(await control('vscpi').getAttribute('aria-expanded') === 'true', 'Section navigation retains disclosure state');
  results.push('Standard-motion expansion/collapse and state retained through section navigation');

  for (const locale of ['en', 'bg', 'de', 'uk', 'ru']) {
    if (await page.locator('html').getAttribute('lang') !== locale) {
      await action({ type: 'switch_language', locale });
      await page.waitForURL(url => url.pathname === `/${locale}/`);
      await openBackground();
    }
    assert(await control('vscpi').getAttribute('aria-expanded') === 'true', `${locale}: expansion retained`);
    const text = await page.locator('.background-panel').innerText();
    assert(!text.includes('undefined') && !text.includes('�'), `${locale}: complete copy`);
    const label = await control('vscpi').evaluate(button => button.getAttribute('aria-label') ?? button.textContent);
    assert(label.includes(await control('vscpi').locator('.background-entry-title').innerText())
      && label.includes(await control('vscpi').locator('.background-organization').innerText()), `${locale}: disclosure name includes its visible localized title and organization`);
    for (const mode of ['light', 'dark']) {
      await action({ type: 'set_theme', mode });
      await page.waitForFunction((mode) => document.documentElement.dataset.theme === mode, mode);
      for (const width of [1440, 768, 390, 320]) {
        await page.setViewportSize({ width, height: 1000 });
        const layout = await geometry();
        assert(layout.noOverflow && layout.aligned && layout.targets, `${locale}/${mode}/${width}: ${JSON.stringify(layout)}`);
      }
    }
  }
  results.push('40 locale/theme/viewport combinations; expansion retained across languages and themes');
  await action({ type: 'switch_language', locale: 'en' });
  assert(await page.locator('.background-details').first().evaluate((el) => getComputedStyle(el).transitionDuration === '0s'), 'Reduced motion removes expansion transition');
  await page.setViewportSize({ width: 720, height: 500 });
  const zoom = await page.context().newCDPSession(page);
  await zoom.send('Emulation.setDeviceMetricsOverride', { width: 720, height: 500, deviceScaleFactor: 2, mobile: false, scale: 0.5 });
  const zoomLayout = await geometry();
  assert(zoomLayout.noOverflow && zoomLayout.aligned && zoomLayout.targets, '200% equivalent scaled viewport');
  await zoom.send('Emulation.clearDeviceMetricsOverride');
  await zoom.detach();
  results.push('Reduced motion and 200% equivalent viewport');

  const fixture = async (empty) => {
    await page.route(fixturePattern, async (route) => {
      const response = await route.fetch();
      const original = await response.text();
      const signature = 'export function getBackgroundTimelineItems(locale) {';
      assert(original.includes(signature), 'Fixture targets the actual timeline getter');
      const body = original.replace(signature, 'function getOriginalBackgroundTimelineItems(locale) {');
      const replacement = empty ? 'return [];' : `const entries = getOriginalBackgroundTimelineItems(locale); return Array.from({length:15}, (_, index) => ({ ...entries[index % entries.length], id: 'fixture-' + index, title: 'A very long educational institution or engineering position with an unbroken identifier ' + 'LongName'.repeat(12), description: entries[index % entries.length].description.repeat(6), summary: entries[index % entries.length].summary.repeat(3), details: entries[index % entries.length].details.map(detail => detail.repeat(6)) }));`;
      await route.fulfill({ response, body: body + '\nexport function getBackgroundTimelineItems(locale) { ' + replacement + ' }' });
    });
    await page.reload();
    await openBackground();
  };
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await fixture(false);
    assert(await page.locator('.background-entry').count() === 15, 'Long history fixture');
    await control('fixture-0').click();
    await control('fixture-14').click();
    await control('fixture-14').scrollIntoViewIfNeeded();
    const last = await control('fixture-14').boundingBox();
    const viewportHeight = await page.evaluate(() => window.innerHeight);
    assert(last && last.y >= -1 && last.y + last.height <= viewportHeight + 1, `Last entry can be reached in section scroller: ${JSON.stringify(last)}, viewport ${viewportHeight}`);
    const longLayout = await geometry();
    assert(longLayout.noOverflow && longLayout.aligned, 'Long names and descriptions fit');
    await page.locator('#background').evaluate((section) => {
      const scroller = document.documentElement;
      if (!(scroller.scrollHeight > scroller.clientHeight && scroller.scrollTop > 0)) throw new Error('Document scroller does not own long history');
    });
    await page.unroute(fixturePattern);
    await fixture(true);
    assert(await page.locator('.background-entry').count() === 0, 'Empty fixture');
    assert(await page.locator('.background-empty').innerText() === 'No entries in this category yet.', 'Empty explanation');
    results.push('15 entries, long titles/descriptions, final entry reachability, empty history');
  } finally {
    await page.unroute(fixturePattern);
    await page.reload();
    await openBackground();
  }
  return results;
}
