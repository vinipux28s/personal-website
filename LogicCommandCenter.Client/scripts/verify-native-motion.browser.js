// Production-build checks; public API fixtures never write to the backend.
async page => {
  const assert = (value, message) => { if (!value) throw new Error(message); };
  const browser = page.context().browser();
  const results = [];
  for (const width of [1440, 390]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'no-preference' });
    const target = await context.newPage();
    await target.route('**/api/**', route => {
      assert(['GET', 'OPTIONS'].includes(route.request().method()), 'Do not write to APIs.');
      return route.fulfill({ json: [] });
    });
    await target.route('**/hubs/**', route => route.fulfill({ status: 503, body: '' }));
    const entry = '**/assets/index-*.js';
    await target.route(entry, route => route.abort());
    try {
      await target.goto('http://127.0.0.1:4173/en/');
      await target.evaluate(() => document.fonts.ready);
      assert(await target.locator('#about h1').isVisible(), 'Hero must remain visible without the app entry.');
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
      const hydrationErrors = [];
      target.on('console', msg => { if (msg.type() === 'error' && /hydrat|Cannot activate/.test(msg.text())) hydrationErrors.push(msg.text()); });
      // Observe during the click, rather than after Playwright's stability wait.
      await target.evaluate(() => {
        window.__sectionTransition = Promise.race([
          new Promise(resolve => {
            const container = document.querySelector('.section-embla__container');
            const onTransition = event => {
              if (event.target !== container || event.propertyName !== 'transform') return;
              container.removeEventListener('transitionrun', onTransition);
              resolve(event.propertyName);
            };
            container.addEventListener('transitionrun', onTransition);
          }),
          new Promise(resolve => setTimeout(() => resolve('missing'), 4000)),
        ]);
      });
      await target.locator('#section-toc-contact').click();
      assert(await target.evaluate(() => window.__sectionTransition) === 'transform', 'Section movement must remain compositor based.');
      assert(await target.locator('.portfolio-contact-dot').evaluate(e => getComputedStyle(e).animationName) === 'portfolio-availability', 'Footer availability must pulse in the native shell.');
      await target.locator('#section-toc-about').click();
      await target.waitForTimeout(300);
      assert(await target.locator('#about h1').isVisible(), 'Returning to About must retain readable content.');
      assert(hydrationErrors.length === 0, hydrationErrors.join('\n'));
      results.push({ width, cssBeforeHydration: true, sectionTransition: 'transform', footerPulse: true, reducedMotion: true });
    } finally { await context.close(); }
  }
  // Deterministic resize regression: positions must scale with the canvas,
  // including after a zero-size notification from a hidden pane.
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const target = await context.newPage();
  try {
    await target.goto('http://127.0.0.1:4173/en/');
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
  } finally { await context.close(); }
  return results;
}
