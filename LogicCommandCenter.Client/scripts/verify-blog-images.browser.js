// Run with Playwright browser_run_code_unsafe(filename). No external publications are made.
async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const assert = (value, message) => { if (!value) throw new Error(message); };
  const post = {
    id: 'image-post', slug: 'image-check', title: 'Four images in one article', excerpt: 'A gallery and publication links.',
    contentMarkdown: '## Article\n\nA short article.', imageUrls: [1, 2, 3, 4].map(index => `/__blog_gallery/image-${index}.svg`),
    tags: [], status: 'Published', readingTimeMinutes: 1, publishedAt: '2026-10-07T08:00:00Z',
    author: { id: 'author', name: 'Test author' }, comments: [], reactions: [], commentCount: 0, reactionCount: 0,
    socialMetrics: [
      { platform: 'LinkedIn', externalUrl: 'https://www.linkedin.com/posts/example', reactionCount: 13, commentCount: 1, repostCount: null, lastSyncedAt: '2026-10-07T08:00:00Z' },
      { platform: 'X', externalUrl: 'https://x.com/example/status/1', reactionCount: 0, commentCount: 0, repostCount: 0, lastSyncedAt: '2026-10-07T08:00:00Z' },
    ],
  };
  const apiHandler = route => route.fulfill({ json: post });
  const imageHandler = route => route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500"><rect width="800" height="500" fill="#0070f3"/></svg>' });
  await page.addInitScript(() => { localStorage.removeItem('auth_token'); localStorage.setItem('lcc-theme-mode', 'dark'); localStorage.setItem('lcc-locale', 'en'); });
  await page.route('**/api/blog/posts/by-slug/image-check', apiHandler);
  await page.route('**/__blog_gallery/**', imageHandler);
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(baseURL + '/blog/image-check');
    const viewer = page.getByRole('dialog', { name: 'Images for Four images in one article' });
    await page.getByRole('button', { name: 'View image 4 of 4' }).click();
    await viewer.waitFor();
    assert(await viewer.getByRole('img', { name: 'Four images in one article, image 4', exact: true }).count() === 1, 'The fourth image must open at full size.');
    await viewer.getByRole('button', { name: 'Next image' }).click();
    await page.waitForFunction(() => document.querySelector('.blog-lightbox-count').textContent === '1 / 4');
    await page.keyboard.press('ArrowLeft');
    await page.waitForFunction(() => document.querySelector('.blog-lightbox-count').textContent === '4 / 4');
    await viewer.getByRole('button', { name: 'Select image 2' }).click();
    assert(await viewer.getByRole('button', { name: 'Select image 2' }).getAttribute('aria-pressed') === 'true', 'Thumbnails should select the displayed image.');
    await page.keyboard.press('Escape');
    assert(!await viewer.isVisible(), 'Escape should close the native modal.');
    assert(await page.getByRole('button', { name: 'View image 4 of 4' }).evaluate(button => document.activeElement === button), 'Closing should restore focus to the gallery.');
    assert(await page.getByRole('link', { name: 'View publication on LinkedIn', exact: true }).getAttribute('href') === post.socialMetrics[0].externalUrl, 'LinkedIn must link to the actual publication.');
    assert(await page.getByRole('link', { name: 'View publication on X (Twitter)', exact: true }).getAttribute('href') === post.socialMetrics[1].externalUrl, 'X must link to the actual publication.');
    assert(await page.locator('[aria-label="13 reactions on LinkedIn"]').count() === 1, 'Cached reactions should be displayed.');
    assert(await page.locator('[aria-label="0 reposts on LinkedIn"]').count() === 0, 'Unavailable counters must not be represented as zero.');
    assert(await page.locator('[aria-label="0 likes on X (Twitter)"]').count() === 1, 'A genuine zero returned by Buffer should remain visible.');
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 800 });
      await page.getByRole('button', { name: 'View image 1 of 4' }).click();
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Gallery should fit ${width}px screens.`);
      await viewer.getByRole('img', { name: 'Four images in one article, image 1', exact: true }).dispatchEvent('pointerdown', { pointerType: 'touch', clientX: 250 });
      await viewer.getByRole('img', { name: 'Four images in one article, image 1', exact: true }).dispatchEvent('pointerup', { pointerType: 'touch', clientX: 100 });
      await page.waitForFunction(() => document.querySelector('.blog-lightbox-count').textContent === '2 / 4');
      await viewer.getByRole('button', { name: 'Close image viewer' }).click();
    }
    post.socialMetrics[0].lastSyncedAt = null;
    post.socialMetrics[0].reactionCount = null;
    post.socialMetrics[0].commentCount = null;
    await page.reload();
    await page.getByText('Engagement unavailable yet', { exact: true }).waitFor();
    assert(await page.getByRole('link', { name: 'View publication on LinkedIn', exact: true }).isVisible(), 'Publication links should remain available when engagement is pending.');
    return 'Passed: four-image browsing, full-size viewer, arrows, keyboard, focus restoration, thumbnails, touch navigation, mobile widths, publication links, genuine zero metrics, and unavailable counters.';
  } finally {
    await page.unroute('**/api/blog/posts/by-slug/image-check', apiHandler);
    await page.unroute('**/__blog_gallery/**', imageHandler);
  }
}
