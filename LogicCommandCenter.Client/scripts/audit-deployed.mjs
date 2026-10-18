// Audit HTTP-auth protected deployments without forwarding credentials to other
// origins or putting them in URLs, command arguments, or saved reports.
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const [url, label = 'deployed', count = '5'] = process.argv.slice(2);
if (!url || !/^[\w-]+$/.test(label) || !/^[1-9]\d*$/.test(count)) throw new Error('Supply URL, report label and positive run count.');
if (!process.env.LIGHTHOUSE_CLI || !process.env.CHROME_PATH) throw new Error('Set LIGHTHOUSE_CLI and CHROME_PATH.');
const require = createRequire(process.env.LIGHTHOUSE_CLI);
const puppeteer = require('puppeteer-core');
const { launch } = await import(pathToFileURL(require.resolve('chrome-launcher')));
const { default: lighthouse } = await import(pathToFileURL(path.resolve(path.dirname(process.env.LIGHTHOUSE_CLI), '../core/index.js')));
const output = path.resolve('../artifacts/performance/ssg');
await mkdir(output, { recursive: true });
const username = process.env.AUDIT_HTTP_USERNAME;
const password = process.env.AUDIT_HTTP_PASSWORD;
if (Boolean(username) !== Boolean(password)) throw new Error('Set both HTTP credential environment variables.');
const secrets = password ? [password, Buffer.from(`${username}:${password}`).toString('base64')] : [];
const redact = value => secrets.reduce((text, secret) => text.replaceAll(secret, '[redacted]'), value);
for (let run = 1; run <= Number(count); run++) {
  // Match Lighthouse CLI's browser flags instead of Puppeteer's different
  // defaults (notably Windows occlusion and RenderDocument behavior).
  const chrome = await launch({ chromePath: process.env.CHROME_PATH, chromeFlags: ['--headless', '--no-sandbox'], logLevel: 'silent' });
  let browser;
  try {
    browser = await puppeteer.connect({ browserURL: `http://127.0.0.1:${chrome.port}`, defaultViewport: null });
    const page = await browser.newPage();
    if (username && password) {
      const session = await page.createCDPSession();
      const attempted = new Set();
      await session.send('Fetch.enable', { handleAuthRequests: true });
      session.on('Fetch.requestPaused', event => void session.send('Fetch.continueRequest', { requestId: event.requestId }));
      session.on('Fetch.authRequired', event => {
        const allowed = event.authChallenge.origin === new URL(url).origin && !attempted.has(event.requestId);
        attempted.add(event.requestId);
        void session.send('Fetch.continueWithAuth', {
          requestId: event.requestId,
          authChallengeResponse: allowed ? { response: 'ProvideCredentials', username, password } : { response: 'CancelAuth' },
        });
      });
      // Establish origin-scoped HTTP auth before measurement; the measured
      // navigation uses the browser's auth cache without request interception.
      const response = await page.goto(new URL('/icon.png', url).href);
      if (response.status() === 401) throw new Error('HTTP authentication failed.');
      await page.goto('about:blank');
      await session.send('Fetch.disable');
      await session.detach();
    }
    const result = await lighthouse(url, {
      onlyCategories: ['performance'], output: ['json', 'html'], logLevel: 'error',
      formFactor: 'mobile', screenEmulation: { mobile: true, width: 412, height: 823, deviceScaleFactor: 1.75, disabled: false },
      throttling: { rttMs: 150, throughputKbps: 1638.4, cpuSlowdownMultiplier: 4 }, throttlingMethod: 'simulate',
    }, undefined, page);
    if (result.lhr.runtimeError) throw new Error(result.lhr.runtimeError.code);
    for (const [index, format] of ['json', 'html'].entries()) {
      await writeFile(path.join(output, `${label}-${run}.report.${format}`), redact(result.report[index]));
    }
    for (const [name, value] of Object.entries({ trace: result.artifacts.Trace, devtoolslog: result.artifacts.DevtoolsLog })) {
      if (value) await writeFile(path.join(output, `${label}-${run}.${name}.json`), redact(JSON.stringify(value)));
    }
    const a = result.lhr.audits;
    console.log(JSON.stringify({ run, score: result.lhr.categories.performance.score * 100,
      lcp: a['largest-contentful-paint'].numericValue, tbt: a['total-blocking-time'].numericValue,
      cls: a['cumulative-layout-shift'].numericValue, ttfb: a.metrics.details.items[0].timeToFirstByte,
      serverResponse: a['server-response-time'].numericValue,
      bytes: a['total-byte-weight'].numericValue, warnings: result.lhr.runWarnings }));
  } finally { browser?.disconnect(); await chrome.kill(); }
}
