import assert from 'node:assert/strict';

// Use an installed Playwright, or point PLAYWRIGHT_MODULE_PATH at an existing package. No API writes.
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const base = process.env.ASSISTANT_BROWSER_BASE || 'http://127.0.0.1:4173';
const translations = {
  en: ['Browse blog', 'Read Verification article'],
  bg: ['Разгледай блога', 'Прочети Verification article'],
  de: ['Blog ansehen', 'Verification article lesen'],
  uk: ['Переглянути блог', 'Прочитати Verification article'],
  ru: ['Открыть блог', 'Прочитать Verification article'],
};
try {
  for (const [locale, labels] of Object.entries(translations)) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    const errors = [];
    const requests = [];
    page.on('pageerror', error => errors.push(error.message));
    await context.addInitScript(language => localStorage.setItem('lcc-locale', language), locale);
    await page.route('**/api/**', async route => {
      const request = route.request();
      const path = new URL(request.url()).pathname;
      if (path === '/api/assistant/chat/stream') {
        assert.equal(request.method(), 'POST');
        requests.push(request.postDataJSON());
        const tokens = ['This article explains the verification engine.\n[UI_',
          'ACTION: open_blog, label="Browse blog"]\n',
          '[UI_ACTION: open_blog_post, target="verification-article", label="Verification article"]\n',
          '[UI_ACTION: open_blog_post, target="verification-article", label="Duplicate"]\n',
          '[UI_ACTION: open_blog_post, target="https://evil.example/", label="Bad destination"]\n',
          '[UI_ACTION: scroll_to_section, target="background", label="View career timeline"]'];
        return route.fulfill({ contentType: 'text/event-stream',
          headers: { 'access-control-allow-origin': '*' },
          body: tokens.map(text => 'event: token\ndata: ' + JSON.stringify({ text }) + '\n\n').join('')
            + 'event: done\ndata: {"conversationId":"verification"}\n\n' });
      }
      assert.ok(request.method() === 'GET' || request.method() === 'OPTIONS', 'All other API calls must be read-only.');
      if (path === '/api/auth/me') return route.fulfill({ status: 401, json: {} });
      if (path === '/api/blog/posts/by-slug/verification-article') return route.fulfill({ json: {
        id: 'article', slug: 'verification-article', title: 'Verification article', excerpt: 'Verification engine notes.',
        contentMarkdown: '## Verification engine\n\nThis article explains the verification engine.',
        status: 'Published', imageUrls: [], tags: [], readingTimeMinutes: 1,
        createdAt: '2026-10-13T00:00:00Z', updatedAt: '2026-10-13T00:00:00Z', publishedAt: '2026-10-13T00:00:00Z',
        author: { id: 'author', name: 'Verification author' }, comments: [], reactions: [], socialMetrics: [],
      } });
      return route.fulfill({ json: [] });
    });
    for (const [route, firstDestination] of [[`/${locale}/`, 'article'], [`/${locale}/`, 'blog'], ['/blog', 'article'], ['/blog', 'blog']]) {
      await page.goto(base + route);
      await page.evaluate(() => {
        sessionStorage.removeItem('lcc-assistant-navigation');
        sessionStorage.removeItem('lcc-site-controls');
      });
      await page.reload();
      await page.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
      await page.locator('[data-site-controls-trigger]').click();
      await page.locator('[data-assistant-toggle]').click();
      const panel = page.locator('section[aria-label="Vini jr. assistant chat"]');
      await panel.locator('textarea').fill('Show me your blog article about the verification engine');
      await panel.locator('form').evaluate(form => form.requestSubmit());
      const article = panel.getByRole('link', { name: labels[1], exact: true });
      await article.waitFor();
      assert.equal(await article.count(), 1, 'Duplicate article actions are suppressed.');
      assert.equal(await article.getAttribute('href'), '/blog/verification-article');
      assert.equal(await article.getAttribute('target'), null, 'Article navigation stays in the same tab.');
      assert.equal(await panel.getByRole('link', { name: labels[0], exact: true }).getAttribute('href'), '/blog');
      assert.equal(await panel.getByText('Bad destination', { exact: true }).count(), 0);
      assert.equal(await panel.getByRole('button', { name: 'View career timeline', exact: true }).count(), 1);
      assert.ok(!(await panel.innerText()).includes('UI_ACTION'), 'Raw protocol tokens remain hidden.');
      await article.focus();
      assert.ok(await article.evaluate(element => element === document.activeElement), 'Article links accept keyboard focus.');
      await page.setViewportSize({ width: 320, height: 740 });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'Chat links do not introduce mobile overflow.');
      await panel.locator('textarea').fill('Keep this follow-up draft');
      if (firstDestination === 'blog') {
        await panel.getByRole('link', { name: labels[0], exact: true }).click();
        await page.waitForURL('**/blog');
        await panel.waitFor({ state: 'visible' });
        assert.equal(await panel.locator('textarea').inputValue(), 'Keep this follow-up draft', 'Direct blog navigation preserves the chat and draft.');
      }
      await article.press('Enter');
      await page.waitForURL('**/blog/verification-article');
      await panel.waitFor({ state: 'visible' });
      assert.ok((await panel.innerText()).includes('This article explains the verification engine.'), 'The conversation remains visible after opening an article.');
      assert.equal(await panel.locator('textarea').inputValue(), 'Keep this follow-up draft', 'Article navigation preserves the draft.');
      await panel.getByRole('link', { name: labels[0], exact: true }).click();
      await page.waitForURL('**/blog');
      await panel.waitFor({ state: 'visible' });
      assert.equal(await panel.locator('textarea').inputValue(), 'Keep this follow-up draft', 'Blog navigation preserves the open chat and draft.');
      assert.equal(await page.evaluate(() => JSON.parse(sessionStorage.getItem('lcc-assistant-navigation')).inputValue), 'Keep this follow-up draft', 'The tab retains the current draft for any navigation.');
      await panel.locator('form').evaluate(form => form.requestSubmit());
      await page.waitForFunction(() => {
        const input = document.querySelector('section[aria-label="Vini jr. assistant chat"] textarea');
        return input && !input.disabled && input.value === '';
      });
      assert.equal(requests.at(-1).conversationId, 'verification', 'Follow-up messages keep the same conversation ID.');
      await page.goto(base + `/${locale}/`);
      await panel.waitFor({ state: 'visible' });
      assert.ok((await panel.innerText()).includes('This article explains the verification engine.'), 'Returning to the main page restores the conversation.');
      assert.equal(await page.locator('[data-site-controls-trigger]').getAttribute('aria-expanded'), 'true', 'Returning to the main page keeps the toolbar expanded.');
      await page.goBack();
      await panel.waitFor({ state: 'visible' });
      assert.equal(await page.locator('[data-site-controls-trigger]').getAttribute('aria-expanded'), 'true', 'Browser back preserves the expanded toolbar.');
      await panel.locator('header button').click();
      await panel.waitFor({ state: 'hidden' });
      await page.reload();
      await page.locator('[data-site-controls-trigger]').waitFor();
      assert.equal(await panel.count(), 0, 'The persisted closed state must not reopen a deliberately closed chat.');
    }
    assert.deepEqual(errors, [], 'No browser runtime errors.');
    await context.close();
  }
  console.log('Assistant blog browser verification passed: five locales, both shells and reading actions, persisted toolbar/chat/draft/conversation state, return to portfolio, browser back, canonical links, keyboard navigation, and mobile layout.');
} finally {
  await browser.close();
}
