// The first arrow must survive a slow gallery download without moving focus.
async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  let release;
  const downloaded = new Promise(resolve => { release = resolve; });
  await page.route('**/assets/ProjectSlider-*.js', async route => { await downloaded; await route.continue(); });
  await page.route('**/api/**', route => route.fulfill({ json: [] }));
  await page.route('**/hubs/**', route => route.abort());
  try {
    await page.goto(`${baseURL}/en/`);
    await page.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
    await page.locator('#section-toc-projects').click();
    const host = page.locator('[data-portfolio-island=projects]');
    const card = host.locator('.embla__slide[tabindex="0"]');
    await card.focus();
    if (await host.getAttribute('data-island-ready') === 'true') throw new Error('Fixture must delay hydration.');
    await page.keyboard.press('ArrowRight');
    release();
    await page.waitForFunction(() => document.querySelector('[data-portfolio-island=projects]')?.dataset.islandReady === 'true');
    await page.waitForFunction(() => document.querySelectorAll('.project-gallery-dot')[1]?.hasAttribute('aria-current')).catch(async () => {
      throw new Error(JSON.stringify(await page.evaluate(() => ({ focus: document.activeElement.outerHTML.slice(0, 300), selected: [...document.querySelectorAll('.project-gallery-dot')].findIndex(dot => dot.hasAttribute('aria-current')) }))));
    });
    await page.waitForFunction(() => document.activeElement.matches('.embla__slide[aria-hidden="false"][tabindex="0"]'));
    return { delayedHydration: true, firstArrowReplayed: true, accessibleCardFocus: true };
  } finally { release(); }
}
