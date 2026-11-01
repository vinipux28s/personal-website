import { createRequire } from 'node:module';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
try {
  const page = await browser.newPage();
  await page.route('http://cv.local/**', async route => {
    const script = new URL(route.request().url()).pathname.endsWith('.js');
    await route.fulfill({ body: await readFile(new URL(script ? '../public/cv-i18n.js' : '../public/cv.html', import.meta.url)), contentType: script ? 'application/javascript' : 'text/html' });
  });
  const output = new URL('../artifacts/portfolio-polish/', import.meta.url);
  await mkdir(output, { recursive: true });
  for (const locale of ['en', 'bg', 'de', 'uk', 'ru']) {
    await page.goto(`http://cv.local/cv.html?lang=${locale}`);
    await page.waitForFunction(locale => document.documentElement.lang === locale, locale);
    const content = await page.locator('body').innerText();
    for (const name of ['Atomity', 'Coding Kids', 'Technologica', 'Motion', 'DotLink']) assert(content.includes(name), `${locale}: preserve ${name}`);
    assert(!content.includes('&amp;'), `${locale}: HTML entities must render correctly`);
    const atomityContext = await page.locator('[data-i18n="sections.experience.atomity.context"]').innerText();
    assert(atomityContext.includes('10 ') && !atomityContext.includes('LinkedIn'), `${locale}: Atomity context should show a 10-person company without a source label`);
    const companyLinks = await page.locator('.entry-org').evaluateAll(links => links.map(link => ({ href: link.href, target: link.target, rel: link.rel })));
    assert.deepEqual(companyLinks, [
      { href: 'https://atomity.de/', target: '_blank', rel: 'noopener noreferrer' },
      { href: 'https://www.codingburgas.bg/', target: '_blank', rel: 'noopener noreferrer' },
      { href: 'https://vectant.dev/', target: '_blank', rel: 'noopener noreferrer' },
      { href: 'https://technologica.com/en/', target: '_blank', rel: 'noopener noreferrer' },
      { href: 'https://technologica.com/en/', target: '_blank', rel: 'noopener noreferrer' }
    ], `${locale}: company links should be complete and safe`);
    const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true, scale: 1 });
    const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length;
    assert.equal(pages, 1, `${locale}: exactly one A4 page at normal scale`);
    await writeFile(new URL(`cv-${locale}.pdf`, output), pdf);
    if (locale === 'en' && process.argv.includes('--write')) await writeFile(new URL('../public/cv.pdf', import.meta.url), pdf);
    console.log(`${locale}: one A4 page, all roles retained, normal print scale`);
  }
} finally { await browser.close(); }
