// Run with the Playwright browser_run_code_unsafe tool's filename argument.
// Uses the existing localhost:5173 preview and mocked API responses; no posts are written.
async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  const paragraph = 'The worker clears its cached snapshot after sync. Readers see fresh data without polling the database on every request. ';
  const markdown = [
    '## **Cache** invalidation', paragraph.repeat(8),
    '### The tradeoff', paragraph.repeat(8),
    '```markdown\n## Not a real section\n```',
    '## Cache invalidation', paragraph.repeat(8),
    '## Cache invalidation 2', paragraph.repeat(8),
    '\u041e\u0433\u0440\u0430\u043d\u0438\u0447\u0435\u043d\u0438\u044f\n------------', paragraph.repeat(8),
    '## Conclusion', paragraph.repeat(8),
    '[Back to the first section](#section-cache-invalidation)',
  ].join('\n\n');
  const post = {
    id: 'blog-design-verification', slug: 'blog-design-verification',
    title: 'A small cache, a stale dashboard', excerpt: 'What changed when the sync worker started invalidating its snapshot.',
    contentMarkdown: markdown, imageUrls: [], status: 'Published', tags: ['.NET', 'Operations'],
    readingTimeMinutes: 6, publishedAt: '2026-10-06T09:00:00Z', createdAt: '2026-10-06T09:00:00Z', updatedAt: '2026-10-06T09:00:00Z',
    author: { id: 'author', name: 'Oleksandr Vinichenko' }, reactionCount: 0, commentCount: 0,
    socialMetrics: [], comments: [], reactions: [],
  };
  const plainPost = { ...post, id: 'plain-post', slug: 'plain-post', title: 'A note without sections', contentMarkdown: 'A short paragraph without any headings.' };
  const routePattern = '**/api/blog/posts**';
  const handler = async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.includes('/by-slug/')) {
      await route.fulfill({ json: url.pathname.endsWith('plain-post') ? plainPost : post });
    } else {
      const tag = url.searchParams.get('tag');
      const search = url.searchParams.get('search')?.toLowerCase();
      const more = Array.from({ length: 13 }, (_, index) => ({ ...post,
        id: 'notes-' + index, slug: 'notes-' + index, title: 'Systems note ' + index,
        publishedAt: '2025-02-01T10:00:00Z' }));
      const posts = [post, plainPost, ...more].filter((item) => (!tag || item.tags.includes(tag)) && (!search || item.title.toLowerCase().includes(search)));
      await route.fulfill({ json: posts });
    }
  };
  await page.route(routePattern, handler);
  await page.addInitScript(() => {
    localStorage.setItem('lcc-theme-mode', 'dark');
    localStorage.setItem('lcc-locale', 'en');
    localStorage.removeItem('auth_token');
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: async (text) => { window.__copiedArticleLink = text; },
    } });
  });
  const errors = [];
  const onError = (error) => errors.push(error.message);
  page.on('pageerror', onError);
  try {
    await page.setViewportSize({ width: 1600, height: 950 });
    await page.goto(baseURL + '/blog/blog-design-verification#section-cache-invalidation-2-2');
    await page.locator('#section-cache-invalidation-2-2').waitFor();
    const toc = page.getByRole('navigation', { name: 'Table of contents' });
    assert(await toc.getByRole('link').count() === 6, 'Contents should include rendered h2/h3, excluding headings in code fences.');
    const ids = await page.locator('.blog-article-prose h2, .blog-article-prose h3').evaluateAll((nodes) => nodes.map((node) => node.id));
    assert(new Set(ids).size === ids.length, 'Duplicate headings must get unique anchors, including suffix collisions.');
    const unicodeId = 'section-\u043e\u0433\u0440\u0430\u043d\u0438\u0447\u0435\u043d\u0438\u044f';
    assert(ids.includes(unicodeId), `Unicode and setext headings should have readable anchors: ${JSON.stringify(ids)}.`);
    assert(ids.includes('section-cache-invalidation-2-2'), 'Explicit suffixes must not collide with generated duplicate anchors.');
    await page.waitForFunction(() => Math.abs(document.getElementById('section-cache-invalidation-2-2').getBoundingClientRect().top - 112) < 5);
    await toc.getByRole('link', { name: 'The tradeoff', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.blog-toc a[aria-current]')?.getAttribute('href') === '#section-the-tradeoff');
    assert(await page.locator('.blog-toc-inner').evaluate((node) => node.getBoundingClientRect().top >= 100), 'Contents should remain visible while reading.');
    await page.locator(`[id="${unicodeId}"]`).evaluate((node) => node.scrollIntoView());
    await page.waitForFunction((id) => document.querySelector('.blog-toc a[aria-current]')?.getAttribute('href') === `#${id}`, unicodeId);
    await page.goto(`${baseURL}/blog/blog-design-verification#${encodeURIComponent(unicodeId)}`);
    await page.locator(`[id="${unicodeId}"]`).waitFor();
    await page.waitForFunction((id) => Math.abs(document.getElementById(id).getBoundingClientRect().top - 112) < 5, unicodeId);
    assert(await page.getByRole('link', { name: 'Back to the first section' }).getAttribute('target') === null, 'Internal Markdown anchors should stay in the current tab.');
    await page.locator('.blog-article-meta').getByRole('button', { name: 'Copy article link' }).click();
    assert(await page.evaluate(() => window.__copiedArticleLink) === baseURL + '/blog/blog-design-verification', 'Copy should share the article URL without the active section.');
    const linkedInUrl = await page.locator('.blog-article-meta').getByRole('link', { name: 'Share article on LinkedIn' }).getAttribute('href');
    assert(new URL(linkedInUrl).searchParams.get('url') === baseURL + '/blog/blog-design-verification', 'LinkedIn should receive the canonical article URL.');

    for (const theme of ['dark', 'light']) {
      await page.evaluate((mode) => {
        localStorage.setItem('lcc-theme-mode', mode);
        window.dispatchEvent(new CustomEvent('lcc:theme-change', { detail: { themeMode: mode } }));
      }, theme);
      for (const width of [1600, 1024, 390, 320]) {
        await page.setViewportSize({ width, height: 900 });
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Article overflow at ${width}px in ${theme}.`);
        assert(await toc.isVisible(), `Contents should remain accessible at ${width}px.`);
      }
    }
    await page.locator('.blog-toc summary').click();
    assert(!await toc.isVisible(), 'Mobile contents should collapse.');
    await page.locator('.blog-toc summary').click();
    await page.getByRole('button', { name: 'Like', exact: true }).click();
    await page.getByRole('dialog').waitFor();
    await page.keyboard.press('Escape');

    await page.goto(baseURL + '/blog/plain-post');
    await page.getByRole('heading', { level: 1, name: plainPost.title }).waitFor();
    assert(await page.locator('.blog-toc').count() === 0, 'Short posts should not show an empty contents panel.');
    await page.goto(baseURL + '/blog');
    await page.locator('.blog-featured-card').getByRole('heading', { level: 2, name: post.title }).waitFor();
    assert(await page.locator('.blog-post-entry').count() === 14, 'Index should render the article list.');
    await page.getByRole('textbox', { name: 'Search articles' }).fill('without sections');
    await page.waitForFunction(() => document.querySelectorAll('.blog-post-entry').length === 1);
    assert(await page.getByRole('heading', { level: 2 }).innerText() === plainPost.title, 'Search should filter the editorial article list.');
    await page.getByRole('button', { name: 'Clear search' }).click();
    await page.waitForFunction(() => document.querySelectorAll('.blog-post-entry').length === 14);
    await page.getByRole('button', { name: 'Operations', exact: true }).click();
    await page.waitForURL('**/blog?tag=Operations');
    await page.getByRole('button', { name: 'Operations', exact: true, pressed: true }).waitFor();
    assert(errors.length === 0, `Browser runtime errors: ${errors.join('; ')}`);
    return 'Passed: heading anchors, deep links, active sections, sticky contents, mobile collapse, sharing, reactions sign-in, no-heading posts, index search and topics, both themes at four widths.';
  } finally {
    page.off('pageerror', onError);
    await page.unroute(routePattern, handler);
  }
}
