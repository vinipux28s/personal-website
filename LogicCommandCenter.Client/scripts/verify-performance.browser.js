// Run with Playwright MCP browser_run_code_unsafe(filename). No API writes.
async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const context = await page.context().browser().newContext({ viewport: { width: 390, height: 844 } });
  const target = await context.newPage();
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  const posts = Array.from({ length: 3 }, (_, index) => ({
    id: String(index), slug: `performance-${index}`, status: 'Published',
    title: 'A long engineering article title that wraps onto two lines',
    publishedAt: '2026-10-10T08:00:00Z',
  }));
  let release;
  const ready = new Promise(resolve => { release = resolve; });
  const requests = [];
  await target.route('**/api/blog/posts*', async route => {
    assert(route.request().method() === 'GET', 'Performance check must only read posts.');
    await ready;
    await route.fulfill({ json: posts });
  });
  target.on('request', request => requests.push(request.url()));
  try {
    await target.goto(`${baseURL}/en/`);
    const activity = target.locator('#about section[aria-busy]');
    await activity.waitFor();
    const before = await activity.boundingBox();
    assert(!requests.some(url => /recaptcha|fonts\.googleapis|fonts\.cdnfonts|SystemStatus/.test(url)), 'Hidden panels, CAPTCHA and external fonts must stay off the initial critical path.');
    assert(before.height < 100, 'The activity loading state must use its original compact intrinsic height.');
    for (const id of ['background', 'projects', 'achievements', 'contact']) {
      assert(await target.locator(`[data-section-id=${id}] h2, [data-section-id=${id}] h3`).count() > 0, `${id} content must be parsed before navigation.`);
      assert(await target.locator(`#${id} .animate-pulse[aria-busy]`).count() === 0, `${id} must not contain a section-loading skeleton.`);
    }
    for (const [label, id] of [['Background', 'background'], ['Projects', 'projects'], ['Vault', 'achievements'], ['Contact', 'contact'], ['About', 'about']]) {
      await target.locator('[data-section-toc]').getByRole('button', { name: label, exact: true }).click();
      await target.waitForFunction(sectionId => {
        const heading = document.querySelector('[data-section-id="' + sectionId + '"] [data-section-heading]');
        const box = heading?.getBoundingClientRect();
        return sectionId === 'about' ? scrollY < 2 : box && Math.abs(box.top - parseFloat(getComputedStyle(heading).scrollMarginTop)) < 6;
      }, id);
      assert(await target.locator(`#${id} .animate-pulse[aria-busy]`).count() === 0, `Navigation to ${id} must show ready content.`);
    }
    const portrait = target.locator('#about img[alt="Oleksandr Vinichenko"]');
    assert(await portrait.getAttribute('fetchpriority') === 'high', 'Prioritize the portrait.');
    assert(await portrait.getAttribute('width') === '144' && await portrait.getAttribute('height') === '144', 'Reserve portrait dimensions.');
    release();
    await activity.locator('li').last().waitFor();
    const after = await activity.boundingBox();
    assert(after.height > before.height, 'Activity must grow naturally with its content rather than reserve a larger fixed region.');
    assert(await activity.evaluate(element => element.scrollHeight <= element.clientHeight), 'Post titles must fit without clipping.');
    await target.evaluate(() => window.scrollTo({ top: 750, behavior: 'instant' }));
    await target.locator('.leaflet-container').waitFor();
    await target.getByRole('button', { name: 'Live Status', exact: true }).click();
    await target.getByText('Command Center', { exact: true }).waitFor();
    await target.getByRole('button', { name: 'Close', exact: true }).click();
    await target.getByRole('button', { name: 'Live Status', exact: true }).click();
    await target.getByText('Command Center', { exact: true }).waitFor();
    await target.getByRole('button', { name: 'Close', exact: true }).click();
    await target.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await target.getByRole('button', { name: 'Quick Contact', exact: true }).first().click();
    await target.locator('form input[type="email"]').waitFor();
    assert(await target.locator('script[data-contact-captcha]').count() === 0, 'Opening contact must not load CAPTCHA.');
    await target.locator('form input[type="email"]').focus();
    await target.locator('script[data-contact-captcha]').waitFor({ state: 'attached' });
    assert(await target.locator('script[data-contact-captcha]').count() === 1, 'Load CAPTCHA once on form intent.');
    for (const width of [320, 390, 1440]) {
      await target.setViewportSize({ width, height: 1000 });
      assert(await target.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `No page overflow at ${width}px.`);
    }
    return 'Parsed sections, no section-loading skeletons, compact intrinsic activity sizing, portrait hints, map, status reopening, intent-only CAPTCHA and responsive widths passed.';
  } finally {
    release();
    await context.close();
  }
}
