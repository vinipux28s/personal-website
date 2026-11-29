// Capture against a VITE_APP_ENV=development production preview.
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const baseURL = process.env.BROWSER_BASE_URL || 'http://127.0.0.1:4173';
const output = path.resolve(process.env.MASCOT_REVIEW_DIR || '../artifacts/mascot/review');
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const report = [];

try {
  for (const [name, width, height, colorScheme, reduced] of [
    ['desktop-dark', 1440, 900, 'dark', false],
    ['mobile-light', 390, 844, 'light', false],
    ['mobile-reduced', 390, 844, 'light', true],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height }, colorScheme, reducedMotion: reduced ? 'reduce' : 'no-preference',
      recordVideo: { dir: output, size: { width, height } },
    });
    const page = await context.newPage();
    const errors = [];
    const frames = [];
    page.on('pageerror', error => errors.push(error.message));
    const shot = async (beat, locator = page) => {
      const file = `${name}-${beat}.png`;
      frames.push({ beat, file, pageTimeMs: Math.round(await page.evaluate(() => performance.now())) });
      await locator.screenshot({ path: path.join(output, file) });
    };
    const state = (key, value) => page.waitForFunction(([k, v]) =>
      document.querySelector('[data-mascot-overlay]')?.dataset[k] === v, [key, value]);

    try {
      await page.route('**/api/**', async route => {
        if (route.request().resourceType() === 'script') return route.continue();
        if (!route.request().url().includes('/assistant/chat/stream')) return route.fulfill({ json: [] });
        await new Promise(resolve => setTimeout(resolve, 1550));
        return route.fulfill({
          contentType: 'text/event-stream',
          headers: { 'access-control-allow-origin': '*' },
          body: 'event: token\ndata: {"text":"I can show you Oleksandr’s projects or walk you through his experience."}\n\nevent: done\ndata: {"conversationId":"review"}\n\n',
        });
      });
      await page.route('**/hubs/**', route => route.abort());
      await page.goto(`${baseURL}/en/?mascotDebug=1`);
      const debug = page.getByRole('complementary', { name: 'Mascot debug' });
      await debug.waitFor({ timeout: 10000 });
      await debug.getByRole('button', { name: 'Pause automatic roaming' }).click();
      await debug.getByText('Mascot director', { exact: true }).click();

      if (await page.getByRole('button', { name: 'Open Vini jr. assistant', exact: true }).count()) {
        throw new Error('The old in-page assistant button is still present');
      }
      const guide = page.locator('[data-mascot-guide]');
      if (!await guide.evaluate(node => node.getAttribute('aria-hidden') === 'true'
        && !node.closest('button, a, [role="button"]'))) throw new Error('The opportunities guide must be decorative');
      await guide.scrollIntoViewIfNeeded();
      await guide.locator('img').evaluateAll(images => Promise.all(images.map(img => img.decode())));
      await shot('01-at-the-station', page.locator('.about-opportunities'));
      await page.waitForTimeout(1050);
      await page.locator('[data-assistant-toggle]').click();
      if (!reduced) {
        await state('mode', 'FLYING_TO_CHAT');
        await page.waitForSelector('[data-guide-away]');
        await page.waitForTimeout(500);
        await shot('02-powered-flight');
      }
      await state('mode', 'PERCHED_ON_CHAT');
      await page.waitForTimeout(375);
      if (await guide.isVisible()) throw new Error('Guide portrait duplicated the perched mascot');
      await shot('03-landing');
      const input = page.locator('[data-mascot-chat] textarea');
      await input.fill('What has Oleksandr worked on?');
      await input.press('Enter');
      await state('activity', 'chat_thinking');
      await page.waitForTimeout(350);
      await shot('04-thinking');
      await state('activity', 'chat_ready');
      await page.waitForTimeout(400);
      await shot('05-reply');
      await page.locator('[data-mascot-chat] header button').last().click();
      if (!reduced) {
        await state('mode', 'FREE_FALLING');
        await page.waitForTimeout(265);
        await shot('06-departure');
      }
      await state('mode', 'HIDDEN_COOLDOWN');
      if (!await guide.isVisible()) throw new Error('Guide portrait did not return after dismissal');
      const highlights = page.locator('.achievement-highlights-heading');
      await highlights.scrollIntoViewIfNeeded();
      await highlights.locator('img').evaluateAll(images => Promise.all(images.map(img => img.decode())));
      await shot('07-celebration', highlights);
      if (width >= 768) {
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
        await state('mode', 'ROAMING');
        await debug.getByText('Mascot director', { exact: true }).click();
        for (const edge of ['top', 'left', 'right']) {
          await debug.getByRole('button', { name: `Peek ${edge}`, exact: true }).click();
          await page.waitForFunction(edge => {
            const frame = Number(document.querySelector(`[data-peek="${edge}"]`)?.dataset.frame);
            return edge === 'top' ? frame === 104 : frame === 125;
          }, edge);
          await shot(`08-peek-${edge}`);
          await page.locator(`[data-peek="${edge}"]`).waitFor({ state: 'detached' });
          await state('scenario', '');
        }
      }
      if (errors.length) throw new Error(errors.join('\n'));
    } finally {
      const video = page.video();
      await context.close();
      await video.saveAs(path.join(output, `${name}.webm`));
      await video.delete();
    }
    report.push({ name, width, height, reduced, frames });
  }
} finally {
  await browser.close();
}
await writeFile(path.join(output, 'storyboard.json'), JSON.stringify(report, null, 2) + '\n');
console.log(output);
