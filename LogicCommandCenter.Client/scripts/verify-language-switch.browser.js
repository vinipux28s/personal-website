// Run with scripts/run-browser-checks.mjs against a production preview. No API writes.
async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const browser = page.context().browser();
  const assert = (value, message) => { if (!value) throw new Error(message); };
  const results = [];
  for (const width of [390, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    const target = await context.newPage();
    const errors = [];
    const navigations = [];
    target.on('pageerror', error => errors.push(error.message));
    target.on('console', message => { if (message.type() === 'error' && /hydrat|Cannot activate/.test(message.text())) errors.push(message.text()); });
    await target.route('**/api/**', route => {
      assert(['GET', 'OPTIONS'].includes(route.request().method()), 'Checks must never write API data.');
      return route.fulfill({ json: new URL(route.request().url()).pathname === '/api/blog/posts' ? [{ id: 'locale-post', slug: 'locale-post', title: 'Locale fixture', status: 'Published', publishedAt: '2026-10-01T12:00:00Z' }] : [] });
    });
    await target.route('**/hubs/**', route => route.fulfill({ status: 503, body: '' }));
    await target.route('**/recaptcha/**', route => route.fulfill({ body: '', contentType: 'application/javascript' }));
    const waitLocale = locale => target.waitForFunction(value => document.documentElement.lang === value && document.querySelector('[data-locale-toggle]').getAttribute('aria-busy') !== 'true', locale);
    try {
      await target.goto(`${baseURL}/en/?campaign=locale`);
      await target.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
      const expected = {};
      for (const locale of ['en', 'bg', 'de', 'uk', 'ru']) {
        const response = await context.request.get(`${baseURL}/${locale}/`);
        expected[locale] = await target.evaluate(markup => {
          const doc = new DOMParser().parseFromString(markup, 'text/html');
          const background = doc.querySelector('template[data-deferred-section=background]').content;
          return {
            hero: doc.querySelector('#about h1').textContent,
            background: background.querySelector('#background-heading').textContent,
            language: doc.querySelector('[data-locale-toggle]').getAttribute('aria-label'),
            cv: doc.querySelector('a[href^="/cv.html"]').getAttribute('href'),
          };
        }, await response.text());
      }
      await target.locator('[data-portfolio-island=activity] li').waitFor();
      await target.locator('[data-site-controls-trigger]').click();
      await target.evaluate(() => {
        window.__localeNodes = [document.querySelector('#about h1'), document.querySelector('#about img'), document.querySelector('canvas'), document.querySelector('[data-section-toc]'), document.querySelector('[data-site-controls]')];
        window.__localeAnimations = [];
        document.addEventListener('animationstart', event => { if (event.target.hasAttribute('data-portfolio-enter')) window.__localeAnimations.push(event.animationName); });
      });
      target.on('request', request => { if (request.isNavigationRequest() && request.frame() === target.mainFrame()) navigations.push(request.url()); });
      for (const locale of ['bg', 'de', 'uk', 'ru', 'en']) {
        await target.locator('[data-locale-toggle]').click();
        await waitLocale(locale);
        assert(new URL(target.url()).pathname === `/${locale}/`, 'URL and language must commit together.');
        assert(new URL(target.url()).search === '?campaign=locale', 'Retain query parameters.');
        assert(await target.locator('#about h1').textContent() === expected[locale].hero, 'Hero copy must match the prerendered locale.');
        assert(await target.locator('[data-locale-toggle]').getAttribute('aria-label') === expected[locale].language, 'Translate accessible control labels.');
        assert(await target.locator('a[href^="/cv.html"]').getAttribute('href') === expected[locale].cv, 'Translate the CV destination.');
        assert(await target.evaluate(() => window.__localeNodes.every(node => node.isConnected)), 'Retain hero, portrait, canvas, navigation, and control nodes.');
        assert(await target.locator('[data-portfolio-island=activity] li').count() === 1, 'Keep loaded activity posts.');
        assert(await target.locator('link[rel=canonical]').getAttribute('href') === `https://oleksandr-vinichenko.com/${locale}/`, 'Canonical URL follows locale.');
        assert(await target.evaluate(() => localStorage.getItem('lcc-locale')) === locale, 'Persist the committed preference.');
        assert(await target.locator('[data-site-controls-trigger]').getAttribute('aria-expanded') === 'true', 'Keep controls expanded.');
        assert(await target.evaluate(() => {
          const template = document.querySelector('template[data-deferred-section=background]');
          return template && !template.content.querySelector('[data-island-ready=true]');
        }), 'Changing language keeps offscreen sections inert.');
        assert(await target.evaluate(() => document.querySelector('template[data-deferred-section=background]').content.querySelector('#background-heading').textContent) === expected[locale].background, 'Translate the inert section before keyboard/scroll attachment.');
      }
      assert(await target.evaluate(() => window.__localeAnimations.length) === 0, 'Language changes must not replay page entrances.');
      // A cold island must translate now and hydrate later without mismatches.
      await target.locator('[data-locale-toggle]').click(); await waitLocale('bg');
      await target.locator('#section-toc-background').click();
      await target.locator('[data-portfolio-island=background][data-island-ready=true]').waitFor();
      assert(await target.locator('#background-heading').textContent() === expected.bg.background, 'Cold island must hydrate in the selected language.');
      await target.locator('.background-filters button').nth(1).click();
      await target.locator('.background-disclosure').nth(1).click();
      const expanded = await target.locator('.background-entry[data-expanded=true]').getAttribute('data-entry-id');
      await target.evaluate(() => window.scrollBy({ top: 120, behavior: 'instant' }));
      await target.waitForTimeout(200);
      const scroll = await target.locator('[data-section-id=background]').evaluate(element => element.getBoundingClientRect().top);
      await target.locator('[data-locale-toggle]').click(); await waitLocale('de');
      await target.waitForFunction(text => document.getElementById('background-heading').textContent === text, expected.de.background);
      assert(await target.locator('.background-filters button').nth(1).getAttribute('aria-pressed') === 'true', 'Keep the selected timeline filter.');
      assert(await target.locator('.background-entry[data-expanded=true]').getAttribute('data-entry-id') === expanded, 'Keep the open timeline entry.');
      assert(Math.abs(await target.locator('[data-section-id=background]').evaluate(element => element.getBoundingClientRect().top) - scroll) < 4, 'Keep document reading position within the section.');
      assert(await target.locator('.portfolio-page').getAttribute('data-active-section') === 'background', 'Keep the active section.');
      assert(new URL(target.url()).hash === '#background', 'Language URLs retain the selected section.');
      await target.goBack(); await waitLocale('bg');
      await target.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const backPosition = await target.locator('[data-section-id=background]').evaluate(element => element.getBoundingClientRect().top);
      assert(Math.abs(backPosition - scroll) < 4, `Language Back must retain reading position: ${JSON.stringify({ width, expected: scroll, actual: backPosition })}`);
      await target.goForward(); await waitLocale('de');
      await target.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const forwardPosition = await target.locator('[data-section-id=background]').evaluate(element => element.getBoundingClientRect().top);
      assert(Math.abs(forwardPosition - scroll) < 4, `Language Forward must retain reading position: ${JSON.stringify({ width, expected: scroll, actual: forwardPosition })}`);
      assert(await target.locator('.background-filters button').nth(1).getAttribute('aria-pressed') === 'true', 'History must keep widget state.');
      await target.screenshot({ path: `../artifacts/language-switch-${width}.png` });
      // Assistant requests use the same switch and preserve an open form draft.
      await target.evaluate(() => window.dispatchEvent(new CustomEvent('lcc:assistant-action', { detail: { type: 'open_contact_modal' } })));
      const name = target.locator('form input[name=name]');
      await name.waitFor(); await name.fill('Retained draft');
      await target.evaluate(() => window.dispatchEvent(new CustomEvent('lcc:assistant-action', { detail: { type: 'switch_language', locale: 'uk' } })));
      await waitLocale('uk');
      assert(await name.inputValue() === 'Retained draft', 'Keep open panel form state.');
      assert(navigations.length === 0, `Language switching must not navigate documents: ${navigations.join(', ')}`);
      assert(errors.length === 0, errors.join('\n'));
      results.push(`${width}px: five locales, retained nodes/activity/filter/disclosure/scroll/draft, cold hydration, assistant and history`);
    } finally { await context.close(); }
  }
  // Hold and fail a translation request: old UI remains visible, then retry works.
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const target = await context.newPage();
  await target.route('**/api/**', route => route.fulfill({ json: [] }));
  try {
    await target.goto(`${baseURL}/en/`);
    await target.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
    await target.locator('[data-site-controls-trigger]').click();
    let release;
    const held = new Promise(resolve => { release = resolve; });
    await target.route('**/bg/', async route => { await held; await route.fulfill({ status: 503, body: 'Unavailable' }); });
    await target.locator('[data-locale-toggle]').click();
    await target.waitForFunction(() => document.querySelector('[data-locale-toggle]').getAttribute('aria-busy') === 'true');
    assert(await target.locator('#about h1').isVisible() && new URL(target.url()).pathname === '/en/', 'Pending translation must retain the current page and URL.');
    release();
    await target.waitForFunction(() => document.querySelector('[data-locale-toggle]').getAttribute('aria-busy') !== 'true');
    assert(await target.locator('#about h1').isVisible() && new URL(target.url()).pathname === '/en/', 'Failed translation must retain the current page and URL.');
    await target.unroute('**/bg/');
    await target.locator('[data-locale-toggle]').click();
    await target.waitForFunction(() => document.documentElement.lang === 'bg');
    results.push('Slow/failing translation keeps content visible and retry succeeds');
    let releaseStale;
    const stale = new Promise(resolve => { releaseStale = resolve; });
    await target.route('**/de/', async route => { await stale; await route.continue(); });
    await target.locator('[data-locale-toggle]').click();
    await target.waitForFunction(() => document.querySelector('[data-locale-toggle]').getAttribute('aria-busy') === 'true');
    await target.evaluate(() => window.dispatchEvent(new CustomEvent('lcc:assistant-action', { detail: { type: 'switch_language', locale: 'uk' } })));
    await target.waitForFunction(() => document.documentElement.lang === 'uk');
    releaseStale();
    await target.waitForTimeout(500);
    assert(await target.locator('html').getAttribute('lang') === 'uk' && new URL(target.url()).pathname === '/uk/', 'An older response must not overwrite a newer language intent.');
    results.push('Latest language request wins over delayed responses');
  } finally { await context.close(); }
  return results;
}
