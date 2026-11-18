// All API writes and uploads are mocked. No external publications are made.
async (page, { baseURL = 'http://127.0.0.1:5173' } = {}) => {
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  let post;
  const savedOrders = [];
  const imageUrl = index => `https://images.test/${index}.png`;
  await page.addInitScript(() => {
    localStorage.setItem('auth_token', 'test-admin-token');
    localStorage.setItem('lcc-theme-mode', 'dark');
    localStorage.setItem('lcc-locale', 'en');
  });
  const apiHandler = async route => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (!path.startsWith('/api/')) return route.fallback();
    if (path === '/api/auth/me') return route.fulfill({ json: { id: 'author', name: 'Test admin', isAdmin: true } });
    if (!path.startsWith('/api/blog/posts')) return route.fulfill({ json: [] });
    if (path.endsWith('/media')) return route.fulfill({ json: { images: [{ url: imageUrl(4), fileName: 'fourth.png', size: 68 }] } });
    if (request.method() === 'GET') return route.fulfill({ json: post });
    const body = request.postDataJSON();
    savedOrders.push(body.imageUrls);
    post = {
      id: 'image-draft', status: 'Draft', socialMetrics: [], comments: [], reactions: [],
      author: { id: 'author', name: 'Test admin' }, createdAt: '2026-11-18T08:00:00Z',
      updatedAt: '2026-11-18T08:00:00Z', ...body,
    };
    return route.fulfill({ json: post });
  };
  const imageHandler = route => route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="#0070f3"/></svg>' });
  await page.route('**/api/**', apiHandler);
  for (const pattern of ['https://images.test/**', 'https://images.unsplash.com/**']) await page.route(pattern, imageHandler);
  const button = name => page.getByRole('button', { name, exact: true });
  const order = () => page.locator('.blog-editor-layout > div img').evaluateAll(images => images.map(image => image.src));
  const checkOrder = async expected => {
    assert(JSON.stringify(await order()) === JSON.stringify(expected), 'Editor images must reflect the selected order.');
    const previewOrder = await page.locator('.blog-editor-sidebar img').evaluateAll(images => images.map(image => image.src));
    assert(JSON.stringify(previewOrder) === JSON.stringify([...expected, ...expected]), 'Both social previews must reflect image order immediately.');
  };
  try {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto(baseURL + '/blog/admin');
    await button('Load test post').click();
    const original = await order();
    assert(await button('Move image 1 earlier').isDisabled(), 'The first image cannot move earlier.');
    assert(await button('Move image 3 later').isDisabled(), 'The last image cannot move later.');
    await button('Move image 3 earlier').focus();
    await page.keyboard.press('Enter');
    await checkOrder([original[0], original[2], original[1]]);
    await button('Move image 1 later').click();
    const reordered = [original[2], original[0], original[1]];
    await checkOrder(reordered);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Image controls must fit mobile screens.');
    await Promise.all([
      page.waitForResponse(response => response.request().method() === 'POST' && response.url().endsWith('/api/blog/posts')),
      button('Save draft').click(),
    ]);
    await page.waitForURL('**/blog/admin/image-draft');
    assert(JSON.stringify(savedOrders[0]) === JSON.stringify(reordered), 'Creating a draft must save the chosen image order.');
    await page.reload();
    await button('Move image 3 earlier').waitFor();
    await checkOrder(reordered);
    await page.locator('input[type=file]').setInputFiles({ name: 'fourth.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+yKk8AAAAASUVORK5CYII=', 'base64') });
    await button('Move image 4 earlier').waitFor();
    await button('Move image 4 earlier').click();
    await checkOrder([reordered[0], reordered[1], imageUrl(4), reordered[2]]);
    await button('Remove image 2').click();
    const finalOrder = [reordered[0], imageUrl(4), reordered[2]];
    await checkOrder(finalOrder);
    await Promise.all([
      page.waitForResponse(response => response.request().method() === 'PUT' && response.url().endsWith('/api/blog/posts/image-draft')),
      button('Save draft').click(),
    ]);
    await page.reload();
    await button('Move image 3 earlier').waitFor();
    await checkOrder(finalOrder);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
    await button('Move image 2 earlier').click();
    await checkOrder([imageUrl(4), reordered[0], reordered[2]]);
    return 'Passed: unsaved image ordering, keyboard moves, boundaries, mobile layout, preview order, create/save/reopen, uploaded images, removal, and desktop controls.';
  } finally {
    await page.unroute('**/api/**', apiHandler);
    for (const pattern of ['https://images.test/**', 'https://images.unsplash.com/**']) await page.unroute(pattern, imageHandler);
  }
}
