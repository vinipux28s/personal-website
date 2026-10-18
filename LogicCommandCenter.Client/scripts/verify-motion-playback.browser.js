// Check painted geometry throughout navigation, not just animation registration.
async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const assert = (value, message) => { if (!value) throw new Error(message); };
  const results = [];
  for (const width of [1440, 390]) {
    const context = await page.context().browser().newContext({
      viewport: { width, height: 900 }, reducedMotion: 'no-preference', colorScheme: 'dark',
      recordVideo: { dir: '../artifacts/performance/docker-motion-playback', size: { width, height: 900 } },
    });
    const target = await context.newPage();
    const errors = [];
    target.on('pageerror', error => errors.push(error.message));
    target.on('console', message => { if (message.type() === 'error' && /hydrat|Cannot activate/.test(message.text())) errors.push(message.text()); });
    await target.route('**/api/**', route => route.fulfill({ json: [] }));
    await target.route('**/hubs/**', route => route.fulfill({ status: 503, body: '' }));
    // A delayed widget must never replace ready slide content with a skeleton.
    await target.route('**/assets/FeedbackSection-*.js', async route => {
      await new Promise(resolve => setTimeout(resolve, 700));
      await route.continue();
    });
    try {
      await target.goto(`${baseURL}/en/`);
      await target.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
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
        assert(samples.some(frame => frame.ready && Math.abs(frame.top) > 30 && Math.abs(frame.top) < 850), `${width}: ${id} never visibly moved through an intermediate position.`);
        await target.waitForFunction(id => Math.abs(document.querySelector(`[data-section-id="${id}"]`).getBoundingClientRect().top) < 1, id);
        transitions.push({ id, paintedFrames: samples.length, movingFrames: samples.filter(f => Math.abs(f.top) > 1 && Math.abs(f.top) < 899).length });
      }
      // Multiple wheel packets from one gesture cannot skip three sections.
      await target.waitForFunction(() => [...document.querySelectorAll('.section-embla__slide')].every(slide => !slide.getAnimations().some(a => a.playState === 'running')));
      await target.locator('[data-section-id=about]').evaluate(pane => { pane.scrollTop = pane.scrollHeight; });
      await target.evaluate(() => {
        const send = () => document.querySelector('.portfolio-page [data-section-id="' + document.querySelector('.portfolio-page').dataset.activeSection + '"]')
          .dispatchEvent(new WheelEvent('wheel', { deltaY: 120, bubbles: true, cancelable: true }));
        send(); setTimeout(send, 50); setTimeout(send, 100);
      });
      await target.waitForTimeout(550);
      assert(await target.locator('.portfolio-page').getAttribute('data-active-section') === 'background', `${width}: Wheel momentum skipped a section.`);
      // Last click wins without tearing down panes during the first movement.
      await target.evaluate(() => {
        document.querySelector('#section-toc-contact').click();
        setTimeout(() => document.querySelector('#section-toc-about').click(), 50);
      });
      await target.waitForTimeout(1000);
      assert(await target.locator('.portfolio-page').getAttribute('data-active-section') === 'about', 'Rapid reverse navigation lost the latest destination.');
      assert(await target.locator('#about h1').isVisible(), 'Reversed navigation lost retained content.');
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
      await target.evaluate(() => document.querySelector('#section-toc-contact').click());
      await target.waitForFunction(() => [...document.querySelectorAll('.section-embla__slide')].some(slide => slide.getAnimations().length));
      const midpoint = await target.evaluate(async () => {
        window.__pausedSlides = [...document.querySelectorAll('.section-embla__slide')].flatMap(slide => slide.getAnimations());
        window.__pausedSlides.forEach(animation => { animation.pause(); animation.currentTime = 210; });
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        return document.querySelector('[data-section-id=contact]').getBoundingClientRect().top;
      });
      assert(midpoint > 30 && midpoint < 850, `${width}: midpoint capture did not show the incoming slide: ${midpoint}`);
      await target.screenshot({ path: `../artifacts/performance/docker-motion-playback/mid-slide-${width}.png` });
      // Changing the OS preference during motion must finish, not strand, panes.
      await target.emulateMedia({ reducedMotion: 'reduce' });
      await target.waitForTimeout(100);
      assert(await target.locator('.portfolio-page').getAttribute('data-active-section') === 'contact', 'Reduced-motion navigation did not reach its target.');
      assert(await target.locator('.section-embla__slide').evaluateAll(slides => slides.every(slide => !slide.getAnimations().some(a => a.playState === 'running'))), 'Reduced motion retained a section animation.');
      assert(errors.length === 0, JSON.stringify(errors));
      results.push({ width, transitions, errors });
    } finally {
      await context.close();
      await target.video().saveAs(`../artifacts/performance/docker-motion-playback/playback-${width}.webm`);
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
    await target.locator('[data-section-id=about]').evaluate(pane => { pane.scrollTop = pane.scrollHeight; });
    await requested;
    await target.evaluate(() => document.querySelector('#section-toc-contact').click());
    await target.waitForFunction(() => document.querySelector('.portfolio-page').dataset.activeSection === 'contact' && !document.querySelector('.portfolio-page').dataset.previousSection);
    releaseMap();
    await target.waitForTimeout(300);
    await target.evaluate(() => document.querySelector('#section-toc-about').click());
    await target.waitForFunction(() => document.querySelector('.portfolio-page').dataset.activeSection === 'about' && !document.querySelector('.portfolio-page').dataset.previousSection);
    await target.locator('[data-section-id=about]').evaluate(pane => { pane.scrollTop = pane.scrollHeight; });
    await target.locator('[data-portfolio-island=map][data-island-ready=true] .leaflet-container').waitFor();
    assert(errors.length === 0, JSON.stringify(errors));
    results.push({ delayedMapReturn: true });
  } finally { releaseMap(); await context.close(); }
  return results;
}
