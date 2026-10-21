// Compare the built portfolio before/after under identical local browser conditions.
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const [label = 'current', baseURL = 'http://127.0.0.1:4173'] = process.argv.slice(2);
if (!/^[\w-]+$/.test(label)) throw new Error('Use a simple report label.');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const results = [];
try {
  for (const width of [390, 1440]) for (let run = 1; run <= 5; run++) {
    const context = await browser.newContext({ viewport: { width, height: 850 }, reducedMotion: 'no-preference' });
    const page = await context.newPage();
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.pathname.startsWith('/api/')) return route.fulfill({ json: [] });
      if (url.origin !== new URL(baseURL).origin) return route.abort();
      return route.continue();
    });
    await page.addInitScript(() => {
      localStorage.setItem('lcc-theme-mode', 'dark');
      localStorage.setItem('lcc-locale', 'en');
      window.__scrollMetrics = { lcp: 0, cls: 0, tasks: [] };
      new PerformanceObserver(list => { window.__scrollMetrics.lcp = list.getEntries().at(-1).startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver(list => { for (const e of list.getEntries()) if (!e.hadRecentInput) window.__scrollMetrics.cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
      new PerformanceObserver(list => { window.__scrollMetrics.tasks.push(...list.getEntries().map(e => e.duration)); }).observe({ type: 'longtask', buffered: true });
    });
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await cdp.send('Performance.enable');
    await page.goto(`${baseURL}/en/`);
    await page.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
    await page.waitForTimeout(2500);
    const load = await page.evaluate(() => ({ ...window.__scrollMetrics,
      jsBytes: performance.getEntriesByType('resource').filter(e => /\.js(?:\?|$)/.test(e.name)).reduce((sum, e) => sum + e.encodedBodySize, 0),
      domNodes: document.getElementsByTagName('*').length,
    }));
    const before = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
    await page.evaluate(() => {
      window.__scrollFrames = [];
      window.__scrollSampling = true;
      let previous = performance.now();
      const frame = now => { window.__scrollFrames.push(now - previous); previous = now; if (window.__scrollSampling) requestAnimationFrame(frame); };
      requestAnimationFrame(frame);
    });
    await page.mouse.move(width / 2, 650);
    for (const direction of [1, -1]) for (let step = 0; step < 16; step++) {
      await page.mouse.wheel(0, direction * 350);
      await page.waitForTimeout(65);
    }
    const frames = await page.evaluate(() => { window.__scrollSampling = false; return window.__scrollFrames.sort((a, b) => a - b); });
    const after = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
    const result = { width, run, lcpMs: load.lcp, cls: load.cls,
      loadBlockingMs: load.tasks.reduce((sum, duration) => sum + Math.max(0, duration - 50), 0),
      jsBytes: load.jsBytes, domNodes: load.domNodes, heapBytes: after.JSHeapUsedSize,
      scrollMainThreadMs: (after.TaskDuration - before.TaskDuration) * 1000,
      frameP95Ms: frames[Math.floor(frames.length * .95)],
      slowFramePercent: 100 * frames.filter(ms => ms > 34).length / frames.length,
    };
    results.push(result);
    console.log(JSON.stringify(result));
    await context.close();
  }
  await mkdir('../artifacts/performance/continuous-scroll', { recursive: true });
  await writeFile(`../artifacts/performance/continuous-scroll/${label}.json`, JSON.stringify({ cpuSlowdown: 4, loadWaitMs: 2500, results }, null, 2));
} finally { await browser.close(); }
