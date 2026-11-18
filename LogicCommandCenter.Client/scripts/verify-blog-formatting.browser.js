// All API writes and clipboard operations are mocked; no social posts are created.
async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const assert = (value, message) => { if (!value) throw new Error(message); };
  const fence = String.fromCharCode(96).repeat(3);
  const tick = String.fromCharCode(96);
  const labelledCode = "const message = '" + 'x'.repeat(180) + "';\n";
  const unlabelledCode = '  unlabelled  text\n    keep indentation\n';
  const columns = Array.from({ length: 16 }, (_, i) => 'Column ' + i);
  const markdown = [
    '## Formatting fixture',
    'First paragraph with **bold**, *emphasis*, and ' + tick + 'inline code' + tick + '.',
    'Second paragraph with a [link](https://example.test/docs).  \nAn explicit line break.',
    '- Parent item\n  - Nested item\n- Another item',
    '1. First step\n2. Second step',
    '- [x] Complete\n- [ ] Pending',
    '> A quoted paragraph.',
    '| ' + columns.join(' | ') + ' |\n| ' + columns.map(() => '---').join(' | ') + ' |\n| ' + columns.map(() => 'Cell content').join(' | ') + ' |',
    fence + 'javascript\n' + labelledCode + fence,
    fence + '\n' + unlabelledCode + fence,
  ].join('\n\n');
  const canonicalBase = 'https://canonical.example.test/blog/';
  let post = {
    id: '00000000-0000-0000-0000-000000000001', slug: 'formatting-check',
    articleUrl: canonicalBase + 'formatting-check', title: 'Formatting check', excerpt: 'Saved excerpt.',
    contentMarkdown: markdown, imageUrls: [], tags: [], status: 'Draft', isPinned: false,
    readingTimeMinutes: 2, author: { id: 'author', name: 'Test admin' },
    comments: [], reactions: [], socialMetrics: [], commentCount: 0, reactionCount: 0,
    linkedInCopy: 'First line.\r\nSecond line.\r\n\r\n- Keep  two spaces',
    xCopy: 'An X paragraph.\r\n\r\nSecond line.',
    createdAt: '2026-10-25T08:00:00Z', updatedAt: '2026-10-25T08:00:00Z',
  };
  const apiHandler = async route => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (!path.startsWith('/api/')) return route.fallback();
    if (path === '/api/auth/me') return route.fulfill({ json: { id: 'author', name: 'Test admin', isAdmin: true } });
    if (!path.startsWith('/api/blog/posts')) return route.fulfill({ json: [] });
    if (request.method() === 'PUT') {
      const data = request.postDataJSON();
      const slug = data.slug.trim().toLowerCase().replace(/\s+/g, '-');
      post = { ...post, ...data, slug, articleUrl: canonicalBase + slug };
      return route.fulfill({ json: post });
    }
    assert(request.method() === 'GET', 'This check must never publish an article or send a Buffer request.');
    return route.fulfill({ json: path === '/api/blog/posts' ? [post] : post });
  };
  await page.addInitScript(() => {
    localStorage.setItem('auth_token', 'test-admin-token');
    localStorage.setItem('lcc-locale', 'en');
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: async text => {
        if (window.__clipboardFail) throw new Error('Clipboard unavailable');
        window.__copiedText = text;
      },
    } });
  });
  await page.route('**/api/**', apiHandler);
  const imageHandler = route => route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"/>' });
  await page.route('https://images.unsplash.com/**', imageHandler);
  const proseStyles = locator => locator.evaluate(root => {
    const style = selector => {
      const value = getComputedStyle(root.querySelector(selector));
      return { font: value.fontFamily, size: value.fontSize, line: value.lineHeight,
        top: value.marginTop, bottom: value.marginBottom, list: value.listStyleType, color: value.color };
    };
    return { paragraph: style('p'), heading: style('h2'), list: style('ul'), table: style('table') };
  });
  try {
    for (const theme of ['dark', 'light']) {
      for (const width of [1440, 390]) {
        await page.setViewportSize({ width, height: 950 });
        await page.goto(baseURL + '/blog/admin/' + post.id);
        await page.getByLabel('LinkedIn', { exact: true }).waitFor();
        await page.evaluate(value => localStorage.setItem('lcc-theme-mode', value), theme);
        await page.reload();
        await page.getByLabel('LinkedIn', { exact: true }).waitFor();
        await page.getByRole('button', { name: 'Preview', exact: true }).click();
        const preview = page.locator('.blog-editor-preview .blog-markdown');
        await preview.locator('h2').waitFor();
        assert(await preview.locator('ul ul').count() === 1, 'Nested list structure must survive preview.');
        assert(await preview.locator('input[type=checkbox]').count() === 2, 'GFM task lists must render.');
        assert(await preview.locator('br').count() === 1, 'Explicit Markdown line breaks must render.');
        const editorStyles = await proseStyles(preview);
        assert(parseFloat(editorStyles.paragraph.bottom) > 0 && editorStyles.list.list === 'disc', 'Prose spacing and list markers must be enabled: ' + JSON.stringify(editorStyles));
        assert(JSON.stringify(await preview.locator('pre code').allTextContents()) === JSON.stringify([labelledCode, unlabelledCode]), 'Code whitespace must survive rendering.');
        for (const code of await preview.locator('pre code').all()) {
          assert(await code.evaluate(el => getComputedStyle(el).whiteSpace) === 'pre', 'Both labelled and unlabelled code must preserve whitespace.');
          assert(await code.evaluate(el => getComputedStyle(el).paddingLeft) === '0px', 'Block code must not inherit inline-code padding.');
        }
        assert(await preview.locator('pre').first().evaluate(el => el.scrollWidth > el.clientWidth), 'Wide code must scroll inside its panel.');
        assert(await preview.locator('.blog-markdown-table').evaluate(el => getComputedStyle(el).overflowX) === 'auto', 'Tables must have an overflow region.');
        assert(await preview.locator('.blog-markdown-table').evaluate(el => el.scrollWidth > el.clientWidth), 'Wide tables must scroll instead of squeezing their columns.');
        await preview.getByRole('button', { name: 'Copy code', exact: true }).nth(1).click();
        assert(await page.evaluate(() => window.__copiedText) === unlabelledCode, 'Copy code must preserve unlabelled code indentation and newlines.');
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Editor must fit the viewport.');

        const outgoingLinkedIn = 'First line.\nSecond line.\n\n- Keep  two spaces\n\n' + post.articleUrl;
        const outgoingX = 'An X paragraph.\n\nSecond line.\n\n' + post.articleUrl;
        assert(JSON.stringify(await page.locator('.blog-social-text').allTextContents()) === JSON.stringify([outgoingLinkedIn, outgoingX]), 'Social previews must show normalized final text and the canonical URL.');
        assert((await page.locator('label[for=blog-x-copy]').locator('..').textContent()).includes(outgoingX.length + '/280'), 'Character count must include the canonical link.');
        await page.getByRole('button', { name: 'Copy comment', exact: true }).click();
        assert(await page.evaluate(() => window.__copiedText) === 'Read more @ ' + post.articleUrl, 'Manual comments must use the canonical link.');
        if (width === 1440) await preview.screenshot({ path: '../artifacts/blog-formatting-editor-' + theme + '.png' });

        await page.goto(baseURL + '/blog/' + post.slug);
        const article = page.locator('.blog-article .blog-markdown');
        await article.locator('h2').waitFor();
        assert(JSON.stringify(await proseStyles(article)) === JSON.stringify(editorStyles), 'Article and editor must share typography in ' + theme + ' at ' + width + 'px.');
        assert(JSON.stringify(await article.locator('pre code').allTextContents()) === JSON.stringify([labelledCode, unlabelledCode]), 'Published article code must match the editor.');
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Article must fit the viewport.');
        if (width === 390) await article.screenshot({ path: '../artifacts/blog-formatting-article-' + theme + '-mobile.png' });
      }
    }

    await page.goto(baseURL + '/blog/admin/' + post.id);
    await page.getByLabel('LinkedIn', { exact: true }).waitFor();
    await page.getByLabel('LinkedIn', { exact: true }).fill('');
    await page.getByLabel('X', { exact: true }).fill('');
    assert(await page.locator('.blog-social-text').count() === 0, 'Cleared fields must not preview hidden fallback copy or a link-only post.');
    for (const [field, limit] of [['blog-linkedin-copy', 3000], ['blog-x-copy', 280]]) {
      assert((await page.locator(`label[for=${field}]`).locator('..').textContent()).includes(`0/${limit}`), 'Cleared fields must count as zero.');
    }
    await page.getByRole('button', { name: 'Save draft', exact: true }).click();
    await page.getByText('Draft saved', { exact: true }).waitFor();
    await page.reload();
    await page.getByLabel('LinkedIn', { exact: true }).waitFor();
    assert(await page.getByLabel('LinkedIn', { exact: true }).inputValue() === '' && await page.getByLabel('X', { exact: true }).inputValue() === '', 'Saved empty social drafts must remain empty after reopening.');
    assert(await page.locator('.blog-social-text').count() === 0, 'Reopened empty drafts must keep zero-length previews.');
    await page.getByLabel('LinkedIn', { exact: true }).fill('LinkedIn draft');
    await page.getByLabel('X', { exact: true }).fill('x'.repeat(280));
    const includeLink = page.getByRole('checkbox', { name: 'Include article link in LinkedIn / X posts', exact: true });
    assert(await includeLink.isChecked(), 'Automatic article links should be enabled by default.');
    assert(await page.getByText('Article link included in this preview.', { exact: true }).count() === 2, 'Both saved previews must identify the included article link.');
    await includeLink.focus();
    await page.keyboard.press('Space');
    assert((await page.locator('label[for=blog-x-copy]').locator('..').textContent()).includes('280/280'), 'Opting out must restore the full X character limit.');
    assert(await page.getByText('Shorten social copy that exceeds its limit.', { exact: false }).count() === 0, 'Opting out must clear the link-related over-limit warning.');
    assert(JSON.stringify(await page.locator('.blog-social-text').allTextContents()) === JSON.stringify(['LinkedIn draft', 'x'.repeat(280)]), 'Unchecked links must be absent from both previews.');
    assert(await page.getByText('Automatic article link off. Links in your text are kept.', { exact: true }).count() === 2, 'Both previews must identify the link opt-out.');
    await includeLink.check();
    assert((await page.locator('.blog-social-text').first().textContent()).endsWith(post.articleUrl), 'Checking the option must restore the canonical article link.');
    await page.getByLabel('LinkedIn', { exact: true }).fill('Already linked\n\n' + post.articleUrl);
    assert((await page.locator('.blog-social-text').first().textContent()).split(post.articleUrl).length === 2, 'Previews must not append the URL twice.');
    await includeLink.uncheck();
    assert((await page.locator('.blog-social-text').first().textContent()).split(post.articleUrl).length === 2, 'Opting out must preserve an article link entered manually.');
    await includeLink.check();
    await page.getByLabel('X', { exact: true }).fill('x'.repeat(280));
    await page.getByText('Shorten social copy that exceeds its limit.', { exact: false }).waitFor();
    await page.getByLabel('X', { exact: true }).fill('Edited copy');
    await page.getByPlaceholder('auto-generated when empty').fill('new slug');
    assert(await page.getByRole('button', { name: 'Copy comment', exact: true }).isDisabled(), 'Changed slugs must disable copying a stale link.');
    await page.getByText('Save the draft to confirm its article link.', { exact: false }).waitFor();
    assert(await page.getByText('Save to preview the article link. It will be added when publishing.', { exact: true }).count() === 2, 'Changed slugs must explain the pending link in both previews.');
    assert(!(await page.locator('.blog-social-text').last().textContent()).includes(canonicalBase), 'Changed slugs must not preview the previous URL.');
    await page.getByRole('button', { name: 'Save draft', exact: true }).click();
    await page.getByText('Previews and counts include the article link.', { exact: false }).waitFor();
    assert(await page.getByPlaceholder('auto-generated when empty').inputValue() === 'new-slug', 'Saving must accept the server-resolved slug.');
    await page.getByRole('button', { name: 'Copy comment', exact: true }).click();
    assert(await page.evaluate(() => window.__copiedText) === 'Read more @ ' + canonicalBase + 'new-slug', 'Saving must refresh the comment URL.');
    await page.evaluate(() => { window.__clipboardFail = true; });
    await page.getByRole('button', { name: 'Copy comment', exact: true }).click();
    await page.getByText('Could not copy comment. Try again.', { exact: true }).waitFor();

    await page.goto(baseURL + '/blog/admin');
    await page.getByRole('heading', { name: 'New post', exact: true }).waitFor();
    await page.getByRole('button', { name: 'Load test post', exact: true }).click();
    assert(await page.getByText('Save to preview the article link. It will be added when publishing.', { exact: true }).count() === 2, 'Unsaved previews must explain that publishing adds the link.');
    assert(!(await page.locator('.blog-social-text').first().textContent()).includes(canonicalBase), 'Unsaved previews must not invent an article URL.');
    await includeLink.uncheck();
    assert(await page.getByText('Automatic article link off. Links in your text are kept.', { exact: true }).count() === 2, 'Unsaved previews must also reflect opting out.');
    assert(await page.getByRole('button', { name: 'Copy comment', exact: true }).isDisabled(), 'New drafts must not fabricate a canonical link.');
    await page.getByRole('button', { name: 'Preview', exact: true }).click();
    await page.locator('.blog-editor-preview h2').first().waitFor();
    return 'Passed: matching editor/article typography, GFM, code whitespace/copy/overflow, both themes and widths, final social text/counts, empty drafts, link opt-in/out labels, manual links, pending links for unsaved/changed slugs, duplicate links, slug saving, and clipboard failure.';
  } finally {
    await page.unroute('**/api/**', apiHandler);
    await page.unroute('https://images.unsplash.com/**', imageHandler);
  }
}
