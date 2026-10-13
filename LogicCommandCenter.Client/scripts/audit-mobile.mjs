// Tooling is deliberately separate from application dependencies.
// Set LIGHTHOUSE_CLI and CHROME_PATH to pinned local installations.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const [url = 'http://127.0.0.1:4173/en/', label = 'direct', count = '5'] = process.argv.slice(2);
if (!process.env.LIGHTHOUSE_CLI || !process.env.CHROME_PATH) throw new Error('Set LIGHTHOUSE_CLI and CHROME_PATH to the pinned audit tools.');
if (!/^[\w-]+$/.test(label) || !/^[1-9]\d*$/.test(count)) throw new Error('Use a simple report label and a positive run count.');
const output = path.resolve('../artifacts/performance/ssg');
await mkdir(output, { recursive: true });
for (let run = 1; run <= Number(count); run++) {
  const report = path.join(output, `${label}-${run}`);
  await promisify(execFile)(process.execPath, [process.env.LIGHTHOUSE_CLI, url,
    '--only-categories=performance', '--chrome-flags=--headless --no-sandbox',
    '--form-factor=mobile', '--screenEmulation.width=412', '--screenEmulation.height=823',
    '--screenEmulation.deviceScaleFactor=1.75', '--throttling.rttMs=150',
    '--throttling.throughputKbps=1638.4', '--throttling.cpuSlowdownMultiplier=4',
    '--throttling-method=simulate', '--output=json', '--output=html', '--save-assets',
    `--output-path=${report}`, '--quiet'], { env: process.env, maxBuffer: 1024 * 1024 });
  const result = JSON.parse(await readFile(`${report}.report.json`, 'utf8'));
  console.log(JSON.stringify({ run, score: result.categories.performance.score * 100,
    lcp: result.audits['largest-contentful-paint'].numericValue,
    tbt: result.audits['total-blocking-time'].numericValue,
    cls: result.audits['cumulative-layout-shift'].numericValue }));
}
