import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const [label = 'current', baseURL = 'http://127.0.0.1:4173'] = process.argv.slice(2);
if (!/^[\w-]+$/.test(label)) throw new Error('Use a simple report label.');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const results = [];
try {
  for (const width of [390, 1440]) for (let run = 1; run <= 3; run++) {
    const context = await browser.newContext({ viewport: { width, height: 850 } });
    const page = await context.newPage();
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.pathname.startsWith('/api/')) return route.fulfill({ json: [] });
      return url.origin === new URL(baseURL).origin ? route.continue() : route.abort();
    });
    await page.addInitScript(() => {
      localStorage.setItem('lcc-theme-mode', 'dark');
      localStorage.setItem('lcc-locale', 'en');
      window.__startup = { blocking: 0, lcp: 0, skipped: {} };
      new PerformanceObserver(list => { for (const entry of list.getEntries()) window.__startup.blocking += Math.max(0, entry.duration - 50); }).observe({ type: 'longtask', buffered: true });
      new PerformanceObserver(list => { window.__startup.lcp = list.getEntries().at(-1).startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
      document.addEventListener('contentvisibilityautostatechange', event => {
        window.__startup.skipped[event.target.querySelector('[data-section-id]')?.dataset.sectionId] = event.skipped;
      }, true);
    });
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.goto(`${baseURL}/en/`);
    await page.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
    await page.waitForTimeout(2500);
    const result = await page.evaluate(() => ({ ...window.__startup, nodes: document.getElementsByTagName('*').length,
      deferred: document.querySelectorAll('template[data-deferred-section]').length,
      svgNodes: document.querySelectorAll('svg,svg *').length,
    }));
    results.push({ width, run, ...result });
    console.log(JSON.stringify(results.at(-1)));
    await context.close();
  }
  await mkdir('../artifacts/startup-accessibility', { recursive: true });
  await writeFile(`../artifacts/startup-accessibility/${label}.json`, JSON.stringify({ cpuSlowdown: 4, sampleWindowMs: 2500, results }, null, 2));
} finally { await browser.close(); }
