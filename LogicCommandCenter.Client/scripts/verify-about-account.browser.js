// Read-only fixtures. Run with scripts/run-browser-checks.mjs; AXE_CORE_PATH is optional.
async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const assert = (value, message) => { if (!value) throw new Error(message); };
  const browser = page.context().browser();
  const results = [];
  for (const theme of ['dark', 'light']) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, colorScheme: theme, reducedMotion: 'reduce' });
    const target = await context.newPage();
    const errors = [];
    target.on('pageerror', error => errors.push(error.message));
    await target.route('**/api/**', route => route.fulfill({ json: [] }));
    await target.route('**/hubs/**', route => route.abort());
    try {
      for (const locale of ['en', 'bg', 'de', 'uk', 'ru']) {
        await target.goto(`${baseURL}/${locale}/`);
        await target.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
        assert(await target.locator('.about-stack li').count() === 10, 'All technologies remain visible.');
        assert(await target.locator('.about-stack button, .about-stack [data-portfolio-hover]').count() === 0, 'Static technologies must not pretend to be interactive.');
        assert(await target.locator('.about-actions > :first-child').getAttribute('data-portfolio-action') === 'contact', 'Contact leads the action group and keyboard order.');
        for (const width of [1440, 390, 320]) {
          await target.setViewportSize({ width, height: 1000 });
          assert(await target.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${locale}/${theme}/${width}: horizontal overflow.`);
          assert(await target.locator('.about-actions > *').evaluateAll(items => items.every(item => item.getBoundingClientRect().height >= 44)), 'Contact actions need 44px height.');
          assert(await target.locator('.about-social').evaluateAll(items => items.every(item => item.getBoundingClientRect().height === 32 && item.getBoundingClientRect().width === 32)), 'Social links use compact 32px circles.');
          if (locale === 'en') await target.screenshot({ path: `artifacts/about-${theme}-${width}.png` });
        }
        await target.setViewportSize({ width: 1440, height: 1000 });
      }
      await target.goto(`${baseURL}/en/`);
      await target.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
      await target.locator('.about-primary').focus();
      assert(await target.locator('.about-primary').evaluate(el => getComputedStyle(el).outlineStyle !== 'none'), 'Keyboard focus must be visible.');
      await target.keyboard.press('Enter');
      await target.getByRole('dialog').waitFor();
      await target.getByRole('textbox', { name: 'Full Name', exact: true }).waitFor();
      await target.keyboard.press('Escape');
      await target.getByRole('dialog').waitFor({ state: 'hidden' });
      assert(await target.locator('.about-primary').evaluate(el => document.activeElement === el), 'Closing contact restores trigger focus.');
      if (process.env.AXE_CORE_PATH) {
        await target.addScriptTag({ path: process.env.AXE_CORE_PATH });
        const violations = await target.evaluate(async () => (await axe.run(document.querySelector('#about'), {
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] },
        })).violations.map(({ id, nodes }) => ({ id, targets: nodes.map(node => node.target) })));
        assert(!violations.length, JSON.stringify(violations));
      }
      assert(!errors.length, errors.join('\n'));
      results.push({ theme, locales: 5, widths: [1440, 390, 320], contactKeyboard: true, axe: Boolean(process.env.AXE_CORE_PATH) });
    } finally { await context.close(); }
  }
  for (const scenario of ['owner', 'provider-success', 'provider-failure', 'missing']) {
    const context = await browser.newContext({ viewport: { width: 390, height: 900 }, colorScheme: 'dark', reducedMotion: 'reduce' });
    const target = await context.newPage();
    await target.addInitScript(() => localStorage.setItem('auth_token', 'read-only-browser-fixture'));
    const name = scenario === 'owner' ? 'Oleksandr Vinichenko' : 'Test Visitor';
    const src = scenario === 'missing' ? '' : scenario === 'provider-success' ? '/oleksandr-vinichenko-portrait.jpg' : 'https://example.invalid/missing-avatar.jpg';
    await target.route('**/api/**', route => {
      assert(['GET', 'OPTIONS'].includes(route.request().method()), 'Never write API data.');
      return route.fulfill({ json: new URL(route.request().url()).pathname === '/api/auth/me'
        ? { id: 'fixture-user', name, email: 'fixture@example.invalid', avatarUrl: src, isAdmin: false } : [] });
    });
    await target.route('**/hubs/**', route => route.abort());
    await target.route('https://example.invalid/**', route => route.fulfill({ status: 404, body: '' }));
    try {
      await target.goto(`${baseURL}/en/#contact`);
      const trigger = target.locator('.feedback-mobile-auth-row button').first();
      await trigger.waitFor();
      await target.waitForFunction(() => document.querySelector('.feedback-mobile-auth-row [data-profile-avatar]'));
      await trigger.click();
      const avatars = target.locator('.feedback-mobile-auth-row [data-profile-avatar]');
      assert(await avatars.count() === 2, 'Both trigger and account panel show an avatar.');
      if (scenario === 'owner' || scenario === 'provider-success') {
        await target.waitForFunction(() => [...document.querySelectorAll('.feedback-mobile-auth-row [data-profile-avatar] img')].length === 2 && [...document.querySelectorAll('.feedback-mobile-auth-row img')].every(img => img.complete && img.naturalWidth > 0));
        if (scenario === 'owner') assert((await avatars.first().locator('img').getAttribute('src')).includes('oleksandr-vinichenko-portrait'), 'Owner must use the local portrait.');
      } else {
        await target.waitForFunction(() => !document.querySelector('.feedback-mobile-auth-row [data-profile-avatar] img'));
        assert((await avatars.first().innerText()) === 'TV', 'Failed or missing photos show local initials.');
      }
      assert(await avatars.evaluateAll(items => items.every(el => {
        const box = el.getBoundingClientRect(); return Math.abs(box.width - box.height) < 1 && box.width >= 28;
      })), 'Avatars stay square and cannot shrink.');
      await target.waitForFunction(() => [...document.querySelectorAll('.feedback-mobile-auth-row *')].every(el => !el.getAnimations().some(animation => animation.playState === 'running')));
      assert(await target.locator('.feedback-mobile-auth-row [aria-expanded=true]').getAttribute('aria-expanded') === 'true', 'Account disclosure exposes its state.');
      assert(await avatars.last().evaluate(el => el.getBoundingClientRect().left >= 0), 'Account dropdown stays inside the mobile viewport.');
      await target.screenshot({ path: `artifacts/account-${scenario}.png` });
      await target.keyboard.press('Escape');
      assert(await trigger.getAttribute('aria-expanded') === 'false', 'Escape closes account disclosure.');
      assert(await trigger.evaluate(el => document.activeElement === el), 'Account disclosure restores focus.');
      results.push({ scenario, accountAvatars: 2, keyboard: true });
    } finally { await context.close(); }
  }
  return results;
}
