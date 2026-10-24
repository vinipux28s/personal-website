async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const assert = (value, message) => { if (!value) throw new Error(message); };
  const browser = page.context().browser();
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
  await context.route('**/api/**', route => route.fulfill({ status: 503, json: { message: 'Unavailable fixture' } }));
  await context.route('**/hubs/**', route => route.fulfill({ status: 503, body: '' }));
  const target = await context.newPage();
  const read = () => target.evaluate(() => JSON.parse(localStorage.getItem('lcc-exploration-v1') ?? '{"completed":[]}'));
  const go = async () => { await target.goto(`${baseURL}/en/`); await target.waitForFunction(() => document.documentElement.dataset.hydrated === 'true'); };
  const openChat = async () => {
    const controls = target.locator('[data-site-controls-trigger]');
    if (await controls.getAttribute('aria-expanded') !== 'true') await controls.click();
    const toggle = target.locator('[data-assistant-toggle]');
    if (await toggle.getAttribute('aria-pressed') !== 'true') await toggle.click();
    await target.locator('form textarea').waitFor();
  };
  try {
    await go();
    await target.route('**/bg/', route => route.fulfill({ status: 503, body: 'Unavailable language' }));
    await target.locator('[data-site-controls-trigger]').click();
    await target.locator('[data-locale-toggle]').click();
    await target.locator('[data-locale-error]').waitFor();
    assert(!(await read()).completed.includes('controls.language'), 'Failed language request earns no check');
    await target.unroute('**/bg/');
    const other = await context.newPage();
    await other.goto(`${baseURL}/en/`);
    await other.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
    await target.locator('[data-theme-toggle]').click();
    await other.waitForFunction(() => JSON.parse(localStorage.getItem('lcc-exploration-v1')).completed.includes('controls.theme'));
    await other.locator('[data-explore-trigger]').click();
    assert(await other.locator('.explore-status').innerText().then(text => !text.startsWith('0/')), 'Cross-tab changes repaint progress');
    assert(await other.locator('.exploration-notice').count() === 0, 'Another tab never replays rewards');
    await other.close();
    await openChat();
    const submit = async () => {
      await target.locator('form textarea').fill('Tell me about projects');
      await target.locator('form textarea').press('Enter');
      await target.waitForFunction(() => document.querySelector('form textarea')?.disabled === false);
    };
    await target.route('**/api/assistant/chat/stream', route => route.fulfill({ contentType: 'text/event-stream', body: 'event: done\ndata: {"conversationId":"empty"}\n\n' }));
    await submit();
    assert(!(await read()).completed.includes('assistant.reply'), 'Empty successful streams earn no reply check');
    await target.unroute('**/api/assistant/chat/stream');
    await submit();
    assert(!(await read()).completed.includes('assistant.reply'), 'Failed streams earn no reply check');
    await target.evaluate(() => {
      window.__originalExplorationFetch = window.fetch;
      window.fetch = (...args) => String(args[0]).includes('/api/assistant/chat/stream')
        ? Promise.reject(new DOMException('Aborted fixture', 'AbortError'))
        : window.__originalExplorationFetch(...args);
    });
    await submit();
    assert(!(await read()).completed.includes('assistant.reply'), 'Aborted streams earn no reply check');
    await target.evaluate(() => { window.fetch = window.__originalExplorationFetch; });
    await target.route('**/api/assistant/chat/stream', route => route.fulfill({ contentType: 'text/event-stream', body: 'event: token\ndata: {"text":"Projects are available."}\n\nevent: done\ndata: {"conversationId":"success"}\n\n' }));
    await submit();
    assert((await read()).completed.includes('assistant.reply'), 'A nonempty completed stream earns the reply check');
    // All required steps are independent of the unavailable services above.
    const required = ['sections.about', 'sections.background', 'sections.projects', 'sections.achievements', 'sections.contact', 'background.filter', 'background.open', 'projects.navigate', 'projects.open', 'vault.search', 'vault.category', 'vault.featured', 'vault.open', 'status.open', 'controls.open', 'controls.theme', 'controls.language', 'assistant.open', 'contact.open', 'blog.visit', 'issues.visit'];
    await target.evaluate(ids => localStorage.setItem('lcc-exploration-v1', JSON.stringify({ version: 1, completed: ids.filter(id => id !== 'controls.theme'), muted: false, celebrated: false })), required);
    await go();
    await target.waitForTimeout(10100);
    await target.locator('[data-theme-toggle]').click();
    await target.locator('.exploration-notice').filter({ hasText: 'All required features explored' }).waitFor();
    assert((await read()).celebrated, 'Completion acknowledgement is persisted');
    assert(await target.locator('[data-explore-progress]').innerText() === '✓', 'Completed indicator is visible');
    await target.reload();
    await target.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
    await target.waitForTimeout(900);
    assert(await target.locator('.exploration-notice').count() === 0, 'Completion is not replayed on return');
  } finally { await context.close(); }

  const blocked = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  await blocked.addInitScript(() => {
    Object.defineProperty(Storage.prototype, 'getItem', { value() { throw new DOMException('Blocked', 'SecurityError'); } });
    Object.defineProperty(Storage.prototype, 'setItem', { value() { throw new DOMException('Blocked', 'SecurityError'); } });
  });
  await blocked.route('**/api/**', route => route.fulfill({ json: [] }));
  const mobile = await blocked.newPage();
  try {
    await mobile.goto(`${baseURL}/en/`);
    await mobile.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
    await mobile.locator('[data-site-controls-trigger]').click();
    await mobile.locator('[data-theme-toggle]').click();
    await mobile.locator('[data-explore-trigger]').click();
    assert(await mobile.locator('.explore-status').innerText().then(text => !text.startsWith('0/')), 'Blocked storage retains in-memory progress');
    await mobile.keyboard.press('Escape');
    await mobile.goto(`${baseURL}/blog`);
    await mobile.locator('[data-explore-trigger]').click();
    await mobile.locator('[data-group="contact"] summary').click();
    await mobile.locator('[data-step="contact.open"] button').click();
    await mobile.locator('form input[type="email"]').waitFor();
    assert(!mobile.url().includes('explore='), 'UI intent works without storage and is removed from the URL');
  } finally { await blocked.close(); }
  return 'Resilience passed: failed locale, cross-tab progress without replay, empty/failed/aborted/successful assistant streams, unavailable services, one-time completion, blocked storage and cross-route destinations.';
}
