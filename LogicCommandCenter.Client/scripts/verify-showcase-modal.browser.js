async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const assert = (value, message) => { if (!value) throw new Error(message); };
  const results = [];
  for (const width of [390, 1440]) for (const theme of ['dark', 'light']) {
    const context = await page.context().browser().newContext({ viewport: { width, height: 900 }, colorScheme: theme });
    await context.addInitScript(theme => {
      localStorage.setItem('lcc-theme-mode', theme);
    }, theme);
    const target = await context.newPage();
    const errors = [];
    target.on('pageerror', error => errors.push(error.message));
    await target.route('**/api/**', route => route.fulfill({ json: [] }));
    await target.route('**/hubs/**', route => route.abort());
    try {
      await target.goto(`${baseURL}/en/`);
      await target.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
      for (const section of ['projects', 'achievements']) {
        if (await target.locator('.navigation-toggle').isVisible()) await target.locator('.navigation-toggle').click();
        await target.locator('#section-links a[href="#' + section + '"]').click();
        const trigger = section === 'projects' ? target.locator('button.project-preview').first() : target.locator('.award-highlights button').nth(1);
        const dialog = target.locator('dialog.showcase-detail-dialog');
        const panel = dialog.locator('.showcase-detail-panel');
        const previousOverflow = await target.evaluate(() => document.body.style.overflow);
        await trigger.click();
        await dialog.waitFor();
        assert(await dialog.getAttribute('aria-labelledby'), 'Dialog retains its accessible title');
        assert(await dialog.evaluate(el => el.contains(document.activeElement)), 'Focus enters the dialog');
        assert(await target.evaluate(() => document.body.style.overflow === 'hidden'), 'Background scrolling is locked');
        const motion = await panel.evaluate(el => {
          const style = getComputedStyle(el);
          const rule = [...document.styleSheets].flatMap(sheet => { try { return [...sheet.cssRules]; } catch { return []; } })
            .find(rule => rule.type === CSSRule.KEYFRAMES_RULE && rule.name === 'showcase-detail-enter');
          return { duration: style.animationDuration, name: style.animationName,
            properties: rule ? [...rule.cssRules].flatMap(frame => [...frame.style]) : [],
            blur: getComputedStyle(el.parentElement).backdropFilter };
        });
        assert(motion.name === 'showcase-detail-enter' && motion.duration === '0.16s', 'Panel uses the short CSS entrance');
        assert(motion.properties.length > 0 && motion.properties.every(name => ['opacity', 'transform'].includes(name)), 'Entrance only animates composite properties');
        assert(motion.blur === 'none', 'The viewport scrim has no backdrop blur');
        assert(await dialog.locator('img').first().getAttribute('decoding') === 'async', 'Evidence images decode asynchronously');
        assert(await panel.evaluate(el => el.scrollWidth <= el.clientWidth), 'Panel fits narrow viewports');
        if (section === 'achievements') {
          const image = dialog.locator('img').first();
          const original = await image.getAttribute('src');
          await dialog.locator('button:has(.lucide-chevron-right)').click();
          assert(await image.getAttribute('src') !== original, 'Multi-image evidence still advances');
          await dialog.locator('button:has(.lucide-chevron-left)').click();
          assert(await image.getAttribute('src') === original, 'Previous evidence restores the first image');
        }
        for (let i = 0; i < 5; i++) {
          await target.keyboard.press('Tab');
          assert(await dialog.evaluate(el => el.contains(document.activeElement)), 'Native dialog contains keyboard focus');
        }
        await dialog.getByRole('button', { name: 'Click to zoom', exact: true }).click();
        await dialog.getByRole('button', { name: 'Close image preview', exact: true }).waitFor();
        await target.keyboard.press('Escape');
        await dialog.getByRole('button', { name: 'Close image preview', exact: true }).waitFor({ state: 'hidden' });
        assert(await dialog.isVisible(), 'Escape closes image zoom before details');
        await target.keyboard.press('Escape');
        await dialog.waitFor({ state: 'hidden' });
        assert(await trigger.evaluate(el => el === document.activeElement), 'Closing restores trigger focus');
        assert(await target.evaluate(() => document.body.style.overflow) === previousOverflow, 'Closing restores document scrolling');
        await target.emulateMedia({ reducedMotion: 'reduce' });
        await trigger.click();
        await dialog.waitFor();
        assert(await panel.evaluate(el => getComputedStyle(el).animationName) === 'none', 'Reduced motion opens immediately');
        await dialog.getByRole('button', { name: 'Close', exact: true }).click();
        await dialog.waitFor({ state: 'hidden' });
        await target.emulateMedia({ reducedMotion: 'no-preference' });
        await trigger.click();
        await dialog.waitFor();
        await dialog.click({ position: { x: 8, y: 8 } });
        await dialog.waitFor({ state: 'hidden' });
        assert(await trigger.evaluate(el => el === document.activeElement), 'Backdrop dismissal restores focus');
      }
      assert(errors.length === 0, errors.join('; '));
      results.push({ width, theme, projects: true, achievements: true, zoom: true, reducedMotion: true, focusRestoration: true });
    } finally { await context.close(); }
  }
  return results;
}
