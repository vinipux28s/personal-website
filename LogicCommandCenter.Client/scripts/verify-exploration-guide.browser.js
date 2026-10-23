async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const assert = (value, message) => { if (!value) throw new Error(message); };
  const context = await page.context().browser().newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
  await context.addInitScript(() => localStorage.setItem('lcc-exploration-v1', JSON.stringify({ version: 1, completed: ['sections.about', 'sections.background', 'background.filter', 'projects.zoom'], muted: true, celebrated: false })));
  await context.route('**/api/**', route => route.fulfill({ json: [] }));
  const target = await context.newPage();
  const panel = target.locator('#website-exploration');
  const open = async () => { await target.locator('[data-explore-trigger]').click(); await panel.waitFor({ state: 'visible' }); };
  try {
    await target.goto(`${baseURL}/en/`);
    await open();
    assert((await panel.locator('[data-key="next"]').innerText()).includes('Visit Projects'), 'Resume chooses the first unfinished required step');
    await panel.locator('[data-key="unfinished"]').check();
    assert(!await panel.locator('[data-step="sections.about"]').isVisible(), 'Completed steps disappear from unfinished view');
    assert(await panel.locator('[data-step="sections.projects"]').isVisible(), 'Unfinished required steps remain reachable');
    await panel.locator('[data-group="projects"] summary').click();
    assert(!await panel.locator('[data-step="projects.zoom"]').isVisible(), 'The filter includes completed optional extras');
    assert(await panel.locator('[data-step="projects.media"]').isVisible(), 'Unfinished extras remain reachable');
    assert(await panel.locator('[data-group="projects"] .explore-extras-title').count() === 1, 'Extras have one shared heading');
    await panel.evaluate(el => { window.__liveRegion = el.querySelector('[role="status"]'); });
    await panel.locator('[data-key="mute"]').check();
    assert(await panel.evaluate(el => el.querySelector('[role="status"]') === window.__liveRegion), 'Updates retain the mounted live region');
    await target.evaluate(() => window.dispatchEvent(new CustomEvent('lcc:assistant-action', { detail: { type: 'switch_language', locale: 'bg' } })));
    await target.waitForFunction(() => document.documentElement.lang === 'bg');
    assert(await panel.locator('[data-key="unfinished"]').isChecked(), 'Locale changes retain the filter');
    assert((await panel.locator('[data-key="next"]').innerText()).includes('Разгледай проектите'), 'The next action is translated in place');
    await panel.locator('[data-key="reset-start"]').click();
    assert(await panel.locator('[data-key="cancel-reset"]').evaluate(el => el === document.activeElement), 'Reset starts on the least destructive action');
    await panel.locator('[data-key="cancel-reset"]').click();
    assert(await panel.locator('[data-key="reset-start"]').evaluate(el => el === document.activeElement), 'Cancelling restores the reset control');
    await target.keyboard.press('Escape');
    // Each document starts with the same known completed steps.
    for (const locale of ['en', 'bg', 'de', 'uk', 'ru']) {
      await target.goto(`${baseURL}/${locale}/`);
      await open();
      await panel.locator('[data-key="unfinished"]').uncheck();
      await panel.locator('[data-group="projects"] summary').click();
      for (const [width, height, textSize] of [[320, 640, '100%'], [390, 844, '100%'], [800, 360, '100%'], [640, 900, '200%']]) {
        await target.setViewportSize({ width, height });
        await target.evaluate(size => { document.documentElement.style.fontSize = size; }, textSize);
        assert(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1), `${locale}/${width}/${textSize}: no horizontal clipping`);
        await panel.locator('[data-key="reset-start"]').click();
        await panel.locator('[data-key="cancel-reset"]').click();
        await panel.locator('[data-group="community"] summary').click();
        await panel.locator('[data-step="community.manage"] button').scrollIntoViewIfNeeded();
        assert(await panel.locator('[data-step="community.manage"] button').isVisible(), 'The last optional activity remains reachable');
        await panel.locator('[data-group="community"] summary').click();
        assert(await panel.evaluate(el => el.contains(document.activeElement)), 'Focus stays inside at narrow widths and enlarged text');
      }
      await target.evaluate(() => { document.documentElement.style.fontSize = ''; });
      await target.keyboard.press('Escape');
    }
    await target.setViewportSize({ width: 1440, height: 1000 });
    await target.goto(`${baseURL}/en/`);
    await open();
    await panel.locator('[data-key="next"]').click();
    assert(!await panel.isVisible(), 'The next activity closes the guide');
    assert(!await target.evaluate(() => JSON.parse(localStorage.getItem('lcc-exploration-v1')).completed.includes('sections.projects')), 'Navigation alone does not award the next step');
    await target.waitForFunction(() => JSON.parse(localStorage.getItem('lcc-exploration-v1')).completed.includes('sections.projects'));
    await open();
    assert((await panel.locator('[data-key="next"]').innerText()).includes('Visit the Vault'), 'Resume advances only after the real activity completes');
    await panel.locator('[data-key="mute"]').check();
    await target.keyboard.press('Escape');
    await target.locator('[data-site-controls-trigger]').click();
    await target.locator('[data-theme-toggle]').click();
    const notice = target.locator('.exploration-notice');
    await notice.waitFor();
    await notice.hover();
    await target.waitForTimeout(6400);
    assert(await notice.isVisible(), 'Hover pauses the six-second notice timer');
    await notice.locator('button').last().click();
    assert(!await notice.isVisible(), 'Notice still dismisses explicitly');
    return 'Guide passed: next step, required/optional filter, retained locale/focus/live region, reset cancellation, five locales at 320px/landscape/200% text, and notice hover pause.';
  } finally { await context.close(); }
}
