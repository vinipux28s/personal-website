// Playwright MCP browser_run_code_unsafe(filename). All API responses are fixtures.
async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const browser = page.context().browser();
  const base = baseURL;
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  const locales = ['en', 'bg', 'de', 'uk', 'ru'];
  const results = [];
  const contexts = [];
  const create = async options => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, ...options });
    context.setDefaultTimeout(15000);
    contexts.push(context);
    const target = await context.newPage();
    const errors = [];
    target.on('pageerror', error => errors.push(error.message));
    target.on('console', message => {
      if (message.type() === 'error' && /Hydration|hydrated|didn't match|does not match/.test(message.text())) errors.push(message.text());
    });
    await target.route('**/api/**', async route => {
      assert(route.request().method() === 'GET' || route.request().method() === 'OPTIONS', 'SSG checks must not write API data.');
      const path = new URL(route.request().url()).pathname;
      if (path === '/api/auth/me') return route.fulfill({ json: { id: 'test', name: 'Test Admin', isAdmin: true } });
      if (path === '/api/systemstatus') return route.fulfill({ json: { gtd: { tasksCompleted: 0, totalTasks: 0, velocityPercentage: 0 }, gym: { recentPRs: [], currentStreak: 0, recoveryPercentage: 0 }, timestamp: '2026-10-11T00:00:00Z' } });
      if (path === '/api/systemstatus/github') return route.fulfill({ json: { commitStats: { totalCommits: 0, trend: '0%' }, codingStreak: { currentStreak: 0, longestStreak: 0, recentContributions: [] }, buildStatuses: [], recentActivities: [] } });
      return route.fulfill({ json: [] });
    });
    await target.route('**/hubs/**', route => route.fulfill({ status: 503, body: '' }));
    return { context, target, errors };
  };
  try {
    for (const locale of locales) {
      const { context, target } = await create({ javaScriptEnabled: false });
      await target.goto(`${base}/${locale}/`);
      assert(await target.locator('#about h1').innerText(), `${locale} must contain a static hero.`);
      assert(await target.locator('html').getAttribute('lang') === locale, `${locale} HTML language must match.`);
      for (const id of ['background', 'projects', 'achievements', 'contact']) {
        assert(await target.locator(`#${id} h2, #${id} h3`).count() > 0, `${locale}/${id} must already be rendered.`);
      }
      assert(await target.locator('#about img[alt="Oleksandr Vinichenko"]').evaluate(image => image.naturalWidth > 0), 'Portrait must load without JS.');
      await target.locator('#section-toc-background').click();
      await target.waitForTimeout(1200);
      assert(await target.locator('#background').evaluate(element => Math.abs(element.getBoundingClientRect().top - parseFloat(getComputedStyle(element).scrollMarginTop)) < 8), 'Native anchors respect the navigation offset without JavaScript.');
      results.push(`no-js-${locale}`);
      await context.close();
    }
    for (const locale of locales) {
      const { context, target, errors } = await create();
      let release;
      const blocked = new Promise(resolve => { release = resolve; });
      await target.route('**/assets/portfolio-shell-*.js', async route => { await blocked; await route.continue(); });
      await target.goto(`${base}/${locale}/`, { waitUntil: 'domcontentloaded' });
      await target.evaluate(() => { window.__originalHero = document.querySelector('#about h1'); });
      const firstHeading = await target.locator('#about h1').innerText();
      release();
      await target.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
      assert(await target.evaluate(() => window.__originalHero === document.querySelector('#about h1')), 'Hydration must retain the original hero node.');
      assert(await target.locator('#about h1').innerText() === firstHeading, 'Hydration must not change the initial language.');
      assert(errors.length === 0, `${locale} hydration errors: ${errors.join('\n')}`);
      results.push(`hydrate-${locale}`);
      await context.close();
    }
    {
      const { context, target, errors } = await create();
      await target.addInitScript(() => {
        localStorage.setItem('lcc-locale', 'bg');
        localStorage.setItem('lcc-projects-autoscroll', 'false');
        localStorage.setItem('auth_token', 'ssg-test-token');
      });
      await target.goto(`${base}/?q=physics#background`);
      await target.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
      assert(new URL(target.url()).pathname === '/bg/', 'Root must resolve the saved language.');
      assert(new URL(target.url()).search === '?q=physics' && new URL(target.url()).hash === '#background', 'Redirect must retain query and fragment.');
      await target.waitForFunction(() => document.getElementById('section-toc-background')?.getAttribute('aria-current') === 'location');
      assert(await target.evaluate(() => localStorage.getItem('lcc-projects-autoscroll')) === 'false', 'Hydration must preserve project autoplay preference.');
      assert(await target.evaluate(() => localStorage.getItem('auth_token')) === 'ssg-test-token', 'Hydration must preserve authentication.');
      assert(errors.length === 0, errors.join('\n'));
      await target.goto(`${base}/en/`);
      await target.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
      assert(await target.locator('html').getAttribute('lang') === 'en', 'Explicit language must override saved language.');
      results.push('preferences-auth-deeplink');
      await context.close();
    }
    {
      const { context, target, errors } = await create();
      await target.addInitScript(() => {
        Storage.prototype.getItem = () => { throw new DOMException('Blocked', 'SecurityError'); };
        Storage.prototype.setItem = () => { throw new DOMException('Blocked', 'SecurityError'); };
      });
      await target.goto(`${base}/`);
      await target.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
      assert(new URL(target.url()).pathname === '/en/', 'Blocked storage must use English.');
      await target.locator('[data-site-controls-trigger]').click();
      for (const preference of ['light', 'dark', 'system']) {
        await target.locator('[data-theme-toggle]').click();
        await target.waitForFunction(value => document.documentElement.dataset.themePreference === value, preference);
      }
      assert(errors.length === 0, errors.join('\n'));
      results.push('blocked-storage-theme-cycle');
      await context.close();
    }
    {
      const { context, target, errors } = await create();
      let release;
      const held = new Promise(resolve => { release = resolve; });
      await target.route('**/assets/portfolio-shell-*.js', async route => { await held; await route.continue(); });
      await target.goto(`${base}/en/`, { waitUntil: 'domcontentloaded' });
      await target.locator('[data-site-controls-trigger]').click();
      await target.locator('[data-theme-toggle]').click();
      assert(await target.evaluate(() => !window.__portfolioBoot.ready && document.documentElement.dataset.themePreference === 'light'), 'Theme must work before React loads.');
      await target.locator('[data-portfolio-action="contact"]').first().click();
      assert(await target.locator('[data-portfolio-action="contact"]').first().getAttribute('aria-busy') === 'true', 'Early actions need immediate feedback.');
      release();
      await target.locator('form input[type="email"]').waitFor();
      assert(errors.length === 0, errors.join('\n'));
      results.push('early-controls-action-replay');
      await context.close();
    }
    {
      const { context, target, errors } = await create();
      let release;
      const held = new Promise(resolve => { release = resolve; });
      await target.route('**/assets/portfolio-shell-*.js', async route => { await held; await route.continue(); });
      await target.goto(`${base}/en/`, { waitUntil: 'domcontentloaded' });
      const status = target.locator('[data-portfolio-action="status"]').first();
      await status.click();
      assert(await status.getAttribute('aria-busy') === 'true', 'Early status needs immediate feedback.');
      release();
      await target.getByText('Command Center', { exact: true }).waitFor();
      assert(errors.length === 0, errors.join('\n'));
      results.push('early-status-replay');
      await context.close();
    }
    {
      const { context, target, errors } = await create();
      await target.goto(`${base}/auth/callback?token=fixture-only&q=physics#background`);
      await target.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
      await target.waitForFunction(() => location.pathname === '/en/');
      assert(new URL(target.url()).search === '?q=physics' && new URL(target.url()).hash === '#background', 'OAuth cleanup must remove only the token and retain navigation state.');
      await target.evaluate(() => { window.__languageHero = document.querySelector('#about h1'); });
      for (const locale of ['bg', 'de', 'uk', 'ru', 'en']) {
        const trigger = target.locator('[data-site-controls-trigger]');
        if (await trigger.getAttribute('aria-expanded') !== 'true') await trigger.click();
        await target.locator('[data-site-controls] button:has(.lucide-globe)').click();
        await target.waitForURL(`**/${locale}/?q=physics#background`);
        await target.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
        assert(await target.locator('html').getAttribute('lang') === locale, 'Language switching must update the language and URL together.');
        assert(await target.evaluate(() => window.__languageHero === document.querySelector('#about h1')), 'SPA language switching must retain the portfolio tree.');
      }
      assert(errors.length === 0, errors.join('\n'));
      results.push('oauth-cleanup-language-cycle');
      await context.close();
    }
    {
      const { context, target } = await create({ javaScriptEnabled: false });
      await target.goto(base + '/');
      assert(await target.locator('#about h1').innerText() && new URL(target.url()).pathname === '/', 'The root must remain readable English without JavaScript.');
      assert(await target.locator('script[type=module]').count() === 0, 'The redirect document must not download or start another app entry.');
      for (const id of ['background', 'projects', 'achievements', 'contact']) {
        assert(await target.locator(`#${id} h2, #${id} h3`).count() > 0, `Root fallback must retain readable ${id} content.`);
      }
      for (const path of ['/blog', '/issues', '/auth/callback']) {
        await target.goto(base + path);
        assert(await target.locator('#root').innerHTML() === '', 'SPA routes must not contain portfolio HTML.');
      }
      results.push('spa-fallback');
      await context.close();
    }
    return results;
  } finally {
    await Promise.all(contexts.map(context => context.close()));
  }
}
