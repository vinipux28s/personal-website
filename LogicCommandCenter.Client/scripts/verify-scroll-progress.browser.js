// Shared document-scrolling contract for Vite development and production preview.
async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const assert = (value, message) => { if (!value) throw new Error(message); };
  const post = { id: 'scroll-check', slug: 'scroll-check', title: 'Scroll progress verification',
    contentMarkdown: ('## A section\n\n' + 'Document progress follows the page. '.repeat(120) + '\n\n').repeat(8),
    status: 'Published', imageUrls: [], tags: [], readingTimeMinutes: 4,
    author: { id: 'owner', name: 'Oleksandr Vinichenko' }, publishedAt: '2026-10-18T09:00:00Z',
    reactions: [], comments: [], socialMetrics: [], reactionCount: 0, commentCount: 0 };
  await page.route('**/api/**', route => {
    if (!new URL(route.request().url()).pathname.startsWith('/api/')) return route.fallback();
    assert(['GET', 'OPTIONS'].includes(route.request().method()), 'Never write to APIs.');
    return route.fulfill({ json: route.request().url().includes('/by-slug/') ? post : [] });
  });
  await page.route('**/hubs/**', route => route.abort());
  await page.addInitScript(() => { localStorage.setItem('lcc-theme-mode', 'dark'); localStorage.setItem('lcc-locale', 'en'); });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const fill = '.site-scroll-progress-fill';
  const scale = () => page.locator(fill).evaluate(e => new DOMMatrixReadOnly(getComputedStyle(e).transform).a);
  const settled = () => page.waitForFunction(fill => {
    const root = document.documentElement;
    return Math.abs(new DOMMatrixReadOnly(getComputedStyle(document.querySelector(fill)).transform).a - root.scrollTop / (root.scrollHeight - root.clientHeight)) < .001;
  }, fill);
  const scroll = async top => { await page.evaluate(top => window.scrollTo({ top, behavior: 'instant' }), top); await settled(); };
  const navigate = async id => {
    await page.locator(`#section-toc-${id}`).click();
    await page.waitForFunction(id => id === 'about' ? scrollY < 2 : (() => { const h = document.querySelector('[data-section-id="' + id + '"] [data-section-heading]'); return h && Math.abs(h.getBoundingClientRect().top - parseFloat(getComputedStyle(h).scrollMarginTop)) < 6; })(), id, { timeout: 10000 }).catch(async () => {
      throw new Error(JSON.stringify(await page.evaluate(id => ({ destination: id, width: innerWidth, y: scrollY, top: document.getElementById(id).getBoundingClientRect().top, hash: location.hash, active: document.querySelector('.portfolio-page').dataset.activeSection, height: document.documentElement.scrollHeight }), id)));
    });
    await settled();
  };
  const results = [];
  for (const width of [1440, 768, 600, 390, 320]) {
    await page.setViewportSize({ width, height: 850 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(`${baseURL}/en/?verify-width=${width}`);
    await page.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
    assert(await page.locator('[data-section-id]').count() === 5, 'All five sections remain connected.');
    assert(await page.locator('template[data-portfolio-pane]').count() === 0, 'No detached section templates.');
    assert(await page.locator('[data-section-id]').evaluateAll(nodes => nodes.every(e => getComputedStyle(e).overflowY === 'visible')), 'Sections use document scrolling.');
    await scroll(0);
    assert(await scale() < .001, 'Start at zero.');
    await page.evaluate(() => { window.__heroNode = document.querySelector('#about h1'); });
    const boundary = await page.locator('#background').evaluate(e => scrollY + e.getBoundingClientRect().top);
    const samples = [];
    for (const top of [boundary - 160, boundary, boundary + 160]) { await scroll(top); samples.push(await scale()); }
    assert(samples[0] < samples[1] && samples[1] < samples[2], 'Progress advances across section boundaries.');
    await scroll(boundary - 160);
    assert(await scale() < samples[2], 'Reverse scrolling reverses progress.');
    await navigate('background');
    await page.locator('[data-section-toc]').hover();
    assert(await page.evaluate(() => document.activeElement.id === 'background-heading'), 'Hovering navigation preserves the destination heading focus.');
    await page.waitForFunction(() => document.querySelector('.portfolio-page').dataset.activeSection === 'background').catch(async () => {
      throw new Error(JSON.stringify(await page.evaluate(() => ({ width: innerWidth, y: scrollY,
        active: document.querySelector('.portfolio-page').dataset.activeSection, focus: document.activeElement.id,
        sections: [...document.querySelectorAll('[data-section-id]')].map(section => ({ id: section.dataset.sectionId, top: section.closest('.portfolio-section').getBoundingClientRect().top })) }))));
    });
    const beforeExpansion = await scale();
    await page.locator('#background').evaluate(e => { e.style.paddingBottom = '600px'; });
    await settled();
    assert(await scale() < beforeExpansion, 'Content expansion updates the document range.');
    await page.locator('#background').evaluate(e => { e.style.paddingBottom = ''; });
    await settled();
    await navigate('projects');
    assert(new URL(page.url()).hash === '#projects', 'Navigation retains anchors.');
    await page.goBack();
    await page.waitForFunction(() => location.hash === '#background' && document.querySelector('.portfolio-page').dataset.activeSection === 'background');
    await page.goForward();
    await page.waitForFunction(() => location.hash === '#projects' && document.querySelector('.portfolio-page').dataset.activeSection === 'projects');
    await page.evaluate(() => { document.querySelector('#section-toc-contact').click(); document.querySelector('#section-toc-about').click(); });
    await page.waitForFunction(() => scrollY < 2);
    assert(await page.evaluate(() => window.__heroNode === document.querySelector('#about h1')), 'Navigation preserves nodes.');
    const motion = await page.evaluate(async () => {
      document.querySelector('#section-toc-background').click();
      const frames = [];
      const start = performance.now();
      await new Promise(resolve => {
        const frame = () => {
          frames.push([scrollY, new DOMMatrixReadOnly(getComputedStyle(document.querySelector('.site-scroll-progress-fill')).transform).a]);
          if (performance.now() - start < 400) requestAnimationFrame(frame); else resolve();
        };
        requestAnimationFrame(frame);
      });
      return frames;
    });
    assert(new Set(motion.map(frame => Math.round(frame[0]))).size > 2 && new Set(motion.map(frame => frame[1].toFixed(4))).size > 2, `Native section movement and the line advance through intermediate positions: ${JSON.stringify({ width, motion })}`);
    await page.waitForFunction(() => document.querySelector('.portfolio-page').dataset.activeSection === 'background').catch(async () => {
      throw new Error(JSON.stringify(await page.evaluate(() => ({ stage: 'return-motion', width: innerWidth, y: scrollY,
        active: document.querySelector('.portfolio-page').dataset.activeSection, focus: document.activeElement.id,
        sections: [...document.querySelectorAll('[data-section-id]')].map(section => ({ id: section.dataset.sectionId, top: section.closest('.portfolio-section').getBoundingClientRect().top })) }))));
    });
    await page.screenshot({ path: `../artifacts/continuous-scroll-${width}.png` });
    const toolbar = page.locator('[data-section-toc]');
    await toolbar.focus(); await page.keyboard.press('Home'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelector('.portfolio-page').dataset.activeSection === 'background');
    await page.keyboard.press('Escape');
    await page.evaluate(() => window.dispatchEvent(new CustomEvent('lcc:assistant-action', { detail: { type: 'scroll_to_section', target: 'achievements' } })));
    await page.waitForFunction(() => document.querySelector('.portfolio-page').dataset.activeSection === 'achievements');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await navigate('contact');
    await scroll(await page.evaluate(() => document.documentElement.scrollHeight));
    assert(Math.abs(await scale() - 1) < .001, 'Finish at 100%.');
    await page.waitForFunction(() => document.querySelector('#section-toc-contact').getAttribute('aria-current') === 'location');
    await page.evaluate(() => document.documentElement.dataset.theme = 'light');
    assert(await page.locator(fill).evaluate(e => getComputedStyle(e).transitionDuration === '0s'), 'Reduced motion tracks immediately.');
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'No horizontal overflow.');
    results.push({ width, boundaryProgress: samples, history: true, reducedMotion: true });
  }
  await page.goto(`${baseURL}/en/?verify-anchor=true#contact`);
  await page.waitForFunction(() => document.querySelector('.portfolio-page')?.dataset.activeSection === 'contact');
  await page.goto(`${baseURL}/blog/scroll-check`);
  await page.locator('.blog-article').waitFor();
  for (const fraction of [0, .5, 1, 0]) {
    await scroll(await page.evaluate(fraction => fraction * (document.documentElement.scrollHeight - innerHeight), fraction));
    assert(Math.abs(await scale() - fraction) < .001, 'Article progress follows the document.');
  }
  assert(await page.locator('img[src="/oleksandr-vinichenko-portrait.jpg"]').count() === 2, 'Keep the supplied portrait.');
  assert(errors.length === 0, errors.join('\n'));
  return { results, article: true, runtimeErrors: errors };
}
