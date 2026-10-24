async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const assert = (value, message) => { if (!value) throw new Error(message); };
  const context = await page.context().browser().newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const target = await context.newPage();
  const post = {
    id: 'explore-article', slug: 'explore-article', title: 'Exploration article', excerpt: 'Feature fixture', status: 'Published',
    contentMarkdown: `## Introduction\n\n${'A paragraph about a small feature and its behavior. '.repeat(180)}\n\n## Details\n\n${'More details to scroll through. '.repeat(180)}`,
    imageUrls: ['/__explore_image.svg'], tags: ['Testing'], readingTimeMinutes: 3, publishedAt: '2026-10-21T08:00:00Z',
    author: { id: 'author', name: 'Test author' }, comments: [], reactions: [], commentCount: 0, reactionCount: 0, socialMetrics: [],
  };
  await context.addInitScript(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} } }); });
  await context.route('**/api/**', route => {
    const url = new URL(route.request().url());
    return route.fulfill({ json: url.pathname.includes('/by-slug/') ? post : url.pathname === '/api/blog/posts' ? [post] : [] });
  });
  await context.route('**/__explore_image.svg', route => route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><rect width="600" height="400" fill="#0070f3"/></svg>' }));
  const has = id => target.evaluate(value => JSON.parse(localStorage.getItem('lcc-exploration-v1') ?? '{"completed":[]}').completed.includes(value), id);
  const waitHas = id => target.waitForFunction(value => JSON.parse(localStorage.getItem('lcc-exploration-v1') ?? '{"completed":[]}').completed.includes(value), id);
  try {
    await target.goto(`${baseURL}/blog/explore-article#section-details`);
    await target.getByRole('heading', { name: 'Exploration article', exact: true }).waitFor();
    await waitHas('blog.article');
    await target.waitForTimeout(500);
    assert(!await has('article.progress'), 'Automatic deep-link restoration earns no scrolling check');
    await target.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await target.mouse.move(900, 500);
    await target.mouse.wheel(0, 600);
    await waitHas('article.progress');
    await target.locator('.blog-toc a').last().click();
    await waitHas('article.toc');
    await target.getByRole('button', { name: 'Copy article link', exact: true }).click();
    await waitHas('article.copy');
    await target.getByRole('button', { name: 'View image 1 of 1', exact: true }).click();
    await waitHas('article.gallery');
    await target.keyboard.press('Escape');
    await target.locator('[data-explore-trigger]').click();
    assert(await target.locator('#website-exploration progress').getAttribute('value') === '0', 'Optional article tools do not inflate required progress');
    return 'Article exploration passed: published content, initial deep-link silence, real scrolling, heading navigation, successful clipboard copy and native gallery.';
  } finally { await context.close(); }
}
