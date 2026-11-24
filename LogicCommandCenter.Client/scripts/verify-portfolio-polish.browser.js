// Read-only API fixtures; no account, feedback or provider data is changed.
async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  const results = [];
  const browser = page.context().browser();
  for (const theme of ['light', 'dark']) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, colorScheme: theme, reducedMotion: 'reduce' });
    await context.addInitScript(theme => localStorage.setItem('lcc-theme-mode', theme), theme);
    const target = await context.newPage();
    const errors = [];
    target.on('pageerror', error => errors.push(error.message));
    const now = new Date().toISOString();
    let development = {
      commitStats: { totalCommits: 15, trend: '-50%' },
      codingStreak: { currentStreak: 3, longestStreak: 7, recentContributions: [{ date: now, count: 2 }] },
      buildStatuses: [{ provider: 'gitlab', repository: 'vinipux28/personal-website', workflowName: 'GitLab CI', status: 'success', branch: 'main', url: 'https://gitlab.com/vinipux28/personal-website/-/pipelines/1', lastRun: now }],
      recentActivities: [{ id: '1', provider: 'gitlab', type: 'commit', repository: 'vinipux28/personal-website', title: 'Public fixture', url: 'https://gitlab.com/vinipux28/personal-website/-/commit/abc', timestamp: now }],
      providers: [{ provider: 'github', status: 'stale', lastSuccessAt: now }, { provider: 'gitlab', status: 'ready', lastSuccessAt: now }], lastUpdated: now,
    };
    await target.route('**/api/**', route => {
      assert(['GET', 'OPTIONS'].includes(route.request().method()), 'Verification never mutates live APIs.');
      const path = new URL(route.request().url()).pathname;
      return route.fulfill({ json: path.endsWith('/development') ? development : /systemstatus$/i.test(path) ? { gtd: {}, gym: {}, system: {}, timestamp: now } : [] });
    });
    await target.route('**/hubs/**', route => route.abort());
    try {
      for (const locale of ['en', 'bg', 'de', 'uk', 'ru']) {
        await target.goto(`${baseURL}/${locale}/`);
        await target.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
        assert(await target.locator('a[href="https://gitlab.com/vinipux28"]').count() >= 1, 'About profile points to GitLab.');
        await target.locator('#section-toc-projects').click();
        await target.locator('.project-gallery').waitFor();
        for (const arrow of await target.locator('.project-gallery button:has(.lucide-chevron-left), .project-gallery button:has(.lucide-chevron-right)').all()) {
          const box = await arrow.boundingBox();
          const icon = await arrow.locator('svg').boundingBox();
          assert(box.width >= 44 && box.height >= 44, 'Arrow hit area remains 44px.');
          assert(Math.abs(box.x + box.width / 2 - icon.x - icon.width / 2) < 1 && Math.abs(box.y + box.height / 2 - icon.y - icon.height / 2) < 1, 'Chevron is centered on both axes.');
        }
        assert(await target.locator('.project-gallery-viewport').evaluate(el => getComputedStyle(el).backgroundColor === 'rgba(0, 0, 0, 0)'), 'Carousel viewport is transparent.');
        if (locale === 'en') await target.screenshot({ path: `artifacts/portfolio-polish/projects-${theme}.png` });
        await target.locator('#section-toc-contact').click();
        await target.locator('.feedback-section-view').waitFor();
        assert(await target.locator('a[href="https://gitlab.com/vinipux28"]').count() >= 2, 'Both personal profile surfaces point to GitLab.');
        await target.locator('footer [data-profile-avatar] img').waitFor();
        assert(await target.locator('footer [data-profile-avatar] img').evaluate(img => img.complete && img.naturalWidth > 0), 'Footer portrait loads.');
        assert(await target.locator('a[data-gitlab-source]').getAttribute('href') === 'https://gitlab.com/vinipux28', 'Contact links directly to the GitLab source profile.');
        const input = target.locator('input[name="feedback-search"]');
        assert(await input.evaluate(el => getComputedStyle(el).backgroundColor === 'rgba(0, 0, 0, 0)'), 'Search input shares its wrapper surface.');
        const trigger = target.locator('.feedback-mobile-search-cta');
        await trigger.click();
        const dialog = target.locator('dialog.auth-dialog[open]');
        await dialog.waitFor();
        assert(await dialog.locator('.auth-providers button').count() === 2, 'Exactly two existing OAuth providers.');
        for (let i = 0; i < 6; i++) {
          await target.keyboard.press('Tab');
          assert(await dialog.evaluate(el => el.contains(document.activeElement)), 'Native dialog contains focus.');
        }
        if (locale === 'en') await target.screenshot({ path: `artifacts/portfolio-polish/auth-${theme}.png` });
        await target.keyboard.press('Escape');
        await dialog.waitFor({ state: 'hidden' });
        assert(await trigger.evaluate(el => el === document.activeElement), 'Closing sign-in restores the trigger.');
        await target.setViewportSize({ width: 390, height: 844 });
        await trigger.click();
        await dialog.waitFor();
        assert(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth), 'Mobile dialog fits its viewport.');
        if (locale === 'en') await target.screenshot({ path: `artifacts/portfolio-polish/auth-mobile-${theme}.png` });
        await target.keyboard.press('Escape');
        assert(await target.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'No horizontal page overflow.');
        await target.setViewportSize({ width: 1440, height: 1000 });
        await target.locator('[data-portfolio-action="status"]').first().click();
        const providers = target.locator('[data-development-providers]');
        await providers.waitFor();
        await target.getByText('Public fixture', { exact: true }).waitFor();
        assert(await providers.locator('time').count() === 2, 'Each provider exposes its last successful sync.');
        assert((await providers.textContent()).includes('GitHub') && (await providers.textContent()).includes('GitLab'), 'Both providers share one development panel.');
        assert(await target.locator('#github-commits .text-xl').textContent() === '15', 'Sidebar consumes combined commit counts.');
        assert(await target.locator('#github-streak .text-xl').textContent() === '3d', 'Sidebar consumes the combined streak.');
        assert(await target.locator('#github-activity').textContent().then(text => text.includes('GitLab')), 'Recent activity identifies its provider.');
        if (locale === 'en') await target.screenshot({ path: `artifacts/portfolio-polish/status-${theme}.png` });
        results.push(`${theme}/${locale}`);
      }
      for (const project of ['personal-website', 'motion']) {
        await target.goto(`${baseURL}/en/?project=${project}`);
        await target.getByRole('heading', { name: 'About', exact: true }).waitFor();
        const source = target.locator(`a[href="https://gitlab.com/vinipux28/${project}"]`).filter({ has: target.locator('.lucide-gitlab') });
        assert(await source.count() === 1 && (await source.textContent()).includes('GitLab'), 'Project source destination, provider icon and label agree.');
      }
      for (const state of ['unavailable', 'ready', 'incomplete']) {
        development = { ...development, commitStats: { totalCommits: 0, trend: '0%' }, recentActivities: [], buildStatuses: [], providers: ['github', 'gitlab'].map(provider => ({ provider, status: state, lastSuccessAt: state === 'unavailable' ? null : now })) };
        await target.goto(`${baseURL}/en/`);
        await target.locator('[data-portfolio-action="status"]').first().click();
        await target.waitForFunction(state => {
          const status = document.querySelector('[data-development-providers]');
          return status && (state === 'unavailable' ? status.textContent.includes('Unavailable') : state === 'incomplete' ? status.textContent.includes('Partial data') : status.textContent.includes('Up to date'));
        }, state);
        assert(await target.locator('#github-commits').count() === (state === 'unavailable' ? 0 : 1), 'Unavailable metrics do not masquerade as genuine zero activity.');
      }
      assert(errors.length === 0, errors.join('\n'));
    } finally { await context.close(); }
  }
  return { passed: results };
}
