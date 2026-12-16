async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(7500);
  await page.goto(baseURL + '/en/#projects');
  await page.waitForSelector('html[data-hydrated=true]');
  await page.route('**/*', route => {
    const req = route.request(), url = new URL(req.url());
    if (url.origin !== new URL(baseURL).origin || req.method() !== 'GET' || url.pathname.startsWith('/api/')) {
      errors.push(req.method() + ' ' + url.pathname);
      return route.abort();
    }
    return route.continue();
  });
  const button = name => page.getByRole('button', { name, exact: true });
  await page.locator('[data-project=dotlink] a[href="/demo/dotlink"]').click();
  await page.locator('.dl-demo').waitFor();
  const posts = page.getByRole('article');
  assert(await posts.count() === 3, 'Sample feed');
  await button('Trending').click();
  assert((await posts.first().innerText()).includes('cursor'), 'Top score');
  const score = posts.first().locator('.dl-actions strong');
  const votes = Number(await score.innerText());
  await button('Upvote').first().click();
  assert(Number(await score.innerText()) === votes + 1, 'Upvote');
  await button('Downvote').first().click();
  assert(Number(await score.innerText()) === votes - 1, 'Switch vote');
  await button('Downvote').first().click();
  assert(Number(await score.innerText()) === votes, 'Toggle vote');
  await button('Save post').first().click();
  await button('Saved').click();
  assert(await posts.count() === 1, 'Bookmark');
  await button('1 reply').click();
  await page.getByLabel('Write a reply').fill('My reply');
  await button('Reply').click();
  await page.getByText('My reply', { exact: false }).waitFor();
  await button('New post').click();
  await page.getByLabel('Title').fill('Test post');
  await page.getByRole('textbox', { name: 'Post', exact: true }).fill('Literal <b>text</b>');
  await button('Add to demo').click();
  assert((await posts.first().innerText()).includes('Literal <b>text</b>'), 'Post displays literal text');
  await page.getByRole('searchbox').fill('test post');
  assert(await posts.count() === 1, 'Search');
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth &&
      document.querySelector('.dl-demo').scrollWidth <= innerWidth), 'Viewport ' + width);
  }
  await page.reload();
  await page.locator('.dl-demo').waitFor();
  assert(await posts.count() === 3 && !await page.getByText('Test post').count(), 'Refresh resets local samples');
  await page.getByRole('link', { name: 'Portfolio' }).click();
  await page.waitForSelector('#projects');
  assert(page.url().endsWith('/en/#projects'), 'Back to portfolio');
  assert(!errors.length, errors.join('\n'));
  return { votes: true, comments: true, bookmarks: true, search: true, post: true, reset: true, localOnly: true };
}
