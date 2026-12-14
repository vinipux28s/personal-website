// Run through browser_run_code_unsafe against the dev server.
async (page, {baseURL = 'http://127.0.0.1:5173'} = {}) => {
  const check = (value, message) => { if (!value) throw new Error(message); };
  const p = await page.context().newPage();
  const results = [];
  try {
    await p.route('**/api/**', route => new URL(route.request().url()).pathname.startsWith('/api/') ? route.fulfill({json: []}) : route.fallback());
    for (const width of [1440, 768, 390]) {
      await p.emulateMedia({reducedMotion: 'no-preference'});
      await p.setViewportSize({width, height: 1000});
      await p.goto(baseURL);
      await p.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
      await p.locator('#background-heading').scrollIntoViewIfNeeded();
      await p.waitForFunction(() => document.querySelector('[data-timeline-rail]')?.getAttribute('d')?.length > 10);
      await p.locator('.background-entry-node').first().evaluate(e => window.scrollTo({top: scrollY + e.getBoundingClientRect().top + 6 - 420, behavior: 'instant'}));
      await p.mouse.move(width / 2, 500);
      await p.mouse.wheel(0, 80);
      await p.waitForFunction(() => parseFloat(document.querySelector('.background-timeline-progress').getAttribute('stroke-dasharray')) > 0);
      const entered = await p.locator('.background-timeline-progress').evaluate(path => parseFloat(path.getAttribute('stroke-dasharray')));
      check(entered <= 0.00001, `${width}: entry scroll aligns without advancing first row`);
      const wheelStep = async delta => {
        const before = await p.locator('.background-timeline-progress').evaluate(path => parseFloat(path.getAttribute('stroke-dasharray')));
        await p.mouse.wheel(0, delta);
        await p.waitForFunction(before => parseFloat(document.querySelector('.background-timeline-progress').getAttribute('stroke-dasharray')) > before, before);
        return p.locator('.background-timeline').evaluate((t, before) => t.querySelector('[data-timeline-rail]').getTotalLength() * (parseFloat(t.querySelector('.background-timeline-progress').getAttribute('stroke-dasharray')) - before), before);
      };
      const firstStep = await wheelStep(800);
      check(Math.abs(firstStep - 80) < 1, `${width}: first-row momentum is capped: ${firstStep}`);
      let checkedLaterRow = false;
      if (width === 1440) {
        const touch = await p.evaluate(() => {
          const before = parseFloat(document.querySelector('.background-timeline-progress').getAttribute('stroke-dasharray'));
          const start = new Touch({identifier: 1, target: document.body, clientX: 400, clientY: 600});
          document.body.dispatchEvent(new TouchEvent('touchstart', {touches: [start], bubbles: true}));
          const moved = new Touch({identifier: 1, target: document.body, clientX: 400, clientY: 540});
          const event = new TouchEvent('touchmove', {touches: [moved], bubbles: true, cancelable: true});
          document.body.dispatchEvent(event);
          return {before, prevented: event.defaultPrevented};
        });
        check(touch.prevented, 'Touch movement is consumed during initial follow');
        await p.waitForFunction(before => parseFloat(document.querySelector('.background-timeline-progress').getAttribute('stroke-dasharray')) > before, touch.before);
        await p.keyboard.press('ArrowDown');
      }
      let previous = -1;
      for (let index = 0; index < 120; index++) {
        const sample = await p.locator('.background-timeline').evaluate(t => {
          const path = t.querySelector('[data-timeline-rail]');
          const ratio = parseFloat(t.querySelector('.background-timeline-progress').getAttribute('stroke-dasharray'));
          const point = path.getPointAtLength(path.getTotalLength() * ratio);
          return {ratio, tip: t.getBoundingClientRect().top + point.y, y: scrollY};
        });
        check(sample.ratio >= previous, `${width}: forward input advances monotonically`);
        check(Math.abs(sample.tip - 400) < 2, `${width}: viewport follows line at 40%: ${sample.tip}`);
        previous = sample.ratio;
        if (!checkedLaterRow && await p.locator('.background-entry-card[data-revealed=true]').count() >= 4 && sample.ratio < 0.8) {
          const laterStep = await wheelStep(800);
          check(Math.abs(laterStep - firstStep) < 1, `${width}: first and later rows advance equally`);
          checkedLaterRow = true;
          continue;
        }
        if (sample.ratio >= 1) break;
        await p.mouse.wheel(0, 80);
        await p.evaluate(() => new Promise(requestAnimationFrame));
      }
      check(previous === 1, `${width}: walkthrough completes`);
      check(await p.locator('.background-entry-card[data-revealed=true]').count() === 7, `${width}: all entries revealed`);
      const finishedY = await p.evaluate(() => scrollY);
      await p.mouse.wheel(0, 150);
      await p.evaluate(() => new Promise(requestAnimationFrame));
      check(Math.abs(await p.evaluate(() => scrollY) - finishedY) < 1, `${width}: final reveal briefly holds the viewport`);
      await p.waitForTimeout(700);
      await p.mouse.wheel(0, 150);
      await p.waitForFunction(y => scrollY > y + 100, finishedY);
      await p.locator('.background-entry-node').first().evaluate(e => window.scrollTo({top: scrollY + e.getBoundingClientRect().top + 6 - 400, behavior: 'instant'}));
      const revisitY = await p.evaluate(() => scrollY);
      await p.mouse.wheel(0, 150);
      await p.waitForFunction(y => scrollY > y + 100, revisitY);
      const openId = await p.locator('.background-entry[data-expanded=true]').getAttribute('data-entry-id');
      for (const fraction of [0.2, 0.7, 0.3]) {
        await p.locator('.background-timeline').evaluate((timeline, fraction) => {
          const nodes = timeline.querySelectorAll('.background-entry-node');
          const first = nodes[0].getBoundingClientRect();
          const last = nodes[nodes.length - 1].getBoundingClientRect();
          window.scrollTo({top: scrollY + first.top + first.height / 2 - innerHeight * 0.4 + (last.top - first.top) * fraction, behavior: 'instant'});
        }, fraction);
        await p.waitForFunction(fraction => Math.abs(parseFloat(document.querySelector('.background-timeline-progress').getAttribute('stroke-dasharray')) - fraction) < 0.003, fraction);
        check(await p.locator('.background-entry-card[data-revealed=true]').count() === 7, `${width}: reverse scrolling keeps cards visible`);
        check(await p.locator('.background-entry[data-expanded=true]').getAttribute('data-entry-id') === openId, `${width}: repeat scroll preserves details selection`);
      }
      results.push(`${width}: line stays at 40%, monotonic progress, completion releases scrolling, bold line draws and retracts on revisits`);
    }
    await p.goto(baseURL);
    await p.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
    await p.locator('.background-entry-node').first().waitFor();
    await p.keyboard.press('Escape');
    await p.waitForFunction(() => document.querySelectorAll('.background-entry-card[data-revealed=true]').length === 7);
    results.push('Escape bypass exposes all entries');
    await p.emulateMedia({reducedMotion: 'reduce'});
    await p.goto(baseURL);
    await p.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
    await p.locator('.background-entry-card').first().waitFor();
    check(await p.locator('.background-entry-card').last().evaluate(e => getComputedStyle(e).opacity === '1'), 'Reduced motion exposes all content');
    results.push('Reduced motion bypass');
    return results;
  } finally { await p.close(); }
}
