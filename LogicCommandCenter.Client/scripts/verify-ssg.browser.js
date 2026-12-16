// Run against the prerendered build with scripts unavailable, delayed or ready.
async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const errors = [];
  const locales = ['en', 'bg', 'de', 'uk', 'ru'];
  const session = async (options, run) => {
    const context = await page.context().browser().newContext({
      viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', ...options,
    });
    try {
      context.setDefaultTimeout(7500);
      const target = await context.newPage();
      target.on('pageerror', e => errors.push(e.message));
      target.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      await target.route('**/api/**', route => {
        if (new URL(route.request().url()).pathname === '/api/auth/me' && route.request().method() === 'GET') {
          return route.fulfill({ json: { id: 'test', name: 'Test Admin', isAdmin: true } });
        }
        errors.push('Unexpected request during portfolio startup');
        return route.abort();
      });
      return await run(target);
    } finally { await context.close(); }
  };
  await session({ javaScriptEnabled: false }, async target => {
    for (const path of ['/', ...locales.map(locale => '/' + locale + '/')]) {
      const language = path.split('/')[1] || 'en';
      await target.goto(baseURL + path);
      assert((await target.locator('#about h1').innerText()) === 'Oleksandr Vinichenko', path + ' identity');
      assert(await target.locator('html').getAttribute('lang') === language, path + ' language');
      for (const [selector, count] of [['#background-list > li', 5], ['[data-project]', 5], ['[data-award]', 8],
        ['#section-links a', 6], ['.project-card a[href^="https://gitlab.com/"]', 4]]) {
        assert(await target.locator(selector).count() === count, path + ' ' + selector);
      }
      const pdf = '/cv' + (language === 'en' ? '' : '-' + language) + '.pdf';
      assert(await target.locator('a[href="' + pdf + '"]').count() === 2, path + ' static résumé');
      assert(await target.locator('.about-portrait-card img').evaluate(image => image.naturalWidth > 0), path + ' portrait');
      assert(await target.locator('.project-card video[controls]').count() === 1, path + ' native video');
      await target.locator('#section-links a[href="#background"]').click();
      await target.waitForFunction(() => {
        const rect = document.querySelector('#background').getBoundingClientRect();
        return rect.top >= document.querySelector('header').getBoundingClientRect().bottom && rect.top < 150;
      });
      assert(await target.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path + ' no overflow');
    }
  });

  for (const locale of locales) {
    await session({ colorScheme: 'dark' }, async target => {
      let release;
      const gate = new Promise(resolve => { release = resolve; });
      await target.route('**/assets/entry-client-*.js', async route => { await gate; await route.continue(); }, { times: 1 });
      try {
        await target.goto(baseURL + '/' + locale + '/', { waitUntil: 'domcontentloaded' });
        await target.waitForSelector('h1');
        assert(await target.evaluate(() => {
          window.originalHeading = document.querySelector('h1');
          return !document.documentElement.dataset.hydrated && document.documentElement.dataset.theme === 'dark';
        }), locale + ' pre-paint theme');
        await target.locator('[data-theme-toggle]').click();
      } finally { release(); }
      await target.waitForSelector('html[data-hydrated=true][data-theme=light]');
      assert(await target.evaluate(() => window.originalHeading === document.querySelector('h1') &&
        localStorage.getItem('lcc-theme-mode') === 'light'), locale + ' retained DOM and one queued click');
      await target.reload();
      await target.waitForSelector('html[data-hydrated=true][data-theme=light]');
      assert(await target.locator('link[rel=alternate][hreflang]').count() === 6, 'Alternate metadata');
    });
  }
  await session({}, async target => {
    // Drop the entry module until a visitor chooses a different language.
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    await target.route('**/assets/entry-client-*.js', async route => { await gate; await route.continue().catch(() => {}); }, { times: 1 });
    try {
      await target.goto(baseURL + '/en/?source=cv#background', { waitUntil: 'domcontentloaded' });
      await target.locator('[data-locale-toggle]').selectOption('bg');
      await target.waitForURL('**/bg/?source=cv#background', { waitUntil: 'domcontentloaded' });
    } finally { release(); }
    await target.waitForSelector('html[data-hydrated=true][lang=bg]');
    await target.goto(baseURL + '/?source=profile#background');
    await target.waitForURL('**/bg/?source=profile#background');
    await target.waitForSelector('.portfolio-page[data-active-section=background]');
    await target.goto(baseURL + '/auth/callback?token=fixture&source=test#projects');
    await target.waitForURL('**/bg/?source=test#projects');
    await target.waitForSelector('html[data-hydrated=true]');
    assert(await target.evaluate(() => localStorage.getItem('auth_token') === 'fixture'), 'OAuth callback restored session');
    await target.goto(baseURL + '/issues/42');
    await target.waitForURL('**/bg/#contact');
    await target.waitForSelector('.portfolio-page[data-active-section=contact]');
  });
  await session({ colorScheme: 'light' }, async target => {
    await target.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage disabled'); } });
    });
    await target.goto(baseURL + '/');
    await target.waitForSelector('html[lang=en][data-hydrated=true][data-theme=light]');
    await target.emulateMedia({ colorScheme: 'dark' });
    await target.waitForSelector('html[data-theme=dark]');
    await target.locator('[data-theme-toggle]').click();
    await target.waitForSelector('html[data-theme=light]');
    await target.locator('[data-locale-toggle]').selectOption('de');
    await target.waitForSelector('html[lang=de]');
  });
  assert(!errors.length, errors.join('\n'));
  return { static: locales, slowHydration: true, blockedStorage: true, callback: true, redirects: true };
}
