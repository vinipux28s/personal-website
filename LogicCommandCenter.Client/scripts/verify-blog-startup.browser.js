// Run with Playwright browser_run_code_unsafe(filename). Local server and mocked APIs only.
async (page) => {
  const assert = (value, message) => { if (!value) throw new Error(message); };
  const image = '20261101120000000-0123456789abcdef0123456789abcdef.png';
  const requests = [];
  let rejectVariants = false;
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450"><rect width="800" height="450" fill="#275d42"/></svg>';
  await page.addInitScript(() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('lcc-locale', 'en'); });
  await page.route('**/api/**', async route => {
    const url = new URL(route.request().url());
    if (!url.pathname.startsWith('/api/')) return route.continue();
    if (url.pathname.startsWith('/api/blog/media/')) return rejectVariants ? route.abort() : route.fulfill({ contentType: 'image/svg+xml', body: svg });
    if (url.pathname === '/api/blog/posts') {
      requests.push(url.search);
      const post = { id: 'public', slug: 'public', title: 'A public engineering article', excerpt: 'A concise engineering note.', status: 'Published', publishedAt: '2026-11-01T12:00:00Z', isPinned: true, imageUrls: [`${url.origin}/blog-images/${image}`], tags: ['React'], readingTimeMinutes: 2 };
      return route.fulfill({ json: url.searchParams.get('search') === 'missing' ? [] : [post] });
    }
    return route.fulfill({ json: {} });
  });
  await page.route('**/blog-images/**', route => route.fulfill({ contentType: 'image/svg+xml', body: svg }));
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('http://localhost:5173/blog');
    const cover = page.locator('.blog-featured-card img');
    await cover.waitFor();
    await page.waitForFunction(() => document.querySelector('.blog-featured-card img')?.complete);
    assert(await cover.getAttribute('fetchpriority') === 'high', 'Featured cover must have high priority.');
    assert((await cover.getAttribute('srcset')).includes('width=400 400w'), 'Covers must offer responsive variants.');
    assert(await page.locator('link[rel=preload][as=image]').count() === 1, 'Early public data must preload the featured cover.');
    assert(requests.filter(query => !query).length === 1, 'Anonymous startup must reuse its early public request.');
    const panel = page.locator('[data-native-controls-panel]');
    assert(await panel.evaluate(node => node.inert), 'Collapsed controls must be inert.');
    await page.locator('[data-theme-toggle]').evaluate(node => node.focus());
    assert(!await page.locator('[data-theme-toggle]').evaluate(node => node === document.activeElement), 'Collapsed controls must reject keyboard focus.');
    await page.locator('[data-site-controls-trigger]').click();
    assert(!await panel.evaluate(node => node.inert), 'Expanded controls must become operable.');
    await page.locator('[data-theme-toggle]').focus();
    assert(await page.locator('[data-theme-toggle]').evaluate(node => node === document.activeElement), 'Expanded controls must accept keyboard focus.');
    await page.getByRole('textbox', { name: 'Search articles', exact: true }).fill('missing');
    await page.getByText('No articles match your filters', { exact: true }).waitFor();
    assert(requests.some(query => query.includes('search=missing')), 'Search must use fresh filtered data.');
    rejectVariants = true;
    await page.goto('http://localhost:5173/blog?q=fallback');
    const fallback = page.locator('.blog-post-entry img').first();
    await page.waitForFunction(() => document.querySelector('.blog-post-entry img')?.currentSrc.includes('/blog-images/'));
    assert(!(await fallback.getAttribute('srcset')), 'Variant errors must fall back to the original image.');
    return 'Blog startup passed: one public fetch, featured preload/priority/srcset, inert collapsed controls, operable expanded controls, fresh search and original-image fallback.';
  } finally { await page.unroute('**/api/**'); await page.unroute('**/blog-images/**'); }
}
