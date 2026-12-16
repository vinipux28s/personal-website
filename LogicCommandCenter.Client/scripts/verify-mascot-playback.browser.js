async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route(/^https?:\/\/[^/]+\/api\//, route => route.fulfill({ json: [] }));
  await page.route('**/hubs/**', route => route.abort());
  await page.goto(`${baseURL}/en/?mascotDebug=1`);
  const panel = page.getByRole('complementary', { name: 'Mascot debug' });
  const button = name => panel.getByRole('button', { name, exact: true });
  const speed = panel.getByLabel('Playback speed');
  const mode = value => page.waitForFunction(value => document.querySelector('[data-mascot-overlay]')?.dataset.mode === value, value);
  const freeze = async () => {
    await button('Freeze animation').click();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  };
  const resume = () => button('Resume animation').click();
  const canvas = page.locator('[data-mascot-body] canvas');
  const snapshot = () => canvas.evaluate(node => ({
    body: getComputedStyle(node.closest('button')).transform,
    stage: getComputedStyle(node.parentElement).transform,
    frame: node.dataset.frame,
    pixels: node.toDataURL(),
  }));
  const waitForFrame = () => page.waitForSelector('[data-mascot-body] canvas[data-frame]');
  const unchanged = async (before, label) => {
    assert(JSON.stringify(await snapshot()) === JSON.stringify(before), `${label} preserves position, frame and painted effects`);
  };
  const horizontalPosition = () => canvas.evaluate(node => new DOMMatrixReadOnly(getComputedStyle(node.closest('button')).transform).m41);

  assert(await page.locator('.about-highlights .bear-portrait, [data-mascot-guide]').count() === 0, 'The work card has no mascot portrait');
  await button('Pause automatic roaming').click();
  const toolbar = panel.getByRole('group', { name: 'Animation playback' });
  const toolbarTop = (await toolbar.boundingBox()).y;
  await panel.locator('[data-mascot-director-scroll]').evaluate(node => { node.scrollTop = node.scrollHeight; });
  assert(await panel.locator('[data-mascot-director-scroll]').evaluate(node => node.scrollTop) > 0, 'Director scrolls to the scenarios');
  assert((await toolbar.boundingBox()).y === toolbarTop, 'Playback stays pinned while the director scrolls');
  assert(await speed.inputValue() === '1', 'Playback defaults to 1×');
  await speed.selectOption('0.25');
  await button('Chat open').click();
  await waitForFrame();
  await page.waitForTimeout(1200);
  await mode('FLYING_TO_CHAT');
  await freeze();
  const flight = await snapshot();
  await speed.selectOption('0.5');
  await page.waitForTimeout(1150);
  await unchanged(flight, 'Frozen flight after changing the resume speed');
  assert(await page.locator('[data-mascot-overlay]').getAttribute('data-mode') === 'FLYING_TO_CHAT', 'A frozen flight cannot land');
  const position = await horizontalPosition();
  await button('Step back one frame').click();
  await page.waitForFunction(x => {
    const body = document.querySelector('[data-mascot-body]');
    return new DOMMatrixReadOnly(getComputedStyle(body).transform).m41 > x;
  }, position);
  const steppedBack = await horizontalPosition();
  await button('Step forward one frame').click();
  await page.waitForFunction(x => {
    const body = document.querySelector('[data-mascot-body]');
    return new DOMMatrixReadOnly(getComputedStyle(body).transform).m41 < x;
  }, steppedBack);
  const restored = await horizontalPosition();
  assert(Math.abs(restored - position) < 0.1, `Stepping forward restores the trajectory position (${position}px → ${restored}px)`);
  await button('Reverse').click();
  await page.waitForFunction(x => {
    const body = document.querySelector('[data-mascot-body]');
    return new DOMMatrixReadOnly(getComputedStyle(body).transform).m41 > x + 5;
  }, position);
  await button('Resume animation').waitFor();
  const start = await horizontalPosition();
  assert(start > position, 'Reverse returns to the start of the active flight and freezes');
  await button('Play forward').click();
  await page.waitForFunction(x => {
    const body = document.querySelector('[data-mascot-body]');
    return new DOMMatrixReadOnly(getComputedStyle(body).transform).m41 < x - 5;
  }, start);
  await button('Restart phase').click();
  await page.waitForFunction(x => {
    const body = document.querySelector('[data-mascot-body]');
    return Math.abs(new DOMMatrixReadOnly(getComputedStyle(body).transform).m41 - x) < 0.1;
  }, start);
  await resume();
  await page.waitForFunction(previous => {
    const body = document.querySelector('[data-mascot-body]');
    return body && getComputedStyle(body).transform !== previous;
  }, flight.body);
  await speed.selectOption('1');
  await mode('PERCHED_ON_CHAT');

  await button('Chat ready').click();
  await page.locator('[data-mascot-body] canvas[data-ready]').waitFor();
  await freeze();
  const ready = await snapshot();
  await page.waitForTimeout(2900);
  await unchanged(ready, 'Frozen successful reply');
  assert(await canvas.getAttribute('data-ready') === 'true', 'The ready cue does not expire while frozen');
  await resume();
  await page.waitForFunction(() => document.querySelector('[data-mascot-overlay]').dataset.activity === 'chat_idle');

  await speed.selectOption('0.1');
  await button('Chat close').click();
  await mode('FREE_FALLING');
  await freeze();
  const fall = await snapshot();
  await page.waitForTimeout(800);
  await unchanged(fall, 'Frozen fall');
  await button('Chat open').click();
  await mode('FLYING_TO_CHAT');
  assert((await snapshot()).body === fall.body, 'Reopening a frozen fall starts the new flight at the same position');
  await speed.selectOption('1');
  await resume();
  await mode('PERCHED_ON_CHAT');
  await button('Chat close').click();
  await mode('ROAMING');

  await button('Peek top').click();
  await page.waitForFunction(() => Number(document.querySelector('[data-peek="top"]')?.dataset.frame) >= 103);
  await freeze();
  const peek = await snapshot();
  await page.waitForTimeout(3500);
  await unchanged(peek, 'Frozen peek');
  await button('Reverse').click();
  await page.waitForFunction(frame => Number(document.querySelector('[data-peek="top"]')?.dataset.frame) < Number(frame), peek.frame);
  await button('Play forward').click();
  await canvas.waitFor({ state: 'detached' });

  await panel.getByText('Canvas sample', { exact: true }).click();
  const mechanical = panel.locator('canvas[data-mascot-variant="mechanical"][data-frame]');
  await mechanical.waitFor();
  const idlePixels = await mechanical.evaluate(node => node.toDataURL());
  await panel.getByRole('button', { name: 'Flight (Left)', exact: true }).click();
  await page.waitForFunction(pixels => document.querySelector('[data-mascot-debug] canvas[data-mascot-variant="mechanical"]')?.toDataURL() !== pixels, idlePixels);
  await freeze();
  const robotFrame = await mechanical.evaluate(node => node.toDataURL());
  await page.waitForTimeout(1500);
  assert(await mechanical.evaluate(node => node.toDataURL()) === robotFrame, 'The mechanical sample freezes too');
  await resume();
  await page.waitForFunction(pixels => document.querySelector('[data-mascot-debug] canvas[data-mascot-variant="mechanical"]')?.toDataURL() !== pixels, robotFrame);

  await page.setViewportSize({ width: 390, height: 667 });
  const mobileToolbar = await toolbar.boundingBox();
  await panel.locator('[data-mascot-director-scroll]').evaluate(node => { node.scrollTop = node.scrollHeight; });
  assert((await toolbar.boundingBox()).y === mobileToolbar.y, 'Playback stays pinned on mobile');
  assert(mobileToolbar.x + mobileToolbar.width <= 390 && mobileToolbar.y + mobileToolbar.height <= 667, 'Mobile toolbar fits in the viewport');
  assert(!errors.length, `No playback errors: ${errors.join(', ')}`);
  return { removedWorkCardPortrait: true, flight: true, ready: true, fall: true, peek: true, samples: true, pinned: true, reverse: true, frameStep: true, restart: true };
}
