async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  await page.route(/^https?:\/\/[^/]+\/api\//, route => route.fulfill({ json: [] }));
  await page.route('**/hubs/**', route => route.abort());
  const results = [];
  const begin = () => page.evaluate(() => {
    window.__mascotFrames = [];
    window.__mascotRecording = true;
    const sample = time => {
      const body = document.querySelector('[data-mascot-body]');
      const overlay = document.querySelector('[data-mascot-overlay]');
      if (body) {
        const matrix = new DOMMatrixReadOnly(getComputedStyle(body).transform);
        window.__mascotFrames.push({ time, x: matrix.m41, y: matrix.m42, mode: overlay.dataset.mode });
      }
      if (window.__mascotRecording) requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  const finish = async label => {
    const frames = await page.evaluate(() => { window.__mascotRecording = false; return window.__mascotFrames; });
    const landings = frames.flatMap((frame, i) => {
      const previous = frames[i - 1];
      if (!previous || previous.mode !== 'FLYING_TO_CHAT' || frame.mode !== 'PERCHED_ON_CHAT') return [];
      return [{ jump: Math.hypot(frame.x - previous.x, frame.y - previous.y), elapsed: frame.time - previous.time }];
    });
    assert(landings.length > 0, `${label}: recorded flight-to-perch handoff`);
    for (const { jump, elapsed } of landings) {
      assert(jump < 12 + elapsed * 0.1, `${label}: landing has no position correction (${jump.toFixed(2)}px in ${elapsed.toFixed(1)}ms)`);
    }
    const steps = frames.slice(1).flatMap((frame, i) => {
      const elapsed = frame.time - frames[i].time;
      return elapsed > 0 && elapsed < 80 ? [Math.hypot(frame.x - frames[i].x, frame.y - frames[i].y) / elapsed] : [];
    });
    assert(Math.max(...steps) < 8, `${label}: no instantaneous jump during flight/interruption/resize`);
    results.push({ label, landings, maxPixelsPerMs: Math.max(...steps) });
  };
  const mode = value => page.waitForFunction(value => document.querySelector('[data-mascot-overlay]')?.dataset.mode === value, value);
  const action = value => page.evaluate(value => window.dispatchEvent(new Event(`lcc:assistant-${value}`)), value);
  for (const [width, height] of [[1440, 1000], [390, 667]]) {
    await page.setViewportSize({ width, height });
    await page.goto(`${baseURL}/en/?mascotDebug=1`);
    await page.locator('[data-mascot-overlay]').waitFor();
    await begin(); await action('open'); await mode('PERCHED_ON_CHAT'); await page.waitForTimeout(350);
    await finish(`${width}px cold drawer entrance`);
    await begin(); await action('close'); await mode('FREE_FALLING'); await page.waitForTimeout(180);
    await action('open'); await mode('PERCHED_ON_CHAT'); await page.waitForTimeout(350);
    await finish(`${width}px reverse a falling mascot`);
    await action('close'); await mode('HIDDEN_COOLDOWN');
    await begin(); await action('open'); await mode('FLYING_TO_CHAT'); await page.waitForTimeout(180);
    await action('close'); await mode('FREE_FALLING'); await page.waitForTimeout(100);
    await action('open'); await mode('PERCHED_ON_CHAT'); await page.waitForTimeout(350);
    await finish(`${width}px rapid flight-close-open`);
    if (width === 1440) {
      await begin(); await action('close'); await mode('FREE_FALLING'); await action('open'); await mode('PERCHED_ON_CHAT');
      await page.setViewportSize({ width: 1100, height: 800 }); await page.waitForTimeout(850);
      await finish('Desktop viewport adjustment');
    }
  }
  return results;
}
