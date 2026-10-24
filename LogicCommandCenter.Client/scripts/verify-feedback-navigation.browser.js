// All network mutations are intercepted fixtures. No live feedback is submitted.
async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const assert = (value, message) => { if (!value) throw new Error(message); };
  const browser = page.context().browser();
  const issue = { id: 123, title: 'Improve keyboard navigation', authorName: 'Visitor', content: 'Clear keyboard hints help everyone.', createdAt: '2026-10-23T08:00:00Z', labels: ['suggestion'], isPinned: false, status: 'open', projects: [], reactions: [], timelineEvents: [], replies: [] };
  const closed = { ...issue, id: 124, title: 'Fixed layout on small screens', content: 'The layout is now fixed.', status: 'closed', labels: ['bug'] };
  const results = [];
  async function setup(options = {}) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce', ...options });
    const target = await context.newPage();
    await target.route('**/hubs/**', route => route.abort());
    return { context, target };
  }
  for (const theme of ['dark', 'light']) for (const width of [1440, 390, 320]) {
    const { context, target } = await setup({ colorScheme: theme, viewport: { width, height: 1000 } });
    const errors = [];
    target.on('pageerror', error => errors.push(error.message));
    await target.route('**/api/**', route => route.fulfill({ json: new URL(route.request().url()).pathname === '/api/comments' ? [issue, closed] : [] }));
    try {
      await target.goto(`${baseURL}/en/#contact`);
      const feedback = target.locator('.feedback-section-view');
      await feedback.locator('.feedback-discussion-row').first().waitFor();
      assert(await feedback.locator('.feedback-discussion-row').count() === 2, 'Show both open and closed feedback by default.');
      assert(await target.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${theme}/${width}: no document overflow.`);
      const blankSpace = await feedback.evaluate(root => {
        const height = selector => root.querySelector(selector).getBoundingClientRect().height;
        const rows = [...root.querySelectorAll('.feedback-discussion-row')].reduce((sum, row) => sum + row.getBoundingClientRect().height, 0);
        return height('.feedback-issues-frame') - height('.feedback-mobile-toolbar') - rows;
      });
      assert(blankSpace < 4, 'Discussion frames follow their content without an empty viewport-sized area.');
      const search = feedback.locator('input[name=feedback-search]');
      assert(await search.evaluate(el => getComputedStyle(el).borderTopWidth === '0px'), 'The search wrapper owns its border in both themes.');
      await search.fill('keyboard');
      await target.waitForFunction(() => document.querySelectorAll('.feedback-discussion-row').length === 1);
      await feedback.getByRole('button', { name: 'Clear current search', exact: true }).click();
      assert(await search.inputValue() === '', 'Clear resets search immediately.');
      await target.waitForFunction(() => document.querySelectorAll('.feedback-discussion-row').length === 2);
      await feedback.getByRole('button', { name: 'Author', exact: true }).click();
      const popup = feedback.locator('.feedback-filter-overlay');
      await popup.waitFor();
      const box = await popup.boundingBox();
      assert(box.x >= 0 && box.x + box.width <= width + 1, 'Open filter stays inside the viewport.');
      await target.keyboard.press('Escape');
      await popup.waitFor({ state: 'hidden' });
      await feedback.getByRole('button', { name: issue.title, exact: true }).click();
      await target.getByRole('dialog', { name: issue.title, exact: true }).waitFor();
      await target.keyboard.press('Escape');
      await target.getByRole('dialog', { name: issue.title, exact: true }).waitFor({ state: 'hidden' });
      await target.waitForFunction(title => [...document.querySelectorAll('.feedback-mobile-card-title')].some(el => el.textContent.trim() === title && document.activeElement === el), issue.title);
      if (process.env.AXE_CORE_PATH) {
        await target.addScriptTag({ path: process.env.AXE_CORE_PATH });
        const violations = await target.evaluate(async () => (await axe.run(document.querySelector('.feedback-section-view'), {
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] },
        })).violations.map(({ id, nodes }) => ({ id, targets: nodes.map(node => node.target) })));
        assert(!violations.length, JSON.stringify({ theme, width, violations }));
      }
      await target.screenshot({ path: `artifacts/feedback-${theme}-${width}.png` });
      assert(!errors.length, errors.join('\n'));
      results.push({ theme, width, feedback: true, filters: true, keyboard: true });
    } finally { await context.close(); }
  }
  {
    const { context, target } = await setup();
    let phase = 'loading', release;
    const gate = new Promise(resolve => { release = resolve; });
    await target.route('**/api/**', async route => {
      if (new URL(route.request().url()).pathname !== '/api/comments') return route.fulfill({ json: [] });
      if (phase === 'loading') await gate;
      return phase === 'failed' ? route.fulfill({ status: 503, json: {} }) : route.fulfill({ json: [] });
    });
    try {
      await target.goto(`${baseURL}/en/#contact`);
      await target.getByText('Loading feedback…', { exact: true }).last().waitFor();
      phase = 'failed'; release();
      await target.getByRole('button', { name: 'Try again', exact: true }).waitFor();
      phase = 'empty';
      await target.getByRole('button', { name: 'Try again', exact: true }).click();
      await target.getByRole('heading', { name: 'No feedback yet', exact: true }).waitFor();
      await target.getByRole('button', { name: 'New issue', exact: true }).click();
      await target.getByRole('dialog').waitFor();
      assert(await target.getByRole('dialog').getAttribute('aria-label') !== 'Create New Issue', 'Signed-out visitors sign in before composing.');
      await target.keyboard.press('Escape');
      for (const locale of ['bg', 'de', 'uk', 'ru']) {
        await target.goto(`${baseURL}/${locale}/#contact`);
        await target.locator('.feedback-list-state h3').waitFor();
        assert(await target.locator('input[name=feedback-search]').getAttribute('placeholder') !== 'Search feedback…', 'Feedback states are translated.');
      }
      results.push({ loading: true, failureRetry: true, empty: true, locales: 5 });
    } finally { release(); await context.close(); }
  }
  {
    const { context, target } = await setup();
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await target.addInitScript(() => localStorage.setItem('auth_token', 'feedback-browser-fixture'));
    let posts = 0;
    await target.route('**/api/**', async route => {
      const path = new URL(route.request().url()).pathname;
      if (path === '/api/auth/me') return route.fulfill({ json: { id: 'fixture-user', name: 'Test Visitor', email: 'visitor@example.invalid', avatarUrl: '', isAdmin: false } });
      if (path === '/api/comments' && route.request().method() === 'POST') {
        posts++;
        return route.fulfill({ status: 201, json: { ...issue, ...route.request().postDataJSON(), id: 125 } });
      }
      return route.fulfill({ json: path === '/api/comments' ? [issue, closed] : [] });
    });
    try {
      for (const [legacy, canonical] of [['/issues', '/en/#contact'], ['/issues/123', '/en/?issue=123#contact'], ['/issues/new', '/en/?compose=feedback#contact']]) {
        await target.goto(baseURL + legacy);
        await target.waitForURL(url => url.pathname === '/en/' && url.hash === '#contact');
        if (legacy.endsWith('123')) {
          await target.getByRole('dialog', { name: issue.title, exact: true }).waitFor();
          await target.getByRole('button', { name: /Copy an issue link/ }).click();
          assert((await target.evaluate(() => navigator.clipboard.readText())).includes('/en/?issue=123#contact'), 'Shares use the canonical Feedback URL.');
        }
        if (legacy.endsWith('new')) {
          const dialog = target.getByRole('dialog', { name: 'Create New Issue', exact: true });
          await dialog.waitFor();
          await dialog.getByRole('textbox', { name: 'Title', exact: true }).fill('A new feedback fixture');
          await dialog.locator('textarea').fill('A read-only intercepted submission.');
          await dialog.getByRole('button', { name: 'Submit new issue', exact: true }).click();
          await dialog.waitFor({ state: 'hidden' });
          await target.getByRole('button', { name: 'A new feedback fixture', exact: true }).waitFor();
          assert(posts === 1, 'A single intercepted request creates visible feedback without SignalR.');
        }
      }
      results.push({ legacyRedirects: 3, sharing: true, createWithoutHub: true });
      const open = async () => {
        await target.locator('[data-explore-trigger]').click();
        await target.locator('#website-exploration').waitFor();
      };
      for (const [id, section] of [['sections.about', 'about'], ['sections.projects', 'projects'], ['sections.achievements', 'achievements'], ['issues.search', 'contact'], ['community.create', 'contact']]) {
        await open();
        const group = target.locator(`#website-exploration [data-group="${id.split('.')[0]}"]`);
        if (!await group.evaluate(el => el.open)) await group.locator('summary').click();
        await group.locator(`[data-step="${id}"] button`).click();
        await target.waitForFunction(section => document.querySelector('.portfolio-page')?.dataset.activeSection === section, section);
        assert(new URL(target.url()).hash === `#${section}`, `${id} scrolls to ${section}.`);
        assert(!new URL(target.url()).pathname.startsWith('/issues'), 'Explore never navigates to retired issue pages.');
      }
      await target.goto(`${baseURL}/blog`);
      await open();
      await target.locator('#website-exploration [data-group=issues] summary').click();
      await target.locator('#website-exploration [data-step="issues.visit"] button').click();
      await target.waitForURL(url => url.pathname === '/en/' && url.hash === '#contact');
      await target.locator('.feedback-section-view').waitFor();
      results.push({ exploreSections: 5, fromBlog: true });
    } finally { await context.close(); }
  }
  return results;
}
