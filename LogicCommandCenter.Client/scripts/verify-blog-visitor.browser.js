// Run with Playwright browser_run_code_unsafe(filename). APIs are mocked; no writes.
async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const assert = (value, message) => { if (!value) throw new Error(message); };
  const makePost = (slug, status) => ({
    id: slug, slug, status, title: `${status} article`, excerpt: 'Article excerpt',
    publishedAt: status === 'Published' ? '2026-10-09T08:00:00Z' : null,
    contentMarkdown: '## Details\n\nArticle content.', imageUrls: [], tags: ['React'],
    readingTimeMinutes: 1, author: { id: 'author', name: 'Oleksandr Vinichenko', avatarUrl: '/missing-author.jpg' },
    linkedInCopy: '', xCopy: '', reactions: [], comments: [], socialMetrics: [],
    reactionCount: 0, commentCount: 0,
  });
  const posts = [makePost('published', 'Published'), makePost('draft', 'Draft')];
  const reads = [];
  const handler = async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (!url.pathname.startsWith('/api/')) return route.fallback();
    if (request.method() === 'POST' && url.pathname.endsWith('/views'))
      return route.fulfill({ json: { postId: url.pathname.split('/').at(-2), viewCount: 1, counted: true } });
    if (request.method() !== 'GET') throw new Error('This check must never write to an API.');
    if (url.pathname === '/api/auth/me') return route.fulfill({ json: { id: 'author', name: 'Oleksandr Vinichenko', isAdmin: true } });
    if (!url.pathname.startsWith('/api/blog/posts')) return route.fulfill({ json: [] });
    const authenticated = Boolean(request.headers().authorization);
    reads.push({ path: url.pathname, authenticated, drafts: url.searchParams.get('includeDrafts') === 'true' });
    if (url.pathname === '/api/blog/posts') return route.fulfill({ json: posts.filter(post => post.status === 'Published' || (authenticated && url.searchParams.get('includeDrafts') === 'true')) });
    const post = posts.find(post => post.slug === url.pathname.split('/').at(-1));
    return post && (post.status === 'Published' || authenticated)
      ? route.fulfill({ json: post }) : route.fulfill({ status: 404, json: { message: 'Post not found' } });
  };
  await page.addInitScript(() => {
    localStorage.setItem('auth_token', 'test-admin-token');
    localStorage.setItem('lcc-locale', 'en');
  });
  await page.route('**/api/**', handler);
  try {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(baseURL + '/blog');
    await page.getByRole('link', { name: /Edit & publish draft/ }).waitFor();
    const visitorResponse = page.waitForResponse(response => response.url().endsWith('/api/blog/posts') && response.status() === 200);
    await page.getByRole('button', { name: 'View as visitor', exact: true }).click();
    await visitorResponse;
    await page.getByRole('button', { name: 'Return to admin view', exact: true }).waitFor();
    await page.waitForFunction(() => document.querySelectorAll('.blog-post-entry').length === 0 && document.querySelectorAll('.blog-featured-card').length === 1);
    assert(await page.locator('.blog-manage-link, .blog-new-post-link, a[href="/blog/admin"]').count() === 0, 'Visitor view must hide all admin controls.');
    assert(reads.at(-1).authenticated === false && reads.at(-1).drafts === false, 'Visitor list must use anonymous published-only requests.');
    assert(await page.evaluate(() => localStorage.getItem('auth_token')) === 'test-admin-token', 'Preview must preserve the real admin session.');
    await page.locator('.blog-featured-card .blog-post-link').click();
    await page.getByRole('heading', { level: 1, name: 'Published article', exact: true }).waitFor();
    assert(await page.getByRole('link', { name: 'Edit', exact: true }).count() === 0, 'Visitor article must hide editing.');
    assert(reads.at(-1).authenticated === false, 'Visitor article requests must be anonymous.');
    await page.waitForFunction(() => [...document.querySelectorAll('.blog-author img')].every(img => img.complete && img.naturalWidth > 0));
    assert(await page.locator('.blog-author img').count() === 2, 'Desktop and mobile bylines should both use the public profile photo.');
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 1000 });
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Visitor controls must fit at ${width}px.`);
    }
    await page.getByRole('button', { name: 'Return to admin view', exact: true }).click();
    await page.getByRole('link', { name: 'Edit', exact: true }).waitFor();
    await page.getByRole('link', { name: 'All articles', exact: true }).first().click();
    await page.getByRole('link', { name: /Edit & publish draft/ }).waitFor();
    await page.locator('.blog-post-link[href="/blog/draft"]').click();
    await page.getByRole('heading', { level: 1, name: 'Draft article', exact: true }).waitFor();
    await page.getByRole('button', { name: 'View as visitor', exact: true }).click();
    await page.getByText('Post not found', { exact: true }).waitFor();
    assert(await page.getByRole('heading', { level: 1, name: 'Draft article', exact: true }).count() === 0, 'Visitor preview must refuse draft URLs.');
    await page.getByRole('button', { name: 'Return to admin view', exact: true }).click();
    await page.getByRole('heading', { level: 1, name: 'Draft article', exact: true }).waitFor();
    await page.getByRole('link', { name: 'Editor', exact: true }).click();
    await page.getByRole('heading', { name: 'New post', exact: true }).waitFor();
    await page.getByRole('button', { name: 'View as visitor', exact: true }).click();
    await page.getByRole('heading', { level: 1, name: 'Blog', exact: true }).waitFor();
    assert(await page.getByRole('button', { name: 'Return to admin view', exact: true }).count() === 1, 'The editor should open the visitor blog preview.');
    return 'Visitor preview, anonymous requests, draft filtering, session restoration, public author photo, and mobile layout passed.';
  } finally {
    await page.unroute('**/api/**', handler);
  }
}
