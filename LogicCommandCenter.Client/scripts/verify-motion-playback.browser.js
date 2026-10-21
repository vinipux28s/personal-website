// Check painted geometry throughout navigation, not just animation registration.
async (page, { baseURL = 'http://127.0.0.1:4173', recordVideo = false } = {}) => {
  const assert = (value, message) => { if (!value) throw new Error(message); };
  const results = [];
  for (const width of [1440, 390]) {
    const context = await page.context().browser().newContext({
      viewport: { width, height: 900 }, reducedMotion: 'no-preference', colorScheme: 'dark',
      recordVideo: recordVideo ? { dir: '../artifacts/performance/docker-motion-playback', size: { width, height: 900 } } : undefined,
    });
    const target = await context.newPage();
    const errors = [];
    target.on('pageerror', error => errors.push(error.message));
    target.on('console', message => { if (message.type() === 'error' && /hydrat|Cannot activate/.test(message.text())) errors.push(message.text()); });
    await target.route('**/api/**', route => route.fulfill({ json: [] }));
    await target.route('**/hubs/**', route => route.fulfill({ status: 503, body: '' }));
    // A delayed widget must never replace readable section content with a skeleton.
    await target.route('**/assets/FeedbackSection-*.js', async route => {
      await new Promise(resolve => setTimeout(resolve, 700));
      await route.continue();
    });
    try {
      await target.goto(`${baseURL}/en/`);
      await target.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
      assert(await target.locator('.portfolio-sections-content').count() === 1 && await target.locator('template[data-portfolio-pane]').count() === 0, 'Preview must serve the current document-scrolling build.');
      const transitions = [];
      for (const id of ['contact', 'about', 'background', 'projects', 'achievements', 'about']) {
        const samples = await target.evaluate(async id => {
          const frames = [];
          document.querySelector(`#section-toc-${id}`).click();
          const start = performance.now();
          await new Promise(resolve => {
            const sample = () => {
              const hit = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
              const pane = document.querySelector(`[data-section-id="${id}"]`);
              frames.push({ ms: performance.now() - start,
                visible: hit?.closest('[data-section-id]')?.getAttribute('data-section-id'),
                top: pane.getBoundingClientRect().top,
                ready: Boolean(pane.querySelector('h1,h2,h3,footer')),
              });
              if (performance.now() - start < 550) requestAnimationFrame(sample);
              else resolve();
            };
            sample();
          });
          return frames;
        }, id);
        assert(samples.every(frame => frame.visible), `${width}: ${id} crossed an empty viewport: ${JSON.stringify(samples)}`);
        assert(samples.some(frame => frame.ready && Math.abs(frame.top) > 30), `${width}: ${id} never visibly moved through an intermediate position.`);
        await target.waitForFunction(id => id === 'about' ? scrollY < 2 : (() => { const h = document.querySelector('[data-section-id="' + id + '"] [data-section-heading]'); return h && Math.abs(h.getBoundingClientRect().top - parseFloat(getComputedStyle(h).scrollMarginTop)) < 6; })(), id, { timeout: 5000 }).catch(async () => { throw new Error(JSON.stringify(await target.evaluate(id => ({ id, width: innerWidth, y: scrollY, top: document.getElementById(id).getBoundingClientRect().top, active: document.querySelector('.portfolio-page').dataset.activeSection }), id))); });
        transitions.push({ id, paintedFrames: samples.length, movingFrames: samples.filter(f => Math.abs(f.top) > 1 && Math.abs(f.top) < 899).length });
      }
      // Wheel events are native and must never be cancelled by the shell.
      assert(await target.evaluate(() => {
        const event = new WheelEvent('wheel', { deltaY: 120, bubbles: true, cancelable: true });
        document.querySelector('#about').dispatchEvent(event);
        return !event.defaultPrevented;
      }), 'The document owns wheel scrolling.');
      // Last click wins without tearing down sections during the first movement.
      await target.evaluate(() => {
        document.querySelector('#section-toc-contact').click();
        setTimeout(() => document.querySelector('#section-toc-about').click(), 50);
      });
      await target.waitForTimeout(1000);
      assert(await target.locator('.portfolio-page').getAttribute('data-active-section') === 'about', 'Rapid reverse navigation lost the latest destination.');
      assert(await target.locator('#about h1').isVisible(), 'Reversed navigation lost retained content.');
      await target.evaluate(() => document.querySelector('#section-toc-contact').click());
      await target.waitForFunction(() => scrollY > 100);
      await target.mouse.move(width / 2, 400);
      await target.mouse.wheel(0, -400);
      await target.waitForTimeout(1000);
      const interrupted = await target.locator('#contact').evaluate(e => ({ top: e.getBoundingClientRect().top, y: scrollY }));
      assert(interrupted.top > 200, `Manual wheel input must interrupt navigation: ${JSON.stringify({ width, ...interrupted })}`);
      await target.locator('#section-toc-about').click();
      await target.waitForFunction(() => scrollY < 2, null, { timeout: 5000 }).catch(async () => { throw new Error(JSON.stringify(await target.evaluate(() => ({ width: innerWidth, y: scrollY, hash: location.hash, active: document.querySelector('.portfolio-page').dataset.activeSection })))); });
      const hoverFrames = await target.evaluate(async () => {
        const link = document.querySelector('#section-toc-projects');
        const h = document.querySelector('.portfolio-native-highlight');
        const startX = h.getBoundingClientRect().x;
        link.dispatchEvent(new PointerEvent('pointerenter'));
        const start = performance.now(), frames = [];
        await new Promise(resolve => {
          const sample = () => {
            frames.push(h.getBoundingClientRect().x);
            if (performance.now() - start < 380) requestAnimationFrame(sample); else resolve();
          }; sample();
        });
        return { startX, endX: link.getBoundingClientRect().x, frames,
          entryZ: getComputedStyle(link.parentElement).zIndex, highlightZ: getComputedStyle(h).zIndex };
      });
      assert(hoverFrames.frames.some(x => x > hoverFrames.startX + 1 && x < hoverFrames.endX - 1), 'TOC highlight snapped instead of travelling.');
      assert(Number(hoverFrames.entryZ) > Number(hoverFrames.highlightZ), 'Pressed labels can be covered by the moving highlight.');
      await target.locator('#section-toc-background').hover();
      const descriptionFrames = await target.evaluate(async () => {
        document.querySelector('#section-toc-projects').dispatchEvent(new PointerEvent('pointerenter'));
        const frames = [], start = performance.now();
        await new Promise(resolve => {
          const sample = () => {
            frames.push(Number(getComputedStyle(document.querySelector('.portfolio-native-description > span')).opacity));
            if (performance.now() - start < 200) requestAnimationFrame(sample); else resolve();
          }; sample();
        });
        return frames;
      });
      assert(descriptionFrames.some(opacity => opacity > 0 && opacity < 1), 'TOC description text snapped instead of transitioning.');
      assert(await target.locator('.portfolio-native-description > span').first().textContent() === 'Projects', 'TOC hover description is stale.');
      await target.screenshot({ path: `../artifacts/performance/docker-motion-playback/desktop-${width}.png` });
      await target.emulateMedia({ reducedMotion: 'reduce' });
      await target.locator('#section-toc-contact').click();
      await target.waitForFunction(() => document.querySelector('.portfolio-page').dataset.activeSection === 'contact');
      assert(await target.locator('.portfolio-sections-content').evaluate(e => getComputedStyle(e).transform) === 'none', 'Reduced motion keeps normal document flow.');
      assert(errors.length === 0, JSON.stringify(errors));
      results.push({ width, transitions, errors });
    } finally {
      await context.close();
      const video = target.video();
      if (video) await video.saveAs(`../artifacts/performance/docker-motion-playback/playback-${width}.webm`);
    }
  }
  const context = await page.context().browser().newContext({ viewport: { width: 390, height: 900 } });
  const target = await context.newPage();
  const errors = [];
  target.on('pageerror', error => errors.push(error.message));
  let releaseMap, requestedMap;
  const release = new Promise(resolve => { releaseMap = resolve; });
  const requested = new Promise(resolve => { requestedMap = resolve; });
  await target.route('**/api/**', route => route.fulfill({ json: [] }));
  await target.route('**/assets/MapCard-*.js', async route => {
    requestedMap(); await release; await route.continue();
  });
  try {
    await target.goto(`${baseURL}/en/`);
    await target.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
    await target.locator('[data-portfolio-island=map] > div').evaluate(e => e.scrollIntoView({ behavior: 'instant', block: 'center' }));
    await Promise.race([requested, new Promise((_, reject) => setTimeout(() => reject(new Error('Visible map did not request its deferred module.')), 10000))]);
    await target.evaluate(() => document.querySelector('#section-toc-contact').click());
    await target.waitForFunction(() => document.querySelector('.portfolio-page').dataset.activeSection === 'contact' && !document.querySelector('.portfolio-page').dataset.previousSection);
    releaseMap();
    await target.waitForTimeout(300);
    await target.evaluate(() => document.querySelector('#section-toc-about').click());
    await target.waitForFunction(() => document.querySelector('.portfolio-page').dataset.activeSection === 'about' && !document.querySelector('.portfolio-page').dataset.previousSection);
    await target.locator('[data-portfolio-island=map] > div').evaluate(e => e.scrollIntoView({ behavior: 'instant', block: 'center' }));
    await target.locator('[data-portfolio-island=map][data-island-ready=true] .leaflet-container').waitFor();
    assert(errors.length === 0, JSON.stringify(errors));
    results.push({ delayedMapReturn: true });
  } finally { releaseMap(); await context.close(); }
  return results;
}
