// Run with Playwright browser_run_code_unsafe(filename). All APIs and pin writes are mocked.
async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const assert = (value, message) => { if (!value) throw new Error(message); };
  const makePost = (slug, publishedAt, status = 'Published') => ({
    id: slug, slug, title: `${slug} article with multiple images`, status, publishedAt, isPinned: false,
    excerpt: 'A practical note on image uploads, saved ordering, and publishing.',
    contentMarkdown: '## Article\n\nThe article starts here.\n\n![Tall embedded image](/__blog_layout__/portrait.svg)',
    imageUrls: ['/__blog_layout__/portrait.svg', '/profile_pic.jpg', '/profile_pic.jpg', '/profile_pic.jpg'],
    tags: ['React', '.NET'], readingTimeMinutes: 3, author: { id: 'author', name: 'Oleksandr Vinichenko' },
    comments: [], reactions: [], commentCount: 0, reactionCount: 0,
    socialMetrics: [{ platform: 'LinkedIn', externalUrl: 'https://www.linkedin.com/posts/example', reactionCount: 13, commentCount: 1, repostCount: null, lastSyncedAt: '2026-10-09T08:00:00Z' }],
  });
  const posts = [makePost('Older', '2026-10-01T08:00:00Z'), makePost('Newer', '2026-10-09T08:00:00Z'), makePost('Private', null, 'Draft')];
  posts[2].isPinned = true;
  let failPin = false;
  const writes = [];
  const handler = async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (!url.pathname.startsWith('/api/')) return route.fallback();
    if (request.method() === 'POST' && url.pathname.endsWith('/views'))
      return route.fulfill({ json: { postId: url.pathname.split('/').at(-2), viewCount: 1, counted: true } });
    if (url.pathname === '/api/auth/me') return route.fulfill({ json: { id: 'author', name: 'Oleksandr Vinichenko', isAdmin: true } });
    if (!url.pathname.startsWith('/api/blog/posts')) return route.fulfill({ json: [] });
    const parts = url.pathname.split('/');
    if (request.method() === 'PUT' && parts.at(-1) === 'pin') {
      assert(Boolean(request.headers().authorization), 'Pin requests must retain admin authentication.');
      if (failPin) return route.fulfill({ status: 500, json: { message: 'Could not update pinned post' } });
      const post = posts.find(item => item.id === parts.at(-2));
      post.isPinned = request.postDataJSON().isPinned;
      writes.push({ id: post.id, isPinned: post.isPinned });
      return route.fulfill({ json: post });
    }
    assert(request.method() === 'GET', 'Only mocked pin updates may write.');
    if (url.pathname === '/api/blog/posts') return route.fulfill({ json: posts.filter(post => post.status === 'Published' || url.searchParams.get('includeDrafts') === 'true') });
    return route.fulfill({ json: posts.find(post => post.slug === parts.at(-1)) });
  };
  const imageHandler = route => route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="4000" height="12000"><rect width="4000" height="12000" fill="#275d42"/><circle cx="2000" cy="6000" r="1500" fill="#56a77b"/></svg>' });
  await page.addInitScript(() => { localStorage.setItem('auth_token', 'test-admin-token'); localStorage.setItem('lcc-locale', 'en'); localStorage.setItem('lcc-theme-mode', 'light'); });
  await page.route('**/api/**', handler);
  await page.route('**/__blog_layout__/**', imageHandler);
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(baseURL + '/blog');
    await page.locator('.blog-featured-card .blog-post-link[href="/blog/Newer"]').waitFor();
    const row = page.locator('.blog-post-entry').filter({ has: page.locator('a[href="/blog/Older"]') });
    assert((await row.boundingBox()).height < 260, 'Desktop rows must remain compact.');
    await row.getByRole('button', { name: 'Pin post', exact: true }).click();
    await page.locator('.blog-featured-card .blog-post-link[href="/blog/Older"]').waitFor();
    assert(writes.at(-1).isPinned === true, 'Pin action should save the requested state.');
    await page.reload();
    await page.locator('.blog-featured-card .blog-post-link[href="/blog/Older"]').waitFor();
    await page.getByRole('button', { name: 'View as visitor', exact: true }).click();
    await page.waitForFunction(() => document.querySelectorAll('.blog-post-list .blog-post-entry').length === 1);
    assert(await page.locator('.blog-pin-button').count() === 0, 'Visitors must not see pin controls.');
    assert(await page.locator('.blog-post-entry').first().locator('.blog-post-link').getAttribute('href') === '/blog/Newer', 'The pinned post is already featured and should not repeat in the list.');
    await page.locator('.blog-featured-card .blog-post-link').click();
    await page.getByRole('heading', { level: 1, name: posts[0].title }).waitFor();
    await page.waitForFunction(() => [...document.querySelectorAll('.blog-image-preview img, .blog-article-prose img')].every(img => img.complete && img.naturalWidth > 0));
    assert(await page.locator('.blog-article-header .blog-social-proof').count() === 0, 'Social stats must leave the header.');
    const footer = page.locator('.blog-article-footer');
    assert(await footer.getByRole('button', { name: 'Like', exact: true }).count() === 1 && await footer.locator('.blog-social-proof').count() === 1, 'Native reactions and social stats must share the footer.');
    for (const width of [1440, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      const main = await page.locator('.blog-image-preview').first().boundingBox();
      const embedded = await page.getByRole('img', { name: 'Tall embedded image', exact: true }).boundingBox();
      assert(main.height <= 360 && embedded.height <= 420, `Tall images must be capped at ${width}px.`);
      assert(await page.locator('.blog-image-preview img').first().evaluate(img => getComputedStyle(img).objectFit) === 'contain', 'Gallery previews must preserve the entire image.');
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Article must fit ${width}px.`);
    }
    await page.getByRole('link', { name: 'All articles', exact: true }).first().click();
    await page.locator('.blog-featured-card').waitFor();
    assert((await page.locator('.blog-post-entry').first().boundingBox()).height < 350, 'Mobile rows must remain compact.');
    await page.getByRole('button', { name: 'Return to admin view', exact: true }).click();
    await page.locator('.blog-featured-card').getByRole('button', { name: 'Unpin post', exact: true }).waitFor();
    failPin = true;
    await page.locator('.blog-featured-card').getByRole('button', { name: 'Unpin post', exact: true }).click();
    await page.getByText('Could not update pinned post', { exact: true }).waitFor();
    assert(posts[0].isPinned, 'A failed request must preserve the previous pin state.');
    failPin = false;
    await page.locator('.blog-featured-card').getByRole('button', { name: 'Unpin post', exact: true }).click();
    await page.locator('.blog-featured-card .blog-post-link[href="/blog/Newer"]').waitFor();
    assert(writes.at(-1).isPinned === false, 'Unpin must save false and restore chronological featuring.');
    return 'Passed: pin/unpin, reload, pinned-draft privacy, failure handling, visitor order, footer stats, tall gallery/Markdown images, compact cards, and responsive widths.';
  } finally {
    await page.unroute('**/api/**', handler);
    await page.unroute('**/__blog_layout__/**', imageHandler);
  }
}
