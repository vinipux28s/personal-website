// Run with scripts/run-browser-checks.mjs against a preview server.
async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const browser = page.context().browser();
  const assert = (condition, message) => {
    if (!condition) throw new Error(message);
  };
  const results = [];

  const setupRoutes = async (target, sseController) => {
    await target.route('**/api/**', async (route) => {
      const url = new URL(route.request().url());
      if (url.pathname === '/api/assistant/chat/stream') {
        if (sseController) {
          await sseController.waitForRelease();
        }
        const body = [
          'event: token\ndata: {"text":"Hello from "}\n\n',
          'event: token\ndata: {"text":"Vini jr. test stream."}\n\n',
          'event: done\ndata: {"conversationId":"test-conv-1"}\n\n',
        ].join('');
        return route.fulfill({
          status: 200,
          headers: { 'Content-Type': 'text/event-stream' },
          body,
        });
      }
      if (url.pathname === '/api/blog/posts') {
        return route.fulfill({ json: [] });
      }
      return route.fulfill({ json: [] });
    });
    await target.route('**/hubs/**', (route) => route.fulfill({ status: 503, body: '' }));
  };

  // 1. Desktop Debug Rig, Expressions, Scenarios & Click Easter Egg
  {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
      reducedMotion: 'no-preference',
    });
    const target = await context.newPage();
    const errors = [];
    target.on('pageerror', (err) => errors.push(err.message));
    target.on('console', (msg) => {
      if (msg.type() === 'error' && /hydrat|match/i.test(msg.text())) errors.push(msg.text());
    });
    await target.addInitScript(() => {
      localStorage.setItem('lcc-theme-mode', 'dark');
      localStorage.setItem('lcc-locale', 'en');
      window.__mascotCLS = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) window.__mascotCLS += entry.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await setupRoutes(target);

    try {
      await target.goto(`${baseURL}/en/?mascotDebug=1`);
      await target.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
      await target.locator('[data-mascot-overlay]').waitFor();
      await target.locator('[data-mascot-debug-panel]').waitFor();

      // Check flight pose & SVG rig groups + pivots
      await target.locator('[data-debug-arm="flight"]').click();
      await target.locator('[data-debug-leg="flight"]').click();
      await target.locator('[data-debug-thruster="flight"]').click();
      await target.locator('[data-mascot-interactive] svg').waitFor();

      const rigCheck = await target.evaluate(() => {
        const svg = document.querySelector('[data-mascot-interactive] svg');
        const groups = ['fxBackGroup', 'torsoGroup', 'legLeft', 'legRight', 'armLeft', 'armRight', 'headGroup', 'fxFrontGroup']
          .map((name) => {
            const el = svg.querySelector(`[data-mascot-group="${name}"]`);
            return { name, found: Boolean(el), origin: el ? el.style.transformOrigin : '' };
          });
        const thrusters = ['thrusterArmL', 'thrusterArmR', 'thrusterLegL', 'thrusterLegR']
          .every((name) => Boolean(svg.querySelector(`[data-mascot-thruster="${name}"]`)));
        return { groups, thrusters };
      });
      assert(rigCheck.groups.every((g) => g.found), `Missing SVG groups: ${JSON.stringify(rigCheck.groups)}`);
      assert(rigCheck.thrusters, '4-paw thrusters must render in flight mode.');

      // Verify all 5 discrete expressions
      for (const expr of ['idle', 'flight', 'thinking', 'happy', 'surprised']) {
        await target.locator(`[data-debug-expression="${expr}"]`).click();
        await target.locator(`[data-mascot-expression="${expr}"]`).waitFor();
      }

      // Verify FX layers
      await target.locator('[data-debug-fx="exclamation"]').click();
      await target.locator('[data-mascot-fx="exclamationBurst"]').waitFor();
      await target.locator('[data-debug-fx="thinkingOrbit"]').click();
      await target.locator('[data-mascot-fx="thinkingOrbit"]').waitFor();
      await target.locator('[data-debug-fx="lightbulb"]').click();
      await target.locator('[data-mascot-fx="lightbulbPop"]').waitFor();

      await target.locator('[data-debug-clear]').click();

      // Verify roaming scenarios on Hero & Highlights
      for (const scenarioId of ['thruster_fly_perch', 'card_edge_peek', 'vanish_and_reappear', 'curious_hover']) {
        await target.locator(`[data-debug-scenario="${scenarioId}"]`).click();
        await target.waitForFunction(
          (id) => document.querySelector('[data-mascot-overlay]')?.getAttribute('data-mascot-scenario') === id,
          scenarioId,
        );
        if (scenarioId === 'thruster_fly_perch') {
          await target.locator('[data-mascot-interactive]').waitFor();
          // Trigger click easter egg while perched
          await target.waitForFunction(
            () => document.querySelector('[data-mascot-overlay]')?.getAttribute('data-mascot-state') === 'ROAMING',
          );
          await target.locator('[data-mascot-interactive]').click();
          await target.waitForFunction(
            () => document.querySelector('[data-mascot-overlay]')?.getAttribute('data-mascot-state') === 'CUTE_REACTION',
          );
        }
        await target.locator('[data-debug-reset]').click();
      }

      // Scroll to Achievements and test multi_card_hop across highlight cards
      await target.locator('#section-toc-achievements').click();
      await target.locator('[data-mascot-anchor="highlight-card"]').first().waitFor();
      await target.waitForTimeout(450);
      await target.locator('[data-debug-scenario="multi_card_hop"]').click();
      await target.waitForFunction(
        () => document.querySelector('[data-mascot-overlay]')?.getAttribute('data-mascot-scenario') === 'multi_card_hop',
      );
      await target.locator('[data-debug-reset]').click();

      const cls = await target.evaluate(() => window.__mascotCLS);
      assert(cls === 0, `Mascot caused unexpected CLS: ${cls}`);
      assert(errors.length === 0, `Desktop debug errors: ${errors.join('\n')}`);
      results.push('desktop-rig-expressions-scenarios-easter-egg');
    } finally {
      await context.close();
    }
  }

  // 2. Chat Open -> Perch Clearance -> Thinking -> Lightbulb -> Close Free-Fall + Mid-Flight Abort (Desktop & Mobile)
  for (const width of [1440, 390]) {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      reducedMotion: 'no-preference',
    });
    const target = await context.newPage();
    const errors = [];
    target.on('pageerror', (err) => errors.push(err.message));
    await target.addInitScript(() => {
      localStorage.setItem('lcc-theme-mode', 'dark');
      localStorage.setItem('lcc-locale', 'en');
    });

    let releaseStream;
    let streamGate = new Promise((resolve) => { releaseStream = resolve; });
    await setupRoutes(target, { waitForRelease: () => streamGate });

    try {
      await target.goto(`${baseURL}/en/`);
      await target.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
      // Wait for idle mascot load (<= 1500ms fallback)
      await target.locator('[data-mascot-overlay]').waitFor({ timeout: 5000 });

      // On mobile (< 768px), confirm roaming stays disabled
      if (width < 768) {
        await target.waitForTimeout(600);
        const state = await target.locator('[data-mascot-overlay]').getAttribute('data-mascot-state');
        assert(state === 'DORMANT', `Mobile must stay DORMANT when chat is closed; got ${state}`);
      }

      // Open chat -> flight -> perch
      await target.locator('[data-assistant-toggle]').click();
      await target.locator('[data-mascot-chat-card]').waitFor();
      await target.waitForFunction(
        () => document.querySelector('[data-mascot-overlay]')?.getAttribute('data-mascot-state') === 'PERCHED_ON_CHAT',
      );
      await target.waitForTimeout(350);

      // Measure clearance & dangling leg overhang
      const geometry = await target.evaluate(() => {
        const card = document.querySelector('[data-mascot-chat-card]').getBoundingClientRect();
        const badge = document.querySelector('[data-mascot-chat-badge]').getBoundingClientRect();
        const close = document.querySelector('[data-mascot-chat-close]').getBoundingClientRect();
        const mascot = document.querySelector('[data-mascot-wrapper]').getBoundingClientRect();
        const leg = document.querySelector('[data-mascot-group="legLeft"]').getBoundingClientRect();
        const zMascot = Number(getComputedStyle(document.querySelector('[data-mascot-overlay]')).zIndex);
        const zChat = Number(getComputedStyle(document.querySelector('[data-mascot-chat-host]')).zIndex);
        return { card, badge, close, mascot, leg, zMascot, zChat };
      });
      assert(geometry.zMascot > geometry.zChat, `Mascot z-index (${geometry.zMascot}) must sit above chat (${geometry.zChat}).`);
      assert(geometry.close.left - geometry.mascot.right >= 46, `Close button clearance too small: ${geometry.close.left - geometry.mascot.right}px`);
      assert(geometry.mascot.left >= geometry.badge.right - 2, `Mascot overlapped left title badge: mascot.left=${geometry.mascot.left}, badge.right=${geometry.badge.right}`);
      assert(geometry.leg.bottom > geometry.card.top + 4, `Dangling legs must overhang chat top border: leg.bottom=${geometry.leg.bottom}, card.top=${geometry.card.top}`);

      // Submit chat message -> chat_thinking -> chat_ready lightbulb -> chat_idle
      const textarea = target.locator('[data-mascot-chat-card] textarea');
      await textarea.fill('Tell me about his projects');
      await textarea.press('Enter');
      await target.waitForFunction(
        () => document.querySelector('[data-mascot-overlay]')?.getAttribute('data-mascot-chat-substate') === 'chat_thinking',
      );
      await target.locator('[data-mascot-fx="thinkingOrbit"]').waitFor();

      releaseStream();
      await target.waitForFunction(
        () => document.querySelector('[data-mascot-overlay]')?.getAttribute('data-mascot-chat-substate') === 'chat_ready',
      );
      await target.locator('[data-mascot-fx="lightbulbPop"]').waitFor();
      await target.locator('[data-mascot-expression="happy"]').waitFor();

      // Lightbulb returns to chat_idle after ~2.8s
      await target.waitForFunction(
        () => document.querySelector('[data-mascot-overlay]')?.getAttribute('data-mascot-chat-substate') === 'chat_idle',
        null,
        { timeout: 5000 },
      );

      // Click mascot while perched on chat
      await target.locator('[data-mascot-interactive]').click();
      await target.waitForFunction(
        () => document.querySelector('[data-mascot-overlay]')?.getAttribute('data-mascot-state') === 'CUTE_REACTION',
      );
      await target.waitForFunction(
        () => document.querySelector('[data-mascot-overlay]')?.getAttribute('data-mascot-state') === 'PERCHED_ON_CHAT',
      );

      // Close chat -> FREE_FALLING -> offscreen hidden
      await target.locator('[data-mascot-chat-close]').click();
      await target.waitForFunction(
        () => document.querySelector('[data-mascot-overlay]')?.getAttribute('data-mascot-state') === 'FREE_FALLING',
      );
      await target.locator('[data-mascot-expression="surprised"]').waitFor();
      await target.waitForFunction(
        () => document.querySelector('[data-mascot-overlay]')?.getAttribute('data-mascot-visible') === 'false',
        null,
        { timeout: 5000 },
      );

      // Mid-flight abort: open chat, then close immediately while FLYING_TO_CHAT
      streamGate = new Promise((resolve) => { releaseStream = resolve; });
      await target.locator('[data-assistant-toggle]').click();
      await target.waitForFunction(
        () => document.querySelector('[data-mascot-overlay]')?.getAttribute('data-mascot-state') === 'FLYING_TO_CHAT',
      );
      await target.locator('[data-assistant-toggle]').click();
      await target.waitForFunction(
        () => document.querySelector('[data-mascot-overlay]')?.getAttribute('data-mascot-state') === 'FREE_FALLING',
      );
      await target.waitForFunction(
        () => document.querySelector('[data-mascot-overlay]')?.getAttribute('data-mascot-visible') === 'false',
        null,
        { timeout: 5000 },
      );

      assert(errors.length === 0, `Chat flow errors (${width}px): ${errors.join('\n')}`);
      results.push(`chat-lifecycle-${width}px`);
    } finally {
      releaseStream();
      await context.close();
    }
  }

  // 3. Reduced Motion & Axe WCAG 2.2 AA check with mascot perched on chat
  {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'reduce',
    });
    const target = await context.newPage();
    await setupRoutes(target);
    try {
      await target.goto(`${baseURL}/en/`);
      await target.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
      await target.locator('[data-mascot-overlay]').waitFor({ timeout: 5000 });
      await target.locator('[data-assistant-toggle]').click();
      await target.waitForFunction(
        () => document.querySelector('[data-mascot-overlay]')?.getAttribute('data-mascot-state') === 'PERCHED_ON_CHAT',
      );
      if (process.env.AXE_CORE_PATH) {
        await target.addScriptTag({ path: process.env.AXE_CORE_PATH });
        const violations = await target.evaluate(async () =>
          (
            await axe.run(document, {
              runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
            })
          ).violations,
        );
        assert(violations.length === 0, `Axe violations with mascot perched: ${JSON.stringify(violations)}`);
      }
      results.push('reduced-motion-and-accessibility');
    } finally {
      await context.close();
    }
  }

  return results;
};
