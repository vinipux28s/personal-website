async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  await page.route('**/api/**', route => route.fulfill({ json: [] }));
  await page.route('**/hubs/**', route => route.abort());
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`${baseURL}/en/`);
  await page.locator('#section-toc-achievements').click();
  const ledger = page.locator('.achievement-ledger');
  const rows = ledger.locator('tbody tr');
  const expand = ledger.locator('.achievement-archive-toggle');
  const search = ledger.getByRole('textbox');
  const waitRows = count => page.waitForFunction(count => document.querySelectorAll('.achievement-table tbody tr').length === count, count);
  await waitRows(8);
  assert(await ledger.locator('.achievement-spotlight').count() === 3, 'Three flagship highlights');
  assert(await rows.first().getAttribute('data-achievement-id') === 'proggy-buggy-amateurs-second-2026', 'International podium result leads the table');
  assert(await ledger.getByRole('button', { name: 'All (24)', exact: true }).count() === 1, 'Full archive count');
  assert(await ledger.getByRole('button', { name: 'Certifications (11)', exact: true }).count() === 1, 'Vendor credentials have their own count');
  assert(await ledger.locator('.achievement-scope--international svg').count() > 0, 'International scope has an icon');
  await expand.focus();
  await page.keyboard.press('Enter');
  await waitRows(24);
  assert(await expand.getAttribute('aria-expanded') === 'true', 'Keyboard expands the archive');
  await expand.click();
  await waitRows(8);
  const featured = ledger.getByRole('button', { name: 'Featured (11)', exact: true });
  await featured.click();
  await expand.click();
  await waitRows(11);
  assert(await featured.getAttribute('aria-pressed') === 'true', 'Featured filter exposes its state');
  await featured.click();
  await waitRows(24);
  await ledger.getByRole('button', { name: 'Certifications (11)', exact: true }).click();
  await waitRows(11);
  await search.fill('Excel');
  await waitRows(2);
  assert(await rows.locator('td:nth-child(2)').evaluateAll(cells => cells.every(cell => cell.textContent.includes('Certifications'))), 'Both Excel records are credentials');
  await ledger.getByRole('button', { name: 'All (24)', exact: true }).click();
  await search.fill('no-such-achievement-12345');
  await waitRows(0);
  assert(await ledger.getByText('No achievements found for the current filters.').isVisible(), 'Empty search explains the result');
  await ledger.getByRole('button', { name: 'Clear search', exact: true }).click();
  await waitRows(24);
  assert(await search.evaluate(el => el === document.activeElement), 'Clearing search returns focus');
  await expand.click();
  await waitRows(8);
  const spotlight = ledger.locator('.achievement-spotlight').first();
  await spotlight.focus();
  await page.keyboard.press('Enter');
  await page.getByRole('dialog').waitFor();
  await page.keyboard.press('Escape');
  await page.getByRole('dialog').waitFor({ state: 'hidden' });
  assert(await spotlight.evaluate(el => el === document.activeElement), 'Detail modal restores spotlight focus');
  await rows.first().getByRole('button').click();
  await page.getByRole('dialog').waitFor();
  await page.keyboard.press('Escape');
  await page.getByRole('dialog').waitFor({ state: 'hidden' });

  const screenshots = process.env.ACHIEVEMENT_SCREENSHOTS;
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const theme of ['dark', 'light']) {
      await page.evaluate(theme => document.documentElement.dataset.theme = theme, theme);
      await ledger.scrollIntoViewIfNeeded();
      await page.waitForTimeout(250);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width}/${theme}: document fits`);
      assert(await ledger.evaluate(el => [...el.querySelectorAll('*')].every(node => {
        const style = getComputedStyle(node);
        return !['auto', 'scroll'].includes(style.overflowY) || node.scrollHeight <= node.clientHeight;
      })), `${width}/${theme}: no inner vertical scrollbox`);
      assert(await ledger.locator('table').evaluate(el => el.scrollWidth <= el.clientWidth), `${width}/${theme}: table fits`);
      assert(await spotlight.evaluate(el => getComputedStyle(el).backgroundColor !== 'rgba(0, 0, 0, 0)'), `${width}/${theme}: spotlight surface exists`);
      if (screenshots && width !== 320) await ledger.screenshot({ path: `${screenshots}/achievements-${width}-${theme}.png` });
    }
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  assert(await spotlight.evaluate(el => getComputedStyle(el).transitionDuration === '0s'), 'Reduced motion disables spotlight transitions');
  const locales = [];
  for (const locale of ['bg', 'de', 'uk', 'ru']) {
    await page.goto(`${baseURL}/${locale}/`);
    await page.locator('#section-toc-achievements').click();
    await waitRows(8);
    assert(await ledger.locator('.achievement-spotlight').count() === 3, `${locale}: highlights present`);
    assert(!(await expand.innerText()).includes('Expand full archive'), `${locale}: archive action translated`);
    assert(!(await ledger.locator('.achievement-spotlight-action').first().innerText()).includes('View details'), `${locale}: details translated`);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${locale}: long translations fit at 320px`);
    await expand.click();
    await waitRows(24);
    locales.push(locale);
  }
  assert(errors.length === 0, `No runtime errors: ${errors.join('; ')}`);
  return { rows: '8 collapsed / 24 expanded / 11 featured', widths: [1440, 390, 320], themes: ['dark', 'light'], locales: ['en', ...locales], keyboard: 'expand, spotlight, details, Escape, focus restoration', errors };
}
