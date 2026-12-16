async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.setDefaultTimeout(7500);
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' });
  await page.goto(baseURL + '/en/');
  await page.waitForSelector('html[data-hydrated=true]');
  const layouts = [320, 375, 390, 600, 760, 820, 1024, 1100, 1150, 1280, 1440, 1920];
  const locales = ['de', 'bg', 'uk', 'ru', 'en'];
  const broken = [];
  for (const locale of locales) {
    await page.locator('[data-locale-toggle]').selectOption(locale);
    await page.waitForFunction(loc => document.documentElement.lang === loc && location.pathname === '/' + loc + '/' &&
      document.querySelector('link[rel=canonical]')?.href.endsWith('/' + loc + '/'), locale);
    const cv = '/cv' + (locale === 'en' ? '' : '-' + locale) + '.pdf';
    const links = await page.locator('a[href="' + cv + '"][target="_blank"]').count();
    assert(links === 2, 'PDF links for ' + locale);
    const blog = page.locator('.about-stack a[href="/blog"]');
    assert(await blog.isVisible() && await blog.textContent() === await page.locator('#section-links a[href="/blog"]').textContent(),
      'Bento and navigation agree on the blog label for ' + locale);
    assert(await page.locator('.background-list [data-entry]').count() === 5, locale + ' experiences');
    assert(await page.locator('a[hreflang]').count() === 0 && await page.locator('link[hreflang]').count() === 6, 'Alternate metadata');
    assert(await page.locator('meta[property="og:title"]').getAttribute('content') === await page.title(), 'Localized title');
    await page.evaluate(() => document.fonts.ready);
    for (const width of layouts) {
      await page.setViewportSize({ width, height: width <= 390 ? 844 : 900 });
      const issues = await page.evaluate(async () => {
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const problems = [];
        const rect = el => el.getBoundingClientRect();
        const all = selector => [...document.querySelectorAll(selector)].filter(el => el.offsetWidth);
        if (document.body.scrollWidth > innerWidth) problems.push('document width ' + document.body.scrollWidth);
        for (const el of all('.about-layout > div, .project-body, .project-card, .work-description, .background-list, .award-heading, .award-list li, .award-highlights li, .contact-content, .profile-links, .portfolio-button, .navigation-inner, .portfolio-navigation-pill, .stack-heading, .about-highlights a, .about-stack li, .about-name, .project-title')) {
          if (el.scrollWidth > el.clientWidth + 2 || rect(el).right > innerWidth + 1 || rect(el).left < -1)
            problems.push((el.className || el.outerHTML.slice(0, 42)) + ' overflow ' + (el.scrollWidth - el.clientWidth));
        }
        const wordmark = rect(document.querySelector('.portfolio-wordmark'));
        const pill = rect(document.querySelector('.portfolio-navigation-pill'));
        const gap = document.elementFromPoint((wordmark.right + pill.left) / 2, pill.top + 10);
        if (pill.top < 1 || pill.left <= wordmark.right || gap?.closest('.portfolio-navigation-dock')) {
          problems.push('Floating controls must leave the page clickable between them');
        }
        const controls = all('.navigation-inner a, .navigation-inner button, .navigation-inner label, .about-actions > *, .stack-heading a, .profile-links a, .profile-links button, .contact-actions > *, .background-filters button');
        for (let i = 0; i < controls.length; i++) {
          const a = rect(controls[i]);
          for (const other of controls.slice(i + 1)) {
            const b = rect(other);
            if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1)
              problems.push('overlap ' + controls[i].outerHTML.slice(0, 50) + ' and ' + other.outerHTML.slice(0, 50));
          }
        }
        return problems;
      });
      if (issues.length) broken.push({ locale, width, issues });
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  const menu = page.locator('.navigation-toggle');
  await menu.click();
  await page.keyboard.press('Escape');
  assert(await menu.evaluate(el => el === document.activeElement) && !await page.locator('#section-links').isVisible(), 'Escape restores menu focus');
  for (const id of ['background', 'projects', 'achievements', 'contact', 'about']) {
    await menu.click();
    await page.locator('#section-links a[href="#' + id + '"]').click();
    await page.waitForFunction(section => document.querySelector('.portfolio-page').dataset.activeSection === section, id);
    assert(!await page.locator('#section-links').isVisible(), 'Mobile menu dismissed');
    const heading = await page.locator('#' + id + '-heading').boundingBox();
    const header = await page.locator('.portfolio-navigation-dock').boundingBox();
    assert(heading.y >= header.height - 1 && heading.y < 844, 'Visible heading after jump to ' + id);
  }
  await page.locator('[data-theme-toggle]').click();
  await page.waitForSelector('html[data-theme=dark]');
  await page.reload();
  await page.waitForSelector('html[data-theme=dark][data-hydrated=true]');
  assert(!broken.length, JSON.stringify(broken, null, 2));
  assert(!errors.length, errors.join('\n'));
  return { locales, layouts, menu: true, hash: true, theme: true, pdf: true };
}
