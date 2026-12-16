// Compare production builds under the same four-times CPU slowdown.
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const [label = 'current', baseURL = 'http://127.0.0.1:4174'] = process.argv.slice(2);
if (!/^[\w-]+$/.test(label)) throw new Error('Use a simple report label.');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const results = [];
try {
  for (const width of [390, 1440]) for (const section of ['projects', 'achievements']) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'no-preference' });
    await context.addInitScript(() => {
      localStorage.setItem('lcc-theme-mode', 'dark');
    });
    const page = await context.newPage();
    await page.route('**/api/**', route => route.fulfill({ json: [] }));
    await page.route('**/hubs/**', route => route.abort());
    await page.goto(`${baseURL}/en/`);
    await page.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
    if (await page.locator('.navigation-toggle').isVisible()) await page.locator('.navigation-toggle').click();
        await page.locator('#section-links a[href="#' + section + '"]').click();
    const trigger = page.locator(section === 'projects' ? 'button.project-preview' : '.award-highlights button').first();
    await trigger.scrollIntoViewIfNeeded();
    await page.waitForTimeout(700);
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await cdp.send('Performance.enable');
    for (let run = 1; run <= 3; run++) {
      await trigger.evaluate(el => {
        el.addEventListener('click', () => {
          const state = window.__modalMeasure = { start: performance.now(), frames: [], longTasks: [], shown: null, settled: null };
          let previous = performance.now();
          const observer = new PerformanceObserver(list => {
            state.longTasks.push(...list.getEntries().filter(e => e.startTime + e.duration > state.start)
              .map(e => e.startTime + e.duration - Math.max(e.startTime, state.start)));
          });
          observer.observe({ type: 'longtask', buffered: true });
          const frame = now => {
            state.frames.push(now - previous); previous = now;
            const dialog = document.querySelector('dialog[open].showcase-detail-dialog');
            if (dialog) {
              state.shown ??= now - state.start;
              const panel = dialog.firstElementChild;
              const style = getComputedStyle(panel);
              const scale = style.transform === 'none' ? 1 : new DOMMatrixReadOnly(style.transform).a;
              if (+getComputedStyle(dialog).opacity >= .99 && +style.opacity >= .99 && scale >= .999) state.settled ??= now - state.start;
            }
            if (now - state.start < 600) requestAnimationFrame(frame);
            else observer.disconnect();
          };
          requestAnimationFrame(frame);
        }, { once: true });
      });
      const before = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
      await trigger.click();
      await page.locator('dialog[open].showcase-detail-dialog').waitFor();
      await page.waitForFunction(() => window.__modalMeasure && performance.now() - window.__modalMeasure.start > 650);
      const sample = await page.evaluate(() => window.__modalMeasure);
      const after = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
      const frames = sample.frames.slice(1).sort((a, b) => a - b);
      results.push({ width, section, run, shownMs: sample.shown, settledMs: sample.settled,
        frameP95Ms: frames[Math.floor(frames.length * .95)], framesOver34Ms: frames.filter(ms => ms > 34).length,
        longTaskMs: sample.longTasks.reduce((sum, ms) => sum + ms, 0),
        mainThreadMs: (after.TaskDuration - before.TaskDuration) * 1000,
        layoutMs: (after.LayoutDuration - before.LayoutDuration) * 1000,
        styleMs: (after.RecalcStyleDuration - before.RecalcStyleDuration) * 1000 });
      await page.keyboard.press('Escape');
      await page.locator('dialog[open].showcase-detail-dialog').waitFor({ state: 'hidden' });
    }
    await context.close();
  }
  await mkdir('../artifacts/performance/showcase-modal', { recursive: true });
  await writeFile(`../artifacts/performance/showcase-modal/${label}.json`, JSON.stringify({ cpuSlowdown: 4, results }, null, 2));
  console.log(JSON.stringify({ label, results }));
} finally { await browser.close(); }
