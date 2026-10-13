// Playwright MCP: isolated contexts and read-only API fixtures.
async page => {
  const context = await page.context().browser().newContext();
  const target = await context.newPage();
  context.setDefaultTimeout(15000);
  const errors = [];
  const assert = (value, message) => { if (!value) throw new Error(message); };
  target.on('pageerror', error => errors.push(error.message));
  target.on('console', message => {
    if (message.type() === 'error' && /hydrat|Cannot activate/i.test(message.text())) errors.push(message.text());
  });
  const issue = { id: 123, title: 'Deep link fixture', authorName: 'Visitor', content: 'Read only issue fixture', createdAt: '2026-10-12T08:00:00Z', labels: ['bug'], isPinned: false, status: 'open', projects: [], reactions: [], timelineEvents: [], replies: [] };
  await target.route('**/api/**', route => {
    assert(['GET', 'OPTIONS'].includes(route.request().method()), 'Checks must not write API data.');
    return route.fulfill({ json: new URL(route.request().url()).pathname === '/api/comments' ? [issue] : [] });
  });
  await target.route('**/hubs/**', route => route.fulfill({ status: 503, body: '' }));
  try {
    for (const locale of ['en', 'bg', 'de', 'uk', 'ru']) {
      await target.goto(`http://127.0.0.1:4173/${locale}/`);
      await target.locator('#section-toc-background').click();
      await target.locator('[data-portfolio-island=background][data-island-ready=true]').waitFor();
    }
    await target.goto('http://127.0.0.1:4173/en/?project=personal-website');
    await target.getByRole('heading', { name: 'About', exact: true }).waitFor();
    assert(await target.locator('[data-portfolio-island=projects]').evaluate(element => element.isConnected), 'Project root must be connected before opening its modal.');
    await target.goto('http://127.0.0.1:4173/en/?issue=123&q=label%3Abug#contact');
    await target.getByText('Read only issue fixture', { exact: true }).waitFor();
    assert(await target.locator('input[placeholder="is:issue label:bug"]').inputValue() === 'label:bug', 'Restore issue search query.');
    assert(errors.length === 0, errors.join('\n'));
    return 'All five language islands, project modal, issue modal and search deep links passed without hydration warnings.';
  } finally { await context.close(); }
}
