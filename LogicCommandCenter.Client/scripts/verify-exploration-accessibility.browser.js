async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const assert = (value, message) => { if (!value) throw new Error(message); };
  const results = [];
  for (const width of [390, 1440]) for (const theme of ['dark', 'light']) {
    const context = await page.context().browser().newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    await context.addInitScript(theme => localStorage.setItem('lcc-theme-mode', theme), theme);
    await context.route('**/api/**', route => route.fulfill({ json: [] }));
    const target = await context.newPage();
    try {
      for (const locale of ['en', 'bg', 'de', 'uk', 'ru']) {
        await target.goto(`${baseURL}/${locale}/`);
        await target.locator('[data-explore-trigger]').click();
        await target.locator('#website-exploration').waitFor();
        await target.addScriptTag({ path: process.env.AXE_CORE_PATH });
        const violations = await target.evaluate(async () => (await axe.run({ include: [['#website-exploration'], ['[data-explore-trigger]']] }, {
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
        })).violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => ({ target: n.target, summary: n.failureSummary })) })));
        assert(violations.length === 0, JSON.stringify({ width, theme, locale, violations }));
        for (let index = 0; index < 10; index++) {
          await target.keyboard.press('Tab');
          assert(await target.locator('#website-exploration').evaluate(el => el.contains(document.activeElement)), 'Focus cannot leave the dialog');
        }
        if (locale === 'en') await target.screenshot({ path: `../artifacts/exploration/${width}-${theme}.png` });
        await target.keyboard.press('Escape');
        assert(await target.locator('[data-explore-trigger]').evaluate(el => document.activeElement === el), 'Escape restores focus');
        results.push(`${width}px ${theme} ${locale}`);
      }
    } finally { await context.close(); }
  }
  return { states: results, wcagViolations: 0 };
}
