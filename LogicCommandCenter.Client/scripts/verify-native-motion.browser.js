// Production-build checks; public API fixtures never write to the backend.
async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const assert = (value, message) => { if (!value) throw new Error(message); };
  const browser = page.context().browser();
  const results = [];
  for (const width of [1440, 390]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'no-preference' });
    const target = await context.newPage();
    const hydrationErrors = [];
    target.on('pageerror', error => hydrationErrors.push(error.message));
    target.on('console', msg => { if (msg.type() === 'error' && /hydrat|Cannot activate/.test(msg.text())) hydrationErrors.push(msg.text()); });
    await target.addInitScript(() => {
      window.__portfolioEntrances = [];
      document.addEventListener('animationstart', event => {
        if (event.target.hasAttribute('data-portfolio-enter')) window.__portfolioEntrances.push(event.animationName);
      });
    });
    await target.route('**/api/**', route => {
      assert(['GET', 'OPTIONS'].includes(route.request().method()), 'Do not write to APIs.');
      return route.fulfill({ json: [] });
    });
    await target.route('**/hubs/**', route => route.fulfill({ status: 503, body: '' }));
    const entry = '**/assets/index-*.js';
    await target.route(entry, route => route.abort());
    try {
      await target.goto(`${baseURL}/en/`);
      await target.evaluate(() => document.fonts.ready);
      assert(await target.locator('#about h1').isVisible(), 'Hero must remain visible without the app entry.');
      assert(await target.locator('[data-portfolio-enter]').evaluateAll(cards => cards.every(card => getComputedStyle(card).opacity === '1')), 'Static cards remain readable.');
      assert(await target.locator('[data-portfolio-enter]').evaluateAll(cards => cards.every(card => getComputedStyle(card).opacity === '1')), 'Entrances must keep all prerendered cards visible.');
      assert(await target.locator('.hero-wave').evaluate(e => getComputedStyle(e).animationName) === 'portfolio-wave', 'Wave must not need React.');
      if (width === 1440) {
        const social = target.locator('#about [data-portfolio-hover=social]').first();
        await social.hover();
        await target.waitForTimeout(220);
        assert(await social.evaluate(e => getComputedStyle(e).transform) !== 'none', 'Social hover must work without hydration.');
        const tech = target.locator('#about [data-portfolio-hover=tech]').first();
        await tech.hover();
        await target.waitForTimeout(220);
        assert(await tech.evaluate(e => getComputedStyle(e).transform) !== 'none', 'Tech hover must not be masked by an inline Motion transform.');
        const action = target.locator('#about [data-portfolio-hover=action]').first();
        await action.hover();
        await target.mouse.down();
        await target.waitForTimeout(220);
        assert(await action.evaluate(e => Number(getComputedStyle(e).transform.match(/matrix\(([^,]+)/)?.[1]) < 1), 'Pressed action must acknowledge input.');
        await target.mouse.move(0, 0);
        await target.mouse.up();
      }
      await target.emulateMedia({ reducedMotion: 'reduce' });
      assert(await target.locator('.hero-wave').evaluate(e => getComputedStyle(e).animationName) === 'none', 'Reduced motion must stop the wave.');
      await target.unroute(entry);
      await target.emulateMedia({ reducedMotion: 'no-preference' });
      await target.reload();
      await target.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
      await target.waitForFunction(() => document.querySelector('[data-section-toc]').dataset.highlightReady === 'true');
      const highlight = target.locator('.portfolio-native-highlight');
      const toolbar = target.locator('[data-section-toc]');
      await toolbar.focus();
      await target.keyboard.press('ArrowRight');
      await target.waitForFunction(() => document.querySelector('.portfolio-native-highlight').getAnimations().some(a => a.playState === 'running'));
      await target.waitForTimeout(300);
      assert(Math.abs((await highlight.boundingBox()).x - (await target.locator('#section-toc-background').boundingBox()).x) < 1, 'Shared highlight must move to the chosen item.');
      assert(await target.locator('.portfolio-native-description').isVisible(), 'Navigation descriptions must open.');
      await target.keyboard.press('Escape');
      await target.waitForTimeout(300);
      assert(!await target.locator('.portfolio-native-description').isVisible(), 'Descriptions must close after their exit transition.');
      assert(Math.abs((await highlight.boundingBox()).x - (await target.locator('#section-toc-about').boundingBox()).x) < 1, 'Highlight must return to the active section.');
      await target.locator('[data-site-controls-trigger]').click();
      await target.waitForFunction(() => {
        const angle = parseFloat(getComputedStyle(document.querySelector('[data-site-controls-trigger]')).rotate);
        return angle > 0 && angle < 360;
      });
      await target.waitForTimeout(300);
      await target.locator('[data-site-controls-trigger]').click();
      await target.locator('#section-toc-contact').click();
      await target.waitForFunction(() => (() => { const h = document.querySelector('[data-section-id="' + 'contact' + '"] [data-section-heading]'); return h && Math.abs(h.getBoundingClientRect().top - parseFloat(getComputedStyle(h).scrollMarginTop)) < 6; })());
      await target.locator('[data-portfolio-island=precision] > span').evaluate(e => e.scrollIntoView({ behavior: 'instant', block: 'center' }));
      assert(await target.locator('.portfolio-sections-content').evaluate(e => getComputedStyle(e).transform) === 'none', 'Section navigation uses document scrolling.');
      assert(await target.locator('.portfolio-contact-dot').evaluate(e => getComputedStyle(e).animationName) === 'portfolio-availability', 'Footer availability must pulse in the native shell.');
      await target.locator('[data-portfolio-island=precision][data-island-ready=true]').waitFor();
      const firstWord = await target.locator('[data-portfolio-island=precision] span.absolute').textContent();
      await target.waitForFunction(first => {
        const word = document.querySelector('[data-portfolio-island=precision] span.absolute');
        const opacity = Number(getComputedStyle(word).opacity);
        return word.textContent !== first && opacity > 0 && opacity < 1;
      }, firstWord);
      // Leaving mid-animation must not mount Motion into a windowless template.
      await target.locator('#section-toc-about').click();
      await target.waitForTimeout(300);
      assert(await target.locator('#about h1').isVisible(), 'Returning to About must retain readable content.');
      await target.locator('#section-toc-achievements').click();
      await target.locator('[data-portfolio-island=achievements][data-island-ready=true]').waitFor();
      assert(await target.locator('#achievements tbody tr').evaluateAll(rows => rows.every(row => getComputedStyle(row).opacity === '1')), 'SSR achievement rows must be fully visible after hydration.');
      const rowCount = await target.locator('#achievements tbody tr').count();
      await target.locator('#achievements button').first().click();
      await target.waitForFunction(count => {
        const rows = [...document.querySelectorAll('#achievements tbody tr')];
        return rows.length > count && rows.some(row => {
          const opacity = Number(getComputedStyle(row).opacity);
          return opacity > 0 && opacity < 1;
        });
      }, rowCount);
      await target.waitForTimeout(450);
      await target.emulateMedia({ reducedMotion: 'reduce' });
      await toolbar.focus(); await target.keyboard.press('ArrowRight');
      await target.waitForTimeout(80);
      assert(await highlight.evaluate(e => e.getAnimations().every(a => a.playState !== 'running')), 'Reduced motion must stop shared highlight movement.');
      await target.keyboard.press('Escape');
      await target.locator('#section-toc-contact').click();
      await target.waitForFunction(() => (() => { const h = document.querySelector('[data-section-id="' + 'contact' + '"] [data-section-heading]'); return h && Math.abs(h.getBoundingClientRect().top - parseFloat(getComputedStyle(h).scrollMarginTop)) < 6; })());
      await target.locator('[data-portfolio-island=precision] > span').evaluate(e => e.scrollIntoView({ behavior: 'instant', block: 'center' }));
      await target.waitForTimeout(500);
      const stillWord = await target.locator('[data-portfolio-island=precision] span.absolute').textContent();
      await target.waitForTimeout(2800);
      assert(await target.locator('[data-portfolio-island=precision] span.absolute').textContent() === stillWord, 'Reduced motion must stop automatic word transitions.');
      await target.emulateMedia({ reducedMotion: 'no-preference' });
      await target.waitForFunction(first => document.querySelector('[data-portfolio-island=precision] span.absolute').textContent !== first, stillWord);
      await target.locator('#section-toc-about').click();
      await target.waitForTimeout(500);
      assert(hydrationErrors.length === 0, hydrationErrors.join('\n'));
      results.push({ width, cssBeforeHydration: true, visibleEntrances: true, movingHighlight: true, controlRotation: true, sectionTransition: 'document-scroll', footerPulse: true, wordTransition: true, filteredRowsEnter: true, reducedMotion: true });
    } finally { await context.close(); }
  }
  // Deterministic resize regression: positions must scale with the canvas,
  // including after a zero-size notification from a hidden pane.
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const target = await context.newPage();
  try {
    await target.goto(`${baseURL}/en/`);
    await target.waitForFunction(() => performance.getEntriesByType('resource').some(r => r.name.includes('/particle-mesh-engine-')));
    const position = await target.evaluate(async () => {
      const resource = performance.getEntriesByType('resource').find(r => r.name.includes('/particle-mesh-engine-'));
      const { startParticleMesh } = await import(resource.name);
      const canvas = document.createElement('canvas');
      canvas.style.cssText = 'position:fixed;width:400px;height:200px;left:0;top:0';
      document.body.append(canvas);
      const random = Math.random;
      Math.random = () => .75;
      let stop;
      try { stop = startParticleMesh(canvas, true); } finally { Math.random = random; }
      const frame = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      try {
        await frame();
        canvas.style.width = '100px'; await frame();
        canvas.style.display = 'none'; await frame();
        canvas.style.display = ''; canvas.style.width = '400px'; await frame();
        const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
        const xs = [];
        for (let i = 3; i < pixels.length; i += 4) if (pixels[i]) xs.push(((i - 3) / 4) % canvas.width);
        return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length / canvas.width : 0;
      } finally { stop(); canvas.remove(); }
    });
    assert(position > .65 && position < .85, `Particle positions collapsed on resize: ${position}`);
    results.push({ particleResizePosition: position });
    const playback = await target.evaluate(async () => {
      const resource = performance.getEntriesByType('resource').find(r => r.name.includes('/particle-mesh-engine-'));
      const { startParticleMesh } = await import(resource.name);
      const canvas = document.createElement('canvas');
      canvas.style.cssText = 'position:fixed;width:400px;height:200px;left:0;top:0';
      document.body.append(canvas);
      const ctx = canvas.getContext('2d');
      const clear = ctx.clearRect.bind(ctx);
      let draws = 0;
      ctx.clearRect = (...args) => { draws++; clear(...args); };
      const stop = startParticleMesh(canvas, false);
      const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
      try {
        await wait(150); const first = draws;
        await wait(150); const startupStatic = first > 0 && draws === first;
        window.dispatchEvent(new PointerEvent('pointermove', { clientX: 200, clientY: 100 }));
        await wait(150); const pointerMotion = draws > first;
        window.dispatchEvent(new WheelEvent('wheel')); const paused = draws;
        await wait(200); const scrollingStatic = draws === paused;
        await wait(950); const resumed = draws > paused;
        stop(); const stopped = draws;
        window.dispatchEvent(new PointerEvent('pointermove')); await wait(100);
        return { startupStatic, pointerMotion, scrollingStatic, resumed, cleaned: draws === stopped };
      } finally { stop(); canvas.remove(); }
    });
    assert(Object.values(playback).every(Boolean), `Particle playback failed: ${JSON.stringify(playback)}`);
    results.push({ particlePlayback: playback });
  } finally { await context.close(); }
  const reducedContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const reducedPage = await reducedContext.newPage();
  const reducedErrors = [];
  reducedPage.on('pageerror', error => reducedErrors.push(error.message));
  reducedPage.on('console', msg => { if (msg.type() === 'error' && /hydrat|Cannot activate/.test(msg.text())) reducedErrors.push(msg.text()); });
  await reducedPage.route('**/api/**', route => {
    assert(['GET', 'OPTIONS'].includes(route.request().method()), 'Do not write to APIs.');
    return route.fulfill({ json: [] });
  });
  try {
    for (const locale of ['en', 'bg', 'de', 'uk', 'ru']) {
      await reducedPage.goto(`${baseURL}/${locale}/#achievements`);
      await reducedPage.locator('[data-portfolio-island=achievements][data-island-ready=true]').waitFor();
      assert(await reducedPage.locator('#achievements tbody tr').evaluateAll(rows => rows.length > 0 && rows.every(row => getComputedStyle(row).opacity === '1')), `${locale}: reduced-motion hydration must keep rows visible.`);
    }
    assert(reducedErrors.length === 0, reducedErrors.join('\n'));
    results.push({ initialReducedMotionLocales: 5 });
  } finally { await reducedContext.close(); }
  return results;
}
