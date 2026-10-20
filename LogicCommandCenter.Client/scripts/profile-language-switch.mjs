// Production preview only. Reuse installed tooling; never write API data.
import { createRequire } from 'node:module';
import { mkdir, writeFile, stat, readdir } from 'node:fs/promises';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const [label = 'language', base = 'http://127.0.0.1:4173'] = process.argv.slice(2);
const output = path.resolve('../artifacts/performance/language-switch');
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const results = [];
try {
  for (let run = 1; run <= 3; run++) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await page.route('**/api/**', route => route.fulfill({ json: [] }));
    await page.route('**/hubs/**', route => route.fulfill({ status: 503, body: '' }));
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.addInitScript(() => {
      window.__localeProfile = { longTasks: [], events: [] };
      for (const [type, key] of [['longtask', 'longTasks'], ['event', 'events']]) {
        new PerformanceObserver(list => window.__localeProfile[key].push(...list.getEntries().map(entry => ({
          start: entry.startTime, duration: entry.duration, interactionId: entry.interactionId,
        })))).observe({ type, buffered: true, durationThreshold: 16 });
      }
    });
    await page.goto(`${base}/en/`);
    await page.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
    await page.locator('[data-site-controls-trigger]').click();
    for (const locale of ['bg', 'de', 'uk', 'ru', 'en']) {
      await page.evaluate(() => { window.__retainedHero = document.querySelector('#about h1'); });
      const documents = [];
      const onRequest = request => { if (request.isNavigationRequest() && request.frame() === page.mainFrame()) documents.push(request.url()); };
      page.on('request', onRequest);
      const start = performance.now();
      await page.locator('[data-locale-toggle]').click();
      await page.waitForURL(`**/${locale}/`);
      await page.waitForFunction(value => document.documentElement.lang === value && document.documentElement.dataset.hydrated === 'true' && document.querySelector('[data-locale-toggle]')?.getAttribute('aria-busy') !== 'true', locale);
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const readyMs = performance.now() - start;
      await page.waitForTimeout(600);
      const sample = await page.evaluate(() => ({
        retainedHero: window.__retainedHero === document.querySelector('#about h1'),
        ...window.__localeProfile,
        resources: performance.getEntriesByType('resource').map(entry => ({ url: entry.name, bytes: entry.encodedBodySize })),
      }));
      results.push({ run, locale, readyMs, documentNavigations: documents.length, ...sample });
      page.off('request', onRequest);
    }
    await context.close();
  }
  const assets = await readdir('dist/assets');
  const sizes = {};
  for (const file of assets.filter(file => /^(index|portfolio-shell)-.*\.js$/.test(file))) sizes[file] = (await stat(`dist/assets/${file}`)).size;
  const result = { label, cpuSlowdown: 4, viewport: '390x844', sizes, results };
  await writeFile(path.join(output, `${label}.json`), JSON.stringify(result, null, 2));
  console.log(JSON.stringify({ label, sizes, samples: results.map(({ run, locale, readyMs, documentNavigations, retainedHero }) => ({ run, locale, readyMs: Math.round(readyMs), documentNavigations, retainedHero })) }, null, 2));
} finally { await browser.close(); }
