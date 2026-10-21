// Optional derivative generation after a build. Normal builds use committed
// bitmaps and fall back to vector masks when an icon's content hash changes.
import { createRequire } from 'node:module';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const icons = new Map();
for (const locale of ['en', 'bg', 'de', 'uk', 'ru']) {
  const html = await readFile(`dist/${locale}/index.html`, 'utf8');
  for (const match of html.matchAll(/\.(portfolio-icon-[a-f0-9]{12})\{--portfolio-icon-image:url\("(data:image\/svg\+xml;base64,[^"]+)"\)\}/g)) icons.set(match[1], match[2]);
}
await mkdir('public/portfolio-icons', { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
try {
  const page = await browser.newPage();
  for (const [id, source] of icons) {
    const png = await page.evaluate(async source => {
      const image = new Image();
      image.src = source;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 96;
      canvas.getContext('2d').drawImage(image, 0, 0, 96, 96);
      return canvas.toDataURL('image/png').split(',')[1];
    }, source);
    await writeFile(`public/portfolio-icons/${id}.png`, Buffer.from(png, 'base64'));
  }
  console.log(`Prepared ${icons.size} icon masks at 4x their 24px display size.`);
} finally { await browser.close(); }
// Pillow is already used by prepare-performance-assets.py. Preserve every alpha
// value while discarding RGB channels, which CSS masks never use.
execFileSync(process.env.PYTHON_PATH || 'python', ['-c', `
from pathlib import Path
from PIL import Image
for path in Path('public/portfolio-icons').glob('portfolio-icon-*.png'):
    image = Image.open(path).convert('RGBA')
    mask = Image.new('LA', image.size, 0)
    mask.putalpha(image.getchannel('A'))
    mask.save(path, optimize=True, compress_level=9)
`], { stdio: 'inherit' });
