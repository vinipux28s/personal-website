// Run with Playwright browser_run_code_unsafe(filename). All API writes are mocked.
async (page, { baseURL = 'http://localhost:5173' } = {}) => {
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  let post = {
    id: '00000000-0000-0000-0000-000000000001', slug: 'publish-check', articleUrl: 'https://oleksandr-vinichenko.com/blog/publish-check', title: 'Publishing check', excerpt: 'A short article.',
    contentMarkdown: '## A heading\n\nThe article body.', imageUrls: [1, 2, 3].map(index => `https://images.test/${index}.png`), tags: [], status: 'Draft', readingTimeMinutes: 1,
    author: { id: 'author', name: 'Test admin' }, comments: [], reactions: [], socialMetrics: [{platform:'LinkedIn', externalUrl:null, reactionCount:null, commentCount:null, repostCount:null, lastSyncedAt:null}], commentCount: 0, reactionCount: 0,
    linkedInCopy: 'LinkedIn copy.', xCopy: 'X copy.', createdAt: '2026-10-07T08:00:00Z', updatedAt: '2026-10-07T08:00:00Z',
  };
  let failSave = false;
  let failBuffer = false;
  let failRepurpose = false;
  let creates = 0;
  let adminAccess = true;
  const publishing = [];
  const requests = [];
  await page.addInitScript(() => {
    localStorage.setItem('auth_token', 'test-admin-token');
    localStorage.setItem('lcc-theme-mode', 'dark');
    localStorage.setItem('lcc-locale', 'en');
  });
  const apiHandler = async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (!path.startsWith('/api/')) return route.fallback();
    const method = route.request().method();
    if (path === '/api/auth/me') return route.fulfill(adminAccess ? { json: { id: 'author', name: 'Test admin', email: 'admin@example.test', isAdmin: true } } : { status: 401, json: { message: 'Sign in required' } });
    if (!path.startsWith('/api/blog/posts')) return route.fulfill({ json: {} });
    if (method === 'GET') return route.fulfill({ json: path === '/api/blog/posts' ? (adminAccess || post.status === 'Published' ? [post] : []) : post });
    if (path.endsWith('/media')) return route.fulfill({ json: {images:[{url:'https://api.portfolio.test/blog-images/fourth.png', fileName:'fourth.png', size:68}]} });
    if (path.endsWith('/social-metrics/refresh')) {
      post.socialMetrics = [{platform:'LinkedIn', externalUrl:'https://www.linkedin.com/posts/example', reactionCount:13, commentCount:1, repostCount:null, lastSyncedAt:'2026-10-07T08:00:00Z'}];
      return route.fulfill({json:post});
    }
    if (path.endsWith('/repurpose')) return route.fulfill(failRepurpose
      ? { status: 502, json: { error: 'social_repurpose_failed', message: 'Social copy could not be generated. Try again; your saved draft was kept.' } }
      : {json:{linkedInCopy:'A source-based LinkedIn suggestion.', xCopy:'A distinct X suggestion.', suggestedImageUrl:null, imageRationale:'Use the article images.'}});
    const body = route.request().postDataJSON();
    requests.push({ path, method, body });
    if (path.endsWith('/publish')) {
      publishing.push(body);
      await new Promise(resolve => setTimeout(resolve, 150));
      post = { ...post, status: 'Published', publishedAt: '2026-10-07T08:00:00Z' };
      return route.fulfill({ json: {
        post, bufferDispatched: body.dispatchToBuffer && !failBuffer, devToDispatched: false,
        message: failBuffer ? 'Article published. LinkedIn: channel disconnected.' : body.dispatchToBuffer ? body.bufferPublishNow ? 'Article published. LinkedIn: submitted for immediate publishing.' : 'Article published. LinkedIn: added to the next queue slot.' : 'Article published.',
      } });
    }
    if (failSave) return route.fulfill({ status: 400, json: { message: 'Draft validation failed' } });
    if (method === 'POST') {
      creates++;
      post = { ...post, ...body, id: '00000000-0000-0000-0000-000000000002', status: 'Draft' };
    } else post = { ...post, ...body };
    return route.fulfill({ json: post });
  };
  await page.route('**/api/**', apiHandler);
  const imageHandler = route => route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="#0070f3"/></svg>'});
  for (const pattern of ['https://images.test/**','https://api.portfolio.test/blog-images/**','https://images.unsplash.com/**']) await page.route(pattern, imageHandler);
  // Exercise the real production hostname using the local Vite assets.
  const productionHandler = async (route) => {
    const url = new URL(route.request().url());
    const response = await page.request.get(`${baseURL}${url.pathname}${url.search}`);
    await route.fulfill({ response });
  };
  await page.route('https://oleksandr-vinichenko.com/**', productionHandler);
  await page.route('https://analytics.oleksandr-vinichenko.com/**', route => route.fulfill({ contentType: 'application/javascript', body: '' }));
  try {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('https://oleksandr-vinichenko.com/blog');
    await page.getByRole('heading', { name: 'Blog', exact: true }).waitFor();
    await page.getByRole('link', { name: 'Edit & publish draft' }).click();
    const publishNow = page.getByRole('button', { name: 'Publish now', exact: true });
    await publishNow.waitFor();
    await page.waitForFunction(() => !Array.from(document.querySelectorAll('button')).find(button => button.textContent.trim() === 'Publish now').disabled);
    assert(await page.getByRole('combobox', { name: 'Social publishing' }).inputValue() === 'now', 'Immediate publishing should be the default choice.');
    assert(await publishNow.evaluate(button => button.getBoundingClientRect().bottom < innerHeight), 'Publishing should be visible without scrolling through previews.');
    await page.setViewportSize({ width: 390, height: 900 });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Publish controls should fit mobile screens.');
    assert(await publishNow.evaluate(button => button.getBoundingClientRect().bottom < innerHeight), 'Mobile publishing should be visible near the top.');
    await page.locator('input[type=file]').first().setInputFiles({name:'fourth.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+yKk8AAAAASUVORK5CYII=','base64')});
    await page.getByRole('button',{name:'Remove image 4',exact:true}).waitFor();

    failSave = true;
    await publishNow.click();
    await page.getByText('Draft validation failed', { exact: true }).waitFor();
    assert(publishing.length === 0, 'A failed save must never publish stale article content.');
    failSave = false;
    await page.getByRole('button', { name: 'Save draft', exact: true }).click();
    await page.getByText('Draft saved', { exact: true }).waitFor();
    assert(publishing.length === 0, 'Saving a draft must not publish it.');
    failRepurpose = true;
    await page.getByRole('button', { name: 'Suggest LinkedIn & X copy', exact: true }).click();
    await page.getByText('Social copy could not be generated. Try again; your saved draft was kept.', { exact: true }).waitFor();
    assert(await page.getByLabel('LinkedIn', { exact: true }).inputValue() === 'LinkedIn copy.' &&
      await page.getByLabel('X', { exact: true }).inputValue() === 'X copy.', 'Failed repurposing must keep both editable social drafts.');
    assert(publishing.length === 0 && post.status === 'Draft', 'Failed repurposing must not publish the article.');
    failRepurpose = false;
    await page.getByRole('button', { name: 'Suggest LinkedIn & X copy', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('#blog-linkedin-copy').value === 'A source-based LinkedIn suggestion.');
    assert(await page.getByLabel('X', { exact: true }).inputValue() === 'A distinct X suggestion.', 'A failed repurpose must remain retryable.');
    await page.getByLabel('LinkedIn', { exact: true }).fill('');
    await page.getByLabel('X', { exact: true }).fill('');
    for (const [field, limit] of [['blog-linkedin-copy', 3000], ['blog-x-copy', 280]]) {
      assert((await page.locator(`label[for=${field}]`).locator('..').textContent()).includes(`0/${limit}`), 'Deleting generated text must reset the counter immediately.');
    }
    await Promise.all([
      page.waitForResponse(response => response.request().method() === 'PUT' && response.url().includes('/api/blog/posts/') && response.status() === 200),
      page.getByRole('button', { name: 'Save draft', exact: true }).click(),
    ]);
    await page.reload();
    await page.getByLabel('LinkedIn', { exact: true }).waitFor();
    assert(await page.getByLabel('LinkedIn', { exact: true }).inputValue() === '' && await page.locator('.blog-social-text').count() === 0, 'Cleared generated text must stay empty after reopening.');
    await page.getByLabel('LinkedIn', { exact: true }).fill('Reviewed LinkedIn draft');
    await page.getByLabel('X', { exact: true }).fill('Reviewed X draft');
    await page.getByRole('checkbox', { name: 'Include article link in LinkedIn / X posts', exact: true }).uncheck();
    await page.getByPlaceholder('Post title').fill('Latest edits are included');
    await publishNow.click();
    await page.getByRole('status').filter({ hasText: 'submitted for immediate publishing' }).waitFor();
    assert(publishing[0].bufferPublishNow === true && publishing[0].dispatchToBuffer === true, 'Publish now must request immediate social publishing.');
    assert(publishing[0].includeArticleLink === false, 'The link opt-out must reach the publish request.');
    assert(publishing[0].createNewSocialPosts === false, 'Existing queued posts should be updated by default.');
    const publishIndex = requests.findIndex(request => request.path.endsWith('/publish'));
    assert(requests[publishIndex - 1].body.title === 'Latest edits are included', 'Publish must save the latest editor content first.');
    assert(requests[publishIndex - 1].body.imageUrls.length === 4, 'An uploaded fourth image must be saved before social publishing.');
    assert(new URL(page.url()).pathname.startsWith('/blog/admin/'), 'The editor should keep the publishing result visible.');
    await page.getByRole('button', { name: 'Save changes', exact: true }).waitFor();
    await page.getByRole('button',{name:'Refresh publication links & engagement'}).click();
    await page.locator('[aria-label="13 reactions on LinkedIn"]').waitFor();
    await page.getByRole('link',{name:'View publication on LinkedIn',exact:true}).waitFor();
    await page.getByRole('checkbox', { name: 'Include article link in LinkedIn / X posts', exact: true }).check();
    await page.getByRole('checkbox',{name:/Create new social publications/}).check();
    await publishNow.click();
    await page.getByRole('status').filter({hasText:'submitted for immediate publishing'}).waitFor();
    assert(publishing.at(-1).includeArticleLink === true, 'Re-enabling article links must reach the publish request.');
    assert(publishing.at(-1).createNewSocialPosts === true, 'Replacing already-sent images must require an explicit new-publication choice.');
    await page.waitForFunction(() => !Array.from(document.querySelectorAll('input[type=checkbox]')).find(input => input.parentElement.textContent.includes('Create new social publications')).checked);
    await page.getByRole('combobox', { name: 'Social publishing' }).selectOption('queue');
    await page.getByRole('button', { name: 'Publish & queue', exact: true }).click();
    await page.getByRole('status').filter({ hasText: 'next queue slot' }).waitFor();
    assert(publishing.at(-1).bufferPublishNow === false, 'Queueing should be an explicit alternate choice.');
    await page.getByRole('checkbox', { name: 'Share to LinkedIn / X through Buffer' }).uncheck();
    await publishNow.click();
    await page.getByRole('status').filter({ hasText: /^Article published\.$/ }).waitFor();
    assert(publishing.at(-1).dispatchToBuffer === false, 'Website-only publishing must not dispatch social posts.');

    await page.goto(`${baseURL}/blog/admin`);
    await page.getByRole('heading', { name: 'New post', exact: true }).waitFor();
    assert(await publishNow.isDisabled(), 'Empty articles cannot be published.');
    await page.getByRole('button', { name: 'Load test post' }).click();
    // Remove fixture images so this check makes no third-party image requests.
    for (let index = 3; index >= 1; index--) await page.getByRole('button', { name: `Remove image ${index}`, exact: true }).click();
    failBuffer = true;
    await publishNow.click();
    await page.getByRole('status').filter({ hasText: 'channel disconnected' }).waitFor();
    assert(creates === 1, 'Publishing a new article must create it once.');
    await page.getByRole('button', { name: 'Save changes', exact: true }).waitFor();
    assert(new URL(page.url()).pathname.endsWith(post.id), 'Newly published articles should reopen in their saved editor.');
    adminAccess = false;
    await page.goto('https://oleksandr-vinichenko.com/blog/admin');
    await page.getByRole('heading', { name: 'Sign in to write', exact: true }).waitFor();
    assert(await page.getByRole('button', { name: 'Publish now', exact: true }).count() === 0, 'Production publishing must remain restricted to signed-in admins.');
    return 'Passed: production blog routes, draft management, repurpose failure/retry and draft preservation, visible mobile publishing, separate save, failed-save guard, immediate/queued/website-only publishing, saved content, single creation, visible Buffer failures, and protected editor access.';
  } finally {
    await page.unroute('**/api/**', apiHandler);
    await page.unroute('https://oleksandr-vinichenko.com/**', productionHandler);
    await page.unroute('https://analytics.oleksandr-vinichenko.com/**');
    for (const pattern of ['https://images.test/**','https://api.portfolio.test/blog-images/**','https://images.unsplash.com/**']) await page.unroute(pattern,imageHandler);
  }
}
