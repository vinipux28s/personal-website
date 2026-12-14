// Run with run-browser-checks.mjs or Playwright browser_run_code_unsafe(filename).
// All API responses are mocked; no backend writes occur.
async (page, { baseURL = 'http://localhost:5173' } = {}) => {
  const assert = (condition, message) => { if (!condition) throw new Error(message); };

  const makePost = (overrides) => ({
    id: 'post-featured',
    slug: 'post-featured',
    title: 'Featured post with views',
    excerpt: 'Checking view count formatting and deduplication.',
    contentMarkdown: '## Overview\n\nBody text for blog view verification.',
    imageUrls: [],
    status: 'Published',
    isPinned: false,
    tags: ['.NET', 'React'],
    readingTimeMinutes: 4,
    publishedAt: '2026-10-12T09:00:00Z',
    createdAt: '2026-10-12T09:00:00Z',
    updatedAt: '2026-10-12T09:00:00Z',
    author: { id: 'author', name: 'Oleksandr Vinichenko' },
    reactionCount: 0,
    commentCount: 0,
    socialMetrics: [],
    comments: [],
    reactions: [],
    ...overrides,
  });

  const featuredPost = makePost({
    id: 'post-featured',
    slug: 'post-featured',
    title: 'Featured post with many views',
    publishedAt: '2026-10-12T09:00:00Z',
    viewCount: 1234,
  });
  const singularPost = makePost({
    id: 'post-singular',
    slug: 'post-singular',
    title: 'Single view post',
    publishedAt: '2026-10-10T09:00:00Z',
    viewCount: 1,
  });
  const manySlavicPost = makePost({
    id: 'post-twelve',
    slug: 'post-twelve',
    title: 'Twelve views post',
    publishedAt: '2026-10-08T09:00:00Z',
    viewCount: 12,
  });
  const legacyPost = makePost({
    id: 'post-legacy',
    slug: 'post-legacy',
    title: 'Legacy post without viewCount',
    publishedAt: '2026-10-06T09:00:00Z',
  });
  const draftPost = makePost({
    id: 'post-draft',
    slug: 'post-draft',
    title: 'Unpublished draft post',
    status: 'Draft',
    publishedAt: null,
    viewCount: 0,
  });

  let posts = [featuredPost, singularPost, manySlavicPost, legacyPost, draftPost];
  const viewPosts = [];

  let failViews = false;

  const handler = async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (!url.pathname.startsWith('/api/')) return route.fallback();
    if (url.pathname === '/api/auth/me') {
      const authed = Boolean(request.headers().authorization);
      return authed
        ? route.fulfill({ json: { id: 'author', name: 'Oleksandr Vinichenko', isAdmin: true } })
        : route.fulfill({ status: 401, json: { message: 'Unauthorized' } });
    }
    if (!url.pathname.startsWith('/api/blog/posts')) return route.fulfill({ json: [] });

    const parts = url.pathname.split('/');
    if (request.method() === 'POST' && parts.at(-1) === 'views') {
      const postId = decodeURIComponent(parts.at(-2));
      viewPosts.push(postId);
      if (failViews) return route.fulfill({ status: 500, json: { message: 'Simulated error' } });
      const target = posts.find((item) => item.id === postId);
      const nextCount = (target?.viewCount ?? 0) + 1;
      if (target) target.viewCount = nextCount;
      return route.fulfill({ json: { postId, viewCount: nextCount, counted: true } });
    }

    if (request.method() !== 'GET') {
      return route.fulfill({ status: 405, json: { message: 'Unexpected write' } });
    }

    if (url.pathname === '/api/blog/posts') {
      const includeDrafts = url.searchParams.get('includeDrafts') === 'true';
      return route.fulfill({
        json: posts.filter((item) => item.status === 'Published' || includeDrafts),
      });
    }

    if (url.pathname.includes('/by-slug/')) {
      const slug = decodeURIComponent(parts.at(-1));
      const found = posts.find((item) => item.slug === slug);
      return found ? route.fulfill({ json: found }) : route.fulfill({ status: 404, json: { message: 'Not found' } });
    }

    const id = decodeURIComponent(parts.at(-1));
    const found = posts.find((item) => item.id === id);
    return found ? route.fulfill({ json: found }) : route.fulfill({ status: 404, json: { message: 'Not found' } });
  };

  await page.addInitScript(() => {
    if (!window.name.includes('__blog_views_init__')) {
      localStorage.setItem('lcc-theme-mode', 'dark');
      localStorage.setItem('lcc-locale', 'en');
      localStorage.removeItem('auth_token');
      window.name = '__blog_views_init__';
    }
  });

  const errors = [];
  const onError = (error) => errors.push(error.message);
  page.on('pageerror', onError);
  await page.route('**/api/**', handler);

  const normalizeSpaces = (text) => text.replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim();

  try {
    // 1. Blog index: featured + regular cards, ArrowUpRight alignment, legacy post without viewCount
    await page.setViewportSize({ width: 1440, height: 950 });
    await page.goto(`${baseURL}/blog`);
    await page.locator('.blog-featured-card .blog-view-count').waitFor();

    const featuredViewText = normalizeSpaces(await page.locator('.blog-featured-card .blog-view-count').textContent());
    assert(featuredViewText === '1,234 views', `Expected featured view count "1,234 views", got "${featuredViewText}".`);
    assert(
      await page.locator('.blog-featured-card .blog-view-count').evaluate((el) => getComputedStyle(el).fontVariantNumeric.includes('tabular-nums')),
      'View count should use tabular-nums.',
    );

    const singularCard = page.locator('.blog-post-entry').filter({ has: page.locator('a[href="/blog/post-singular"]') });
    const singularViewText = normalizeSpaces(await singularCard.locator('.blog-view-count').textContent());
    assert(singularViewText === '1 view', `Expected singular view count "1 view", got "${singularViewText}".`);

    const legacyCard = page.locator('.blog-post-entry').filter({ has: page.locator('a[href="/blog/post-legacy"]') });
    await legacyCard.waitFor();
    assert(await legacyCard.locator('.blog-view-count').count() === 0, 'Legacy posts without viewCount must not render a view counter.');

    // Verify ArrowUpRight stays right-aligned and Eye is not a direct child SVG of .blog-post-date
    for (const selector of ['.blog-featured-card', '.blog-post-entry']) {
      const card = page.locator(selector).first();
      const layout = await card.locator('.blog-post-date').evaluate((container) => {
        const directSvgs = Array.from(container.children).filter((child) => child.tagName.toLowerCase() === 'svg');
        const containerRect = container.getBoundingClientRect();
        const arrowRect = directSvgs[0]?.getBoundingClientRect();
        const viewRect = container.querySelector('.blog-view-count')?.getBoundingClientRect();
        return {
          directSvgCount: directSvgs.length,
          arrowNearRight: arrowRect ? Math.abs(containerRect.right - arrowRect.right) < 4 : false,
          viewBeforeArrow: viewRect && arrowRect ? viewRect.right <= arrowRect.left + 1 : false,
        };
      });
      assert(layout.directSvgCount === 1, `${selector}: .blog-post-date must have only ArrowUpRight as direct SVG child.`);
      assert(layout.arrowNearRight, `${selector}: ArrowUpRight must stay pinned to the right edge.`);
      assert(layout.viewBeforeArrow, `${selector}: view count must sit to the left of ArrowUpRight.`);
    }

    // Check dark & light theme contrast and mobile widths
    for (const theme of ['dark', 'light']) {
      await page.evaluate((mode) => {
        localStorage.setItem('lcc-theme-mode', mode);
        window.dispatchEvent(new CustomEvent('lcc:theme-change', { detail: { themeMode: mode } }));
      }, theme);
      for (const width of [1440, 390, 320]) {
        await page.setViewportSize({ width, height: 900 });
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Blog index overflow at ${width}px in ${theme}.`);
      }
    }

    // 2. All 5 locales: en, bg, de, uk, ru (verify plural forms: 1, 12, 1234)
    await page.setViewportSize({ width: 1440, height: 950 });
    const localeExpectations = [
      { locale: 'en', intl: 'en-US', one: 'view', twelve: 'views', big: 'views' },
      { locale: 'bg', intl: 'bg-BG', one: 'преглед', twelve: 'прегледа', big: 'прегледа' },
      { locale: 'de', intl: 'de-DE', one: 'Aufruf', twelve: 'Aufrufe', big: 'Aufrufe' },
      { locale: 'uk', intl: 'uk-UA', one: 'перегляд', twelve: 'переглядів', big: 'перегляди' },
      { locale: 'ru', intl: 'ru-RU', one: 'просмотр', twelve: 'просмотров', big: 'просмотра' },
    ];
    for (const spec of localeExpectations) {
      await page.evaluate((loc) => {
        localStorage.setItem('lcc-locale', loc);
        window.dispatchEvent(new CustomEvent('lcc:locale-change', { detail: { locale: loc } }));
      }, spec.locale);
      await page.waitForFunction((loc) => document.documentElement.lang === loc, spec.locale);

      const expectedOne = normalizeSpaces(`${new Intl.NumberFormat(spec.intl).format(1)} ${spec.one}`);
      const expectedTwelve = normalizeSpaces(`${new Intl.NumberFormat(spec.intl).format(12)} ${spec.twelve}`);
      const expectedBig = normalizeSpaces(`${new Intl.NumberFormat(spec.intl).format(1234)} ${spec.big}`);

      const actualOne = normalizeSpaces(await singularCard.locator('.blog-view-count').textContent());
      const actualTwelve = normalizeSpaces(
        await page.locator('.blog-post-entry').filter({ has: page.locator('a[href="/blog/post-twelve"]') }).locator('.blog-view-count').textContent(),
      );
      const actualBig = normalizeSpaces(await page.locator('.blog-featured-card .blog-view-count').textContent());

      assert(actualOne === expectedOne, `[${spec.locale}] Expected "${expectedOne}", got "${actualOne}".`);
      assert(actualTwelve === expectedTwelve, `[${spec.locale}] Expected "${expectedTwelve}", got "${actualTwelve}".`);
      assert(actualBig === expectedBig, `[${spec.locale}] Expected "${expectedBig}", got "${actualBig}".`);
    }

    // Switch back to English
    await page.evaluate(() => {
      localStorage.setItem('lcc-locale', 'en');
      window.dispatchEvent(new CustomEvent('lcc:locale-change', { detail: { locale: 'en' } }));
    });
    await page.waitForFunction(() => document.documentElement.lang === 'en');

    // 3. BlogPostPage: shows view count, fires POST /views ONCE, updates count from response, deduplicates across reload
    assert(viewPosts.length === 0, 'Blog index must not fire POST /views.');
    await page.locator('.blog-featured-card .blog-post-link').click();
    await page.locator('.blog-article-date .blog-view-count').waitFor();

    // Wait for POST /views to resolve and update UI from 1,234 -> 1,235
    await page.waitForFunction(() => {
      const text = document.querySelector('.blog-article-date .blog-view-count')?.textContent?.replace(/\s+/g, ' ').trim();
      return text === '1,235 views';
    });
    assert(viewPosts.length === 1 && viewPosts[0] === 'post-featured', `Expected exactly 1 POST /views for post-featured, got ${JSON.stringify(viewPosts)}.`);

    // Verify sessionStorage persisted the viewed post ID
    const storedIds = await page.evaluate(() => JSON.parse(sessionStorage.getItem('lcc-blog-viewed-v1') || '[]'));
    assert(storedIds.includes('post-featured'), 'sessionStorage should persist viewed post ID.');

    // Reload same published post in same session: MUST NOT fire a second POST /views
    await page.reload();
    await page.locator('.blog-article-date .blog-view-count').waitFor();
    await page.waitForTimeout(250);
    assert(viewPosts.length === 1, `Reload in same session must not fire duplicate POST /views (got ${viewPosts.length}).`);
    const reloadedViewText = normalizeSpaces(await page.locator('.blog-article-date .blog-view-count').textContent());
    assert(reloadedViewText === '1,235 views', `Expected "1,235 views" after reload, got "${reloadedViewText}".`);

    // 4. Draft post: MUST NOT fire POST /views
    await page.evaluate(() => localStorage.setItem('auth_token', 'test-admin-token'));
    await page.goto(`${baseURL}/blog/post-draft`);
    await page.getByRole('heading', { level: 1, name: draftPost.title }).waitFor();
    await page.waitForTimeout(250);
    assert(!viewPosts.includes('post-draft'), 'Draft posts must never fire POST /views.');

    // 5. Admin editor: shows view count for published post, hides for draft post
    await page.goto(`${baseURL}/blog/admin/post-featured`);
    await page.locator('.blog-publish-panel .blog-view-count').waitFor();
    const adminViewText = normalizeSpaces(await page.locator('.blog-publish-panel .blog-view-count').textContent());
    assert(adminViewText === '1,235 views', `Expected admin view count "1,235 views", got "${adminViewText}".`);

    await page.goto(`${baseURL}/blog/admin/post-draft`);
    await page.getByRole('heading', { name: 'Edit post', exact: true }).waitFor();
    assert(await page.locator('.blog-publish-panel .blog-view-count').count() === 0, 'Draft editor must not display published view count.');

    // 6. Legacy post page without viewCount renders cleanly without errors even if POST /views fails
    failViews = true;
    await page.goto(`${baseURL}/blog/post-legacy`);
    await page.getByRole('heading', { level: 1, name: legacyPost.title }).waitFor();
    await page.waitForTimeout(200);
    assert(await page.locator('.blog-article-date .blog-view-count').count() === 0, 'Legacy post without viewCount should stay clean when POST /views fails.');
    assert(viewPosts.includes('post-legacy'), 'Published legacy post still attempts POST /views once.');
    failViews = false;

    // 7. Storage-blocked browser resilience: sessionStorage throws SecurityError, tracking still works without errors
    await page.addInitScript(() => {
      if (window.name === '__blog_views_blocked_storage__') {
        Object.defineProperty(window, 'sessionStorage', {
          configurable: true,
          get() { throw new DOMException('Storage disabled', 'SecurityError'); },
        });
      }
    });
    await page.evaluate(() => { window.name = '__blog_views_blocked_storage__'; });
    await page.goto(`${baseURL}/blog/post-singular`);
    await page.locator('.blog-article-date .blog-view-count').waitFor();
    await page.waitForFunction(() => {
      const text = document.querySelector('.blog-article-date .blog-view-count')?.textContent?.replace(/\s+/g, ' ').trim();
      return text === '2 views';
    });
    assert(viewPosts.filter((id) => id === 'post-singular').length === 1, 'Storage-blocked browser must still record view once without throwing.');

    assert(errors.length === 0, `Browser runtime errors: ${errors.join('; ')}`);
    return 'Passed: blog index/featured/article/admin view counts, ArrowUpRight alignment, 5 locales + Slavic pluralization, single POST /views with session deduplication, draft guard, legacy post fallback, and both themes across viewports.';
  } finally {
    page.off('pageerror', onError);
    await page.unroute('**/api/**', handler);
  }
}
