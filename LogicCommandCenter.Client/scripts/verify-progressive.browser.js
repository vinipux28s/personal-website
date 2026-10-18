// Playwright MCP: public read fixtures only, no email/API writes.
async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const context = await page.context().browser().newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' });
  context.setDefaultTimeout(15000);
  const target = await context.newPage();
  const assert = (value, message) => { if (!value) throw new Error(message); };
  const errors = [];
  const requests = [];
  target.on('pageerror', error => errors.push(error.message));
  target.on('console', message => { if (message.type() === 'error' && /hydrat|match|Cannot activate/i.test(message.text())) errors.push(message.text()); });
  target.on('request', request => requests.push(request.url()));
  await target.route('**/api/**', route => {
    assert(['GET', 'OPTIONS'].includes(route.request().method()), 'Checks must not write API data.');
    return route.fulfill({ json: [] });
  });
  await target.route('**/hubs/**', route => route.fulfill({ status: 503, body: '' }));
  await target.route('**/recaptcha/**', route => route.fulfill({ contentType: 'application/javascript', body: '' }));
  try {
    await target.goto(`${baseURL}/en/`);
    await target.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
    await target.waitForTimeout(500);
    assert(!requests.some(url => /portfolio-island-client|InteractiveMap|FeedbackSection|recaptcha/.test(url)), 'Startup must not evaluate offscreen React/Leaflet/CAPTCHA.');
    for (const id of ['background', 'projects', 'achievements', 'contact']) {
      assert(await target.locator(`template[data-portfolio-pane=${id}]`).evaluate(template => template.content.querySelector('h2,h3')), `${id} must already contain parsed content.`);
    }
    await target.evaluate(() => {
      window.__hero = document.querySelector('#about h1');
      window.__backgroundHeading = document.querySelector('template[data-portfolio-pane=background]').content.querySelector('h2');
    });
    await target.locator('#section-toc-background').click();
    await target.waitForFunction(() => document.querySelector('.portfolio-page').dataset.activeSection === 'background');
    await target.locator('[data-portfolio-island=background][data-island-ready=true]').waitFor();
    assert(await target.evaluate(() => window.__backgroundHeading === document.querySelector('#background h2')), 'Island hydration must retain the parsed heading.');
    await target.locator('#section-toc-about').click();
    await target.waitForFunction(() => document.querySelector('.portfolio-page').dataset.activeSection === 'about');
    assert(await target.evaluate(() => window.__hero === document.querySelector('#about h1')), 'Returning to About must restore the same hero node.');
    const toolbar = target.locator('[data-section-toc]');
    await toolbar.focus();
    await target.keyboard.press('ArrowRight');
    assert(await toolbar.getAttribute('aria-activedescendant') === 'section-toc-background', 'Keyboard selection must update.');
    await target.keyboard.press('Escape');
    await target.locator('[data-section-id=about]').evaluate(element => { element.scrollTop = element.scrollHeight; });
    await target.locator('.leaflet-container').waitFor();
    assert(await target.locator('style').filter({ hasText: '.custom-marker' }).count() === 0, 'Map theme must not replace a live stylesheet.');
    await target.locator('[data-section-id=about]').evaluate(element => { element.scrollTop = 0; });
    await target.getByRole('button', { name: 'Quick Contact', exact: true }).click();
    const email = target.locator('form input[type=email]');
    await email.waitFor();
    assert(await target.locator('script[data-contact-captcha]').count() === 0, 'Opening contact must not request CAPTCHA.');
    await email.focus();
    await target.locator('script[data-contact-captcha]').waitFor({ state: 'attached' });
    await email.blur(); await email.focus();
    assert(await target.locator('script[data-contact-captcha]').count() === 1, 'Form intent must load CAPTCHA once.');
    assert(errors.length === 0, errors.join('\n'));
    return 'Parsed panes, preserved nodes, independent hydration, native keyboard navigation, viewport map and intent-only CAPTCHA passed.';
  } finally { await context.close(); }
}
