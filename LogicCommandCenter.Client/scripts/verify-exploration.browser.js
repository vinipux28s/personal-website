// Run against the isolated production preview. Every API call is mocked.
async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const assert = (value, message) => { if (!value) throw new Error(message); };
  const context = await page.context().browser().newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
  const target = await context.newPage();
  const errors = [];
  target.on('pageerror', error => errors.push(error.message));
  await context.route('**/api/**', route => route.fulfill({ json: [] }));
  await context.route('**/hubs/**', route => route.fulfill({ status: 503, body: '' }));
  await context.route('**/recaptcha/**', route => route.fulfill({ body: '', contentType: 'application/javascript' }));
  const progress = () => target.evaluate(() => JSON.parse(localStorage.getItem('lcc-exploration-v1') ?? '{"completed":[]}'));
  const has = async id => (await progress()).completed.includes(id);
  const waitHas = id => target.waitForFunction(value => JSON.parse(localStorage.getItem('lcc-exploration-v1') ?? '{"completed":[]}').completed.includes(value), id);
  const guide = target.locator('#website-exploration');
  const open = async group => {
    await target.locator('[data-explore-trigger]').click();
    await guide.waitFor();
    if (group) {
      const detail = guide.locator(`[data-group="${group}"]`);
      if (!await detail.getAttribute('open').then(value => value !== null)) await detail.locator('summary').click();
    }
  };
  const go = async (group, id) => {
    await open(group);
    await guide.locator(`[data-step="${id}"] button`).click();
  };
  let stage = 'boot';
  try {
    await target.goto(`${baseURL}/en/`);
    // Deliberately click before waiting for native readiness: early intent must survive boot.
    await open();
    assert(await guide.locator('details').count() === 13, 'All groups are present');
    assert(await guide.evaluate(el => getComputedStyle(el).position === 'fixed' && el.getBoundingClientRect().width <= 432), 'Native panel styles load independently of React');
    await target.keyboard.press('Escape');
    assert(await target.locator('[data-explore-trigger]').evaluate(el => document.activeElement === el), 'Escape restores trigger focus');
    await target.waitForTimeout(2200);
    assert(await has('sections.about'), 'Visible sections earn dwell credit');
    assert(await target.locator('.exploration-notice').count() === 0, 'Initial About visit stays quiet');
    assert(!await has('controls.theme') && !await has('controls.language'), 'Initial preferences do not earn interaction credit');
    stage = 'controls';
    await target.locator('[data-site-controls-trigger]').click();
    await target.locator('[data-theme-toggle]').click();
    await target.waitForFunction(() => JSON.parse(localStorage.getItem('lcc-exploration-v1')).completed.includes('controls.theme'));
    await target.locator('.exploration-notice').waitFor();
    assert(await target.locator('.exploration-notice').count() === 1, 'Rapid completions combine');
    await target.locator('.exploration-notice button').first().click();
    assert(await guide.locator('[data-group="controls"]').getAttribute('open') !== null, 'Notice opens the relevant group');
    await guide.locator('[data-key="mute"]').uncheck();
    assert((await progress()).muted, 'Mute persists');
    await target.keyboard.press('Escape');
    stage = 'language';
    await target.locator('[data-locale-toggle]').click();
    await target.waitForFunction(() => document.documentElement.lang === 'bg');
    assert(await has('controls.language'), 'Applied language change earns credit');
    const saved = await progress();
    stage = 'reload';
    await target.reload();
    await target.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
    assert((await progress()).completed.includes('controls.theme'), 'Reload retains progress');
    stage = 'blog';
    await target.goto(`${baseURL}/blog`);
    await target.locator('[data-explore-trigger]').waitFor();
    await target.waitForFunction(() => JSON.parse(localStorage.getItem('lcc-exploration-v1')).completed.includes('blog.visit'));
    await open();
    assert(await guide.locator('details').count() === 13, 'React routes share the guide');
    await target.keyboard.press('Escape');
    await target.goBack();
    await target.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
    assert(await has('blog.visit'), 'Back restores current progress into the cached portfolio');
    await target.goForward();
    await target.locator('[data-explore-trigger]').waitFor();
    stage = 'issues';
    await target.goto(`${baseURL}/issues`);
    await target.locator('[data-explore-trigger]').waitFor();
    await target.waitForFunction(() => JSON.parse(localStorage.getItem('lcc-exploration-v1')).completed.includes('issues.visit'));
    stage = 'cross-route contact';
    await go('contact', 'contact.open');
    await target.locator('form input[type="email"]').waitFor();
    await waitHas('contact.open');
    assert(await has('contact.open'), 'Cross-route destinations open the actual portfolio feature');
    assert(!await has('contact.message'), 'Opening the form never sends a message');
    await target.keyboard.press('Escape');
    // Navigate afresh to avoid dependence on existing contact-dialog Escape behavior.
    await target.goto(`${baseURL}/en/`);
    stage = 'background';
    await go('background', 'background.filter');
    await target.locator('.background-filters button').nth(1).click();
    await waitHas('background.filter');
    assert(await has('background.filter'), 'Real timeline filtering earns credit');
    await target.locator('.background-disclosure[aria-expanded="false"]').first().click();
    await waitHas('background.open');
    assert(await has('background.open'), 'Opening a timeline entry earns credit');
    stage = 'projects';
    await go('projects', 'projects.navigate');
    const gallery = target.locator('[data-portfolio-island="projects"]');
    await gallery.getByRole('button', { name: /Next project/i }).click();
    await waitHas('projects.navigate');
    assert(await has('projects.navigate'), 'Carousel controls earn credit');
    await gallery.locator('.embla__slide[aria-hidden="false"]').click();
    await waitHas('projects.open');
    await target.keyboard.press('Escape');
    stage = 'vault';
    await go('vault', 'vault.search');
    await target.locator('#achievements input').focus();
    await target.locator('#achievements [data-island-ready="true"]').waitFor();
    await target.locator('#achievements input').fill('physics');
    await waitHas('vault.search');
    await target.locator('#achievements input').fill('');
    await target.locator('#achievements').getByRole('button', { name: 'Featured', exact: true }).click();
    await waitHas('vault.featured');
    await target.locator('#achievements').getByRole('button', { name: 'Programming', exact: true }).click();
    await waitHas('vault.category');
    await target.locator('#achievements table button').first().click();
    await waitHas('vault.open');
    await target.keyboard.press('Escape');
    stage = 'status';
    await go('status', 'status.open');
    await waitHas('status.open');
    await target.goto(`${baseURL}/en/`);
    stage = 'section dwell';
    for (const id of ['background', 'projects', 'achievements', 'contact', 'about']) {
      await target.locator(`#section-toc-${id}`).click();
      await waitHas(`sections.${id}`);
    }
    stage = 'assistant';
    await go('assistant', 'assistant.open');
    await target.locator('form textarea').waitFor();
    await waitHas('assistant.open');
    assert(await has('assistant.open') && !await has('assistant.reply'), 'Opening the chatbot does not invent an answer');
    await target.locator('[data-explore-trigger]').click();
    await guide.waitFor({ state: 'visible' });
    assert(await guide.locator('progress').getAttribute('value') === '21', 'All required steps complete through real interactions without accounts, submissions, or services');
    await target.keyboard.press('Escape');
    await target.goto(`${baseURL}/en/`);
    await open('controls');
    await guide.evaluate(el => { window.__explorationPanel = el; });
    await target.evaluate(() => window.dispatchEvent(new CustomEvent('lcc:assistant-action', { detail: { type: 'switch_language', locale: 'bg' } })));
    await target.waitForFunction(() => document.documentElement.lang === 'bg');
    assert(await guide.evaluate(el => el === window.__explorationPanel && el.open && el.lang === 'bg'), 'Language changes retain and translate the open panel');
    await target.keyboard.press('Escape');
    stage = 'locales and widths';
    for (const locale of ['en', 'bg', 'de', 'uk', 'ru']) {
      await target.goto(`${baseURL}/${locale}/`);
      await open('controls');
      assert(await guide.getAttribute('lang') === locale, `${locale}: localized panel`);
      assert(!await guide.innerText().then(text => /controls\.theme|sections\.about/.test(text)), `${locale}: no raw translation keys`);
      for (const width of [320, 390, 1440]) {
        await target.setViewportSize({ width, height: 900 });
        const box = await guide.boundingBox();
        assert(box.x >= 0 && box.x + box.width <= width + 1, `${locale}/${width}: panel fits`);
        assert(await target.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${locale}/${width}: page fits`);
        await target.keyboard.press('Tab');
        assert(await guide.evaluate(el => el.contains(document.activeElement)), 'Modal focus remains contained');
      }
      await target.keyboard.press('Escape');
    }
    await open();
    await guide.locator('[data-key="reset-start"]').click();
    await guide.locator('[data-key="cancel-reset"]').click();
    assert((await progress()).completed.length >= saved.completed.length, 'Cancelling reset preserves progress');
    await guide.locator('[data-key="reset-start"]').click();
    await guide.locator('[data-key="reset"]').click();
    assert((await progress()).completed.length === 0 && (await progress()).muted, 'Reset clears checks while preserving mute');
    assert(await guide.evaluate(el => el.contains(document.activeElement)), 'Reset retains focus inside the dialog');
    assert(errors.length === 0, errors.join('\n'));
    return 'Exploration passed: early boot, native styles, 13 groups, dwell, honest controls, combined notices, focus, mute/reset, route persistence, cross-route actions, timeline/carousel/chatbot, five locales and three widths.';
  } catch (error) { throw new Error(stage + ': ' + error.stack + ' Progress: ' + JSON.stringify(await progress()) + ' URL: ' + target.url()); } finally { await context.close(); }
}
