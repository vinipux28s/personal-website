// Run after building and starting Vite preview. Tooling stays outside app dependencies.
// PLAYWRIGHT_MODULE_PATH may point to an existing Playwright installation.
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const url = process.argv[2] || 'http://127.0.0.1:4173/';
const label = process.argv[3] || 'profile';
const output = path.resolve('artifacts/performance');
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1,
    httpCredentials: process.env.AUDIT_HTTP_USERNAME && process.env.AUDIT_HTTP_PASSWORD ? {
      origin: new URL(url).origin, username: process.env.AUDIT_HTTP_USERNAME, password: process.env.AUDIT_HTTP_PASSWORD,
    } : undefined });
  await page.addInitScript(() => {
    localStorage.setItem('lcc-locale', 'en');
    window.__performance = { lcp: [], shifts: [], longTasks: [], interactions: [] };
    for (const [type, key] of [['largest-contentful-paint', 'lcp'], ['layout-shift', 'shifts'], ['longtask', 'longTasks'], ['event', 'interactions']]) {
      new PerformanceObserver(list => {
        window.__performance[key].push(...list.getEntries().map(entry => ({
          start: entry.startTime, duration: entry.duration, value: entry.value,
          hadRecentInput: entry.hadRecentInput, interactionId: entry.interactionId,
          name: entry.name, element: entry.element?.outerHTML?.slice(0, 300),
          sources: entry.sources?.map(source => source.node?.outerHTML?.slice(0, 200)),
        })));
      }).observe({ type, buffered: true, durationThreshold: 16 });
    }
  });
  const cdp = await page.context().newCDPSession(page);
  const priorities = [];
  cdp.on('Network.requestWillBeSent', event => priorities.push({ url: event.request.url, priority: event.request.initialPriority, type: event.type }));
  cdp.on('Network.resourceChangedPriority', event => priorities.push({ requestId: event.requestId, priority: event.newPriority }));
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  if (process.env.CPU_SLOWDOWN) await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.CPU_SLOWDOWN) });
  await cdp.send('Tracing.start', {
    categories: 'devtools.timeline,v8,blink.user_timing,disabled-by-default-devtools.timeline',
    transferMode: 'ReturnAsStream',
  });
  await page.goto(url);
  await page.locator('#about h1').waitFor();
  await page.waitForTimeout(7000);
  const load = await page.evaluate(() => structuredClone(window.__performance));
  const actions = [];
  async function action(name, run) {
    const start = await page.evaluate(() => performance.now());
    await run();
    await page.waitForTimeout(800);
    const end = await page.evaluate(() => performance.now());
    actions.push({ name, start, end });
  }
  await action('controls-open', () => page.locator('[data-site-controls-trigger]').click());
  for (let i = 0; i < 3; i++) {
    await action(`theme-cycle-${i + 1}`, () => page.locator('[data-theme-toggle]').click());
  }
  for (const name of ['Background', 'Projects', 'Vault', 'Contact', 'About']) {
    await action(`section-${name.toLowerCase()}`, () => page.locator('[data-section-toc]').getByRole('button', { name, exact: true }).click());
  }
  await action('status-open', () => page.getByRole('button', { name: 'Live Status', exact: true }).click());
  await page.getByText('Command Center', { exact: true }).waitFor({ timeout: 15000 });
  await action('status-close', () => page.getByRole('button', { name: 'Close', exact: true }).click());
  await page.locator('[data-section-id=about]').evaluate(element => { element.scrollTop = 0; });
  await action('quick-contact-open', () => page.getByRole('button', { name: 'Quick Contact', exact: true }).first().click());
  await page.locator('form input[type=email]').waitFor({ timeout: 15000 });
  await page.waitForTimeout(1000);
  const result = await page.evaluate(() => ({
    observed: window.__performance,
    navigation: performance.getEntriesByType('navigation')[0].toJSON(),
    resources: performance.getEntriesByType('resource').map(entry => entry.toJSON()),
  }));
  result.load = load;
  result.actions = actions.map(action => {
    const events = result.observed.interactions.filter(event => event.start >= action.start && event.start < action.end && event.interactionId);
    return { ...action, sampledMs: events.length ? Math.max(...events.map(event => event.duration)) : null, events };
  });
  result.priorities = priorities;
  result.cpuSlowdown = Number(process.env.CPU_SLOWDOWN || 1);
  result.sampledInteractionMs = Math.max(0, ...result.observed.interactions.filter(entry => entry.interactionId).map(entry => entry.duration));
  const complete = new Promise(resolve => cdp.once('Tracing.tracingComplete', resolve));
  await cdp.send('Tracing.end');
  const { stream } = await complete;
  let trace = '';
  while (true) {
    const chunk = await cdp.send('IO.read', { handle: stream });
    trace += chunk.data;
    if (chunk.eof) break;
  }
  await cdp.send('IO.close', { handle: stream });
  await writeFile(path.join(output, `${label}-browser.json`), JSON.stringify(result, null, 2));
  await writeFile(path.join(output, `${label}-trace.json`), trace);
  await page.screenshot({ path: path.join(output, `${label}-mobile.png`) });
  console.log(JSON.stringify({ label, lcpMs: load.lcp.at(-1)?.start, longTasks: load.longTasks, sampledInteractionMs: result.sampledInteractionMs }));
} finally {
  await browser.close();
}
