// Reuse the MCP-style checks when that connector is unavailable.
// PLAYWRIGHT_MODULE_PATH and CHROME_PATH select existing pinned tool installations.
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
try {
  for (const filename of process.argv.slice(2)) {
    if (!/^verify-[\w-]+\.browser\.js$/.test(filename)) throw new Error('Select a verification script from this directory.');
    const run = (0, eval)(`(${await readFile(new URL(filename, import.meta.url), 'utf8')})`);
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    try {
      console.log(JSON.stringify({ script: path.basename(filename), result: await run(await context.newPage(), { baseURL: process.env.BROWSER_BASE_URL || 'http://127.0.0.1:4173' }) }));
    } finally { await context.close(); }
  }
} finally { await browser.close(); }
