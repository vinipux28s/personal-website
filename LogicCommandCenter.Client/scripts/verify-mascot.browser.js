async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const assert = (value, message) => { if (!value) throw new Error(message); };
  const errors = [], warnings = [];
  page.on('pageerror', error => errors.push(error.message));
  let emulatingReducedMotion = false;
  page.on('console', message => {
    if (message.type() !== 'warning' || !/animat/i.test(message.text())) return;
    // Motion logs this development notice when the test enables reduced motion.
    if (emulatingReducedMotion && message.text().includes('motion.dev/troubleshooting/reduced-motion-disabled')) return;
    warnings.push(message.text());
  });
  let failReply = false;
  let replyDelay = 5000;
  await page.route(/^https?:\/\/[^/]+\/api\//, async route => {
    if (route.request().url().includes('/assistant/chat/stream')) {
      await new Promise(resolve => setTimeout(resolve, replyDelay));
      if (failReply) return route.fulfill({ status: 503, json: { message: 'Verification unavailable' } });
      return route.fulfill({ contentType: 'text/event-stream', headers: { 'access-control-allow-origin': '*' },
        body: 'event: token\ndata: {"text":"A verified answer."}\n\nevent: done\ndata: {"conversationId":"mascot-check"}\n\n' });
    }
    return route.fulfill({ json: [] });
  });
  await page.route('**/hubs/**', route => route.abort());
  await page.addInitScript(() => {
    window.__mascotTestCLS = 0;
    window.__mascotTestShifts = [];
    new PerformanceObserver(list => {
      for (const entry of list.getEntries()) if (!entry.hadRecentInput) {
        window.__mascotTestCLS += entry.value;
        window.__mascotTestShifts.push({ value: entry.value, nodes: entry.sources.map(source => source.node?.className) });
      }
    }).observe({ type: 'layout-shift', buffered: true });
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(`${baseURL}/en/?mascotDebug=1`);
  const overlay = page.locator('[data-mascot-overlay]');
  const body = page.locator('[data-mascot-body]');
  const debug = page.getByRole('complementary', { name: 'Mascot debug' });
  const waitMode = mode => page.waitForFunction(mode => document.querySelector('[data-mascot-overlay]')?.dataset.mode === mode, mode);
  const open = () => debug.getByRole('button', { name: 'Chat open', exact: true }).click();
  const close = () => debug.getByRole('button', { name: 'Chat close', exact: true }).click();
  const geometry = () => page.evaluate(() => {
    const drawer = document.querySelector('[data-mascot-chat]');
    const bear = document.querySelector('[data-mascot-body]');
    const rect = element => element.getBoundingClientRect().toJSON();
    return { drawer: rect(drawer), bear: rect(bear), badge: rect(drawer.querySelector('[data-chat-header] > div')), close: rect(drawer.querySelector('[data-chat-header] button:last-child')) };
  });
  const checkSeat = async () => {
    // Resizing now carries the bear to the new perch with a spring. Wait for
    // actual contact rather than requiring the previous instantaneous snap.
    await page.waitForFunction(() => {
      const drawer = document.querySelector('[data-mascot-chat]')?.getBoundingClientRect();
      const bear = document.querySelector('[data-mascot-body]')?.getBoundingClientRect();
      return drawer && bear && Math.abs(bear.top + 70 - drawer.top - 1) < 1;
    });
    const { drawer, bear, badge, close } = await geometry();
    assert(Math.abs(bear.top + 70 - drawer.top - 1) < 1.5, 'Torso touches drawer border with 1px overlap');
    assert(bear.top + 88 > drawer.top, 'Feet dangle in front of header');
    assert(bear.left > badge.right && close.left - bear.right >= 48, 'Badge and close button have clearance');
    assert(bear.top >= 0 && bear.right <= await page.evaluate(() => innerWidth), 'Bear remains within viewport');
  };
  await overlay.waitFor();
  await page.waitForSelector('html[data-hydrated=true]');
  const startup = await page.evaluate(() => ({ cls: window.__mascotTestCLS, shifts: window.__mascotTestShifts }));
  assert(startup.cls === 0, `Startup and idle mascot loading cause no layout shift: ${JSON.stringify(startup)}`);
  assert(await body.count() === 0, 'Closed chat starts with no content obstruction');
  await open(); await waitMode('FLYING_TO_CHAT');
  const canvas = body.locator('[data-mascot-canvas]');
  await canvas.waitFor();
  assert(await canvas.count() === 1 && await body.locator('svg, img').count() === 0, 'Live artwork uses one canvas');
  const allPlumes = await canvas.evaluate(element => new Promise(resolve => {
    const ctx = element.getContext('2d');
    const deadline = performance.now() + 2400;
    const sample = () => {
      if (performance.now() > deadline) { resolve(false); return; }
      // Sample the four live limb-locked cyan plumes on the canvas.
      const ratio = element.width / 136;
      const visible = (x, y) => {
        const px = Math.round((x + 20) * ratio);
        const py = Math.round((y + 20) * ratio);
        if (px < 0 || py < 0 || px >= element.width || py >= element.height) return false;
        const pixel = ctx.getImageData(px, py, 1, 1).data;
        return pixel[1] > 165 && pixel[2] > 205 && pixel[3] > 180;
      };
      const near = (x, y) => [-4, -2, 0, 2, 4].some(dx => [-3, -1, 1, 3, 5].some(dy => visible(x + dx, y + dy)));
      const raw = element.dataset.plumes;
      const points = raw
        ? raw.split(';').map(pair => pair.split(',').map(Number))
        : [[17, 72], [79, 74], [31, 94], [63, 89]];
      if (points.length === 4 && points.every(([x, y]) => near(x, y))) resolve(true);
      else requestAnimationFrame(sample);
    };
    sample();
  }));
  assert(allPlumes && await canvas.getAttribute('data-thrusters') === 'true', 'Four paw thrusters ignite inside the same canvas');
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Flight cannot extend horizontal page overflow');
  await waitMode('PERCHED_ON_CHAT'); await checkSeat();
  assert(await page.locator('[data-thrusters="true"]').count() === 0, 'Thrusters stop on landing');
  for (const reaction of ['head_shake', 'paw_face_touch']) {
    await debug.getByRole('button', { name: reaction, exact: true }).click();
    await page.waitForFunction(reaction => document.querySelector('[data-mascot-debug] [role="status"]').textContent.includes(reaction), reaction);
    assert(await overlay.getAttribute('data-mode') === 'PERCHED_ON_CHAT', 'Cute reactions preserve chat perch');
    await page.waitForTimeout(1250);
  }
  await body.focus(); await page.keyboard.press('Enter');
  assert(await page.locator('[data-mascot-chat]').count() === 1, 'Keyboard reaction leaves chat open');
  const input = page.locator('[data-mascot-chat] textarea');
  await input.fill('Tell me about your projects'); await input.press('Enter');
  await page.waitForFunction(() => document.querySelector('[data-mascot-overlay]')?.dataset.activity === 'chat_thinking');
  assert(await page.locator('[data-thinking="true"]').count() === 1, 'Real submission activates thinking');
  await close(); await waitMode('FREE_FALLING');
  await open(); await waitMode('PERCHED_ON_CHAT');
  assert(await overlay.getAttribute('data-activity') === 'chat_thinking', 'Reopening a pending request restores thinking');
  await page.waitForFunction(() => document.querySelector('[data-mascot-overlay]')?.dataset.activity === 'chat_ready');
  assert(await page.locator('[data-ready="true"]').count() === 1, 'Real completion pops lightbulb');
  await page.waitForFunction(() => document.querySelector('[data-mascot-overlay]')?.dataset.activity === 'chat_idle');
  assert(await page.locator('[data-ready="true"]').count() === 0, 'Lightbulb clears after 2.8 seconds');
  replyDelay = 900;
  failReply = true;
  await input.fill('A failed request'); await input.press('Enter');
  await page.waitForFunction(() => document.querySelector('[data-mascot-overlay]')?.dataset.activity === 'chat_thinking');
  await page.waitForFunction(() => document.querySelector('[data-mascot-overlay]')?.dataset.activity === 'chat_idle');
  assert(await page.locator('[data-ready="true"]').count() === 0, 'Failed requests never celebrate');
  failReply = false;
  await page.setViewportSize({ width: 1100, height: 800 }); await checkSeat();
  await close(); await waitMode('FREE_FALLING');
  assert(await page.locator('[data-thrusters="true"]').count() === 0, 'Closing immediately cuts thrusters');
  assert(await canvas.getAttribute('data-expression') === 'surprised', 'Fall has surprised eyes');
  await waitMode('HIDDEN_COOLDOWN');
  assert(await body.count() === 0, 'Bear is removed completely during cooldown');
  // Reopening supersedes cooldown; closing before arrival supersedes flight.
  await open(); await waitMode('FLYING_TO_CHAT'); await close(); await waitMode('FREE_FALLING');
  await open(); await waitMode('PERCHED_ON_CHAT'); await checkSeat();
  // Inspect every expression and articulated pose through the public debug UI.
  for (const expression of ['idle', 'flight', 'thinking', 'happy', 'surprised']) {
    await debug.getByRole('button', { name: `Eyes ${expression}`, exact: true }).click();
    assert(await canvas.getAttribute('data-expression') === expression, `Expression ${expression}`);
  }
  for (const arms of ['idle', 'flight', 'seatedGrip', 'thinking', 'faceTouch']) await debug.getByRole('button', { name: `Arms ${arms}`, exact: true }).click();
  for (const legs of ['idle', 'flight', 'dangling']) await debug.getByRole('button', { name: `Legs ${legs}`, exact: true }).click();
  await debug.getByRole('button', { name: 'Reset preview', exact: true }).click();
  await close(); await waitMode('ROAMING');
  await page.setViewportSize({ width: 1440, height: 1000 });
  // The global mascot survives SPA routes and must discover the new page's cards.
  const persistentOverlay = await overlay.elementHandle();
  await page.locator('a[href="/blog"]').first().click();
  await page.waitForURL('**/blog');
  await page.locator('.blog-shell').waitFor();
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('lcc:assistant-action', { detail: { type: 'scroll_to_section', target: 'about', label: 'About' } })));
  await page.waitForURL(url => url.pathname === '/en/');
  await page.locator('.portfolio-page').waitFor();
  assert(await page.evaluate(element => element === document.querySelector('[data-mascot-overlay]'), persistentOverlay), 'SPA navigation preserves the mascot instance');
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(500);
  await page.waitForFunction(() => !!document.querySelector('[data-mascot-overlay]')?.dataset.scenario, null, { timeout: 15000 });
  await page.waitForFunction(() => !document.querySelector('[data-mascot-overlay]')?.dataset.scenario);
  await debug.getByRole('button', { name: 'Pause automatic roaming', exact: true }).click();
  for (const id of ['thruster_fly_perch', 'card_edge_peek', 'vanish_and_reappear', 'multi_card_hop', 'curious_hover']) {
    await debug.getByRole('button', { name: id, exact: true }).click();
    await page.waitForFunction(id => document.querySelector('[data-mascot-overlay]')?.dataset.scenario === id, id);
    await page.waitForFunction(() => document.querySelector('[data-mascot-overlay]')?.dataset.visible === 'true');
    if (id === 'card_edge_peek') await page.locator('[data-mascot-canvas][data-peek]').waitFor();
    if (id === 'vanish_and_reappear') {
      await page.waitForFunction(() => document.querySelector('[data-mascot-overlay]')?.dataset.visible === 'false');
      await page.waitForFunction(() => document.querySelector('[data-mascot-overlay]')?.dataset.visible === 'true');
    }
    await page.waitForFunction(() => !document.querySelector('[data-mascot-overlay]')?.dataset.scenario);
  }
  for (const edge of ['top', 'left', 'right']) {
    await debug.getByRole('button', { name: `Peek ${edge}`, exact: true }).click();
    const peek = page.locator(`[data-mascot-canvas][data-peek="${edge}"]`);
    await peek.waitFor();
    const start = await body.boundingBox();
    await page.waitForFunction(edge => {
      const canvas = document.querySelector(`[data-peek="${edge}"]`);
      const index = Number(canvas?.dataset.frame);
      const base = edge === 'top' ? 96 : 117;
      return index >= base + 7 && index <= base + 13;
    }, edge);
    const contact = await peek.evaluate((element, edge) => {
      const { x, y } = element.closest('button').getBoundingClientRect();
      const ctx = element.getContext('2d');
      const ratio = element.width / 136;
      const pixel = (x, y) => ctx.getImageData(Math.round((x + 20) * ratio), Math.round((y + 20) * ratio), 1, 1).data[3];
      const edgeX = edge === 'left' ? 54 : 42;
      const over = edge === 'left' ? 3 : -3;
      const contacts = edge === 'top' ? [pixel(34, 67), pixel(63, 67)] : [pixel(edgeX + over, 38), pixel(edgeX + over, 66)];
      const behind = edge === 'top' ? pixel(49, 70) : pixel(edgeX + over, 52);
      const registered = [...document.querySelectorAll('[data-mascot-anchor]')].some(card => {
        const rect = card.getBoundingClientRect();
        if (edge === 'top') return Math.abs(y + 64 - rect.top) < 1 && x + 48 > rect.left && x + 48 < rect.right;
        return Math.abs(x + edgeX - (edge === 'left' ? rect.left : rect.right)) < 1 && y >= rect.top - 1 && y < rect.bottom;
      });
      return { contacts, behind, registered, x, y };
    }, edge);
    assert(contact.registered && contact.contacts.every(alpha => alpha > 200) && contact.behind === 0,
      `Both ${edge} paws wrap the real card while the body stays behind it: ${JSON.stringify(contact)}`);
    assert(Math.abs(start.x - contact.x) < 1 && Math.abs(start.y - contact.y) < 1, `The ${edge} canvas holds its contact as the head moves`);
    await peek.waitFor({ state: 'detached' });
  }
  // A real chat interrupt cuts a roaming sequence before its remaining steps.
  await debug.getByRole('button', { name: 'thruster_fly_perch', exact: true }).click();
  await page.waitForFunction(() => !!document.querySelector('[data-mascot-overlay]')?.dataset.scenario);
  await open(); await waitMode('PERCHED_ON_CHAT'); await checkSeat();
  assert(await overlay.getAttribute('data-scenario') === '', 'Chat cancels roaming');
  await close(); await waitMode('ROAMING');
  await page.setViewportSize({ width: 390, height: 667 });
  await page.waitForTimeout(14500);
  assert(await body.count() === 0 && !await overlay.getAttribute('data-scenario'), 'No roaming on mobile after a full interval');
  await open(); await waitMode('PERCHED_ON_CHAT'); await checkSeat();
  await page.screenshot({ path: '../artifacts/mascot/mobile-debug.png' });
  await debug.getByRole('button', { name: 'Chat thinking', exact: true }).click();
  assert(await page.locator('[data-thinking="true"]').count() === 1, 'Mobile thinking works');
  await debug.getByRole('button', { name: 'Chat ready', exact: true }).click();
  assert(await page.locator('[data-ready="true"]').count() === 1, 'Mobile lightbulb works');
  await close(); await waitMode('HIDDEN_COOLDOWN');
  emulatingReducedMotion = true;
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open();
  await page.waitForFunction(() => document.querySelector('[data-mascot-overlay]')?.dataset.mode === 'PERCHED_ON_CHAT', null, { timeout: 250 });
  assert(await overlay.getAttribute('data-mode') === 'PERCHED_ON_CHAT', 'Changing motion preference removes the flight immediately');
  await checkSeat();
  assert(await page.locator('[data-thrusters="true"], [data-burst="true"]').count() === 0, 'Reduced motion seats immediately with no flight effects');
  const staticParts = () => canvas.evaluate(element => element.toDataURL());
  const before = JSON.stringify(await staticParts()); await page.waitForTimeout(500);
  assert(JSON.stringify(await staticParts()) === before, 'Reduced-motion limbs and breathing are static');
  await debug.getByRole('button', { name: 'Chat ready', exact: true }).click();
  assert(await page.locator('[data-ready="true"]').count() === 1, 'Reduced motion retains completion feedback');
  await close();
  await page.waitForFunction(() => document.querySelector('[data-mascot-overlay]')?.dataset.mode === 'HIDDEN_COOLDOWN', null, { timeout: 250 });
  assert(await overlay.getAttribute('data-mode') === 'HIDDEN_COOLDOWN', 'Reduced-motion dismissal skips the fall immediately');
  assert(await body.count() === 0, 'Reduced motion closes without falling');
  assert(!errors.length, `No runtime errors: ${errors.join('; ')}`);
  assert(!warnings.length, `No animation warnings: ${warnings.join('; ')}`);
  return { desktop: true, mobile: true, reducedMotion: true, scenarios: 5, realChatLifecycle: true, errors, warnings };
}
