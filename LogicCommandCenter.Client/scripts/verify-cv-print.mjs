import { createRequire } from 'node:module';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { getBackgroundItems } from '../src/i18n/data/background.ts';
import { copy } from './cv-copy.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const template = await readFile(new URL('./cv.html', import.meta.url), 'utf8');
const output = new URL('../artifacts/cv/', import.meta.url);
await mkdir(output, { recursive: true });

function escape(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function render(locale) {
  const values = { locale, ...copy[locale] };
  const roles = getBackgroundItems(locale, 'work').map(entry => `
    <article>
      <h3>${escape(entry.title)} — ${escape(entry.organization)} <span>${escape(entry.date)} · ${escape(entry.context)}</span></h3>
      <ul>${entry.details.map(detail => '<li>' + escape(detail) + '</li>').join('')}</ul>
    </article>`).join('');
  const schools = getBackgroundItems(locale, 'education').map(entry =>
    `<p><strong>${escape(entry.title)}</strong>, ${escape(entry.organization)} · ${escape(entry.date)}</p>`).join('');
  return template.replace('{{roles}}', roles).replace('{{schools}}', schools)
    .replace(/{{(\w+)}}/g, (_, key) => escape(values[key]));
}

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const files = new Map();
try {
  const page = await browser.newPage();
  for (const locale of Object.keys(copy)) {
    await page.setContent(render(locale));
    assert.equal(await page.locator('.project a').first().textContent(), 'Motion', locale + ' must lead with Motion');
    const content = await page.locator('body').innerText();
    for (const name of ['Atomity', 'Vectant', 'Coding Kids', 'Technologica', 'AUTOCAR #009', 'Motion', 'DotLink', '202/210']) {
      assert(content.includes(name), `${locale}: missing ${name}`);
    }
    assert(!/&amp;|\+359|\p{Extended_Pictographic}/u.test(content), `${locale}: unexpected contact or icon`);
    const links = await page.locator('a').evaluateAll(nodes => nodes.map(node => node.href));
    assert(links.includes('https://gitlab.com/vinipux28/dotlink'));
    assert(links.every(link => link.startsWith('https://') || link.startsWith('mailto:')));
    const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true, tagged: true, scale: 1 });
    const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length;
    await writeFile(new URL(`cv-${locale}.pdf`, output), pdf);
    console.log(`${locale}: ${pages} page(s), ${pdf.length} bytes`);
    if (pages !== 1) process.exitCode = 1;
    files.set(locale, pdf);
  }
  assert(!process.exitCode, 'All CVs must be one A4 page at normal print scale.');
  if (process.argv.includes('--write')) {
    for (const [locale, pdf] of files) {
      const file = locale === 'en' ? 'cv.pdf' : `cv-${locale}.pdf`;
      await writeFile(new URL('../public/' + file, import.meta.url), pdf);
    }
    await writeFile(new URL('../../LogicCommandCenter.Api/Knowledge/cv-current.pdf', import.meta.url), files.get('en'));
  }
} finally { await browser.close(); }
