import { build } from 'vite';
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { criticalPortfolioCss } from './critical-portfolio-css.mjs';

const root = process.cwd();
await build({ build: { manifest: true, assetsInlineLimit: 0 } });
const template = await readFile(path.join(root, 'dist/index.html'), 'utf8');
await writeFile(path.join(root, 'dist/spa.html'), template);
const serverDir = path.join(root, 'node_modules/.cache/portfolio-ssg');
await build({ build: { ssr: 'src/entry-server.tsx', outDir: serverDir, copyPublicDir: false, assetsInlineLimit: 0 } });
globalThis.fetch = () => { throw new Error('Network requests are forbidden during static rendering'); };
const { render, preferenceBootstrap, portfolioMetadata, portfolioLocales } = await import(pathToFileURL(path.join(serverDir, 'entry-server.js')).href);
// Read the client's emitted assets, not source URLs or a second public bundle.
const manifest = JSON.parse(await readFile(path.join(root, 'dist/.vite/manifest.json'), 'utf8'));
const assets = await readdir(path.join(root, 'dist/assets'));
const asset = name => {
  const result = manifest[`src/assets/${name}.${name.startsWith('inter-') ? 'woff2' : 'webp'}`]?.file?.replace(/^assets\//, '')
    ?? assets.find(file => file.startsWith(`${name}-`) && !file.startsWith(`${name}-ext-`));
  if (!result) throw new Error(`Missing client asset ${name}`);
  return `/assets/${result}`;
};
const css = (await Promise.all(assets.filter(file => file.endsWith('.css')).map(file => readFile(path.join(root, 'dist/assets', file), 'utf8')))).join('\n');
const stylesheet = `/assets/${assets.find(file => file.endsWith('.css'))}`;
// Bootstrap source is deliberately a plain exported string. The SSR entry exports
// it too, keeping the build free of TypeScript loaders and browser dependencies.
if (!preferenceBootstrap) throw new Error('Missing pre-paint preference bootstrap');
const escapeHtml = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const year = new Date().getFullYear();
const publicPaths = [...portfolioLocales.map(code => '/' + code + '/'), '/blog', '/demo/dotlink'];
await writeFile(path.join(root, 'dist/sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${publicPaths.map(route => '  <url><loc>https://oleksandr-vinichenko.com' + route + '</loc></url>').join('\n')}
</urlset>
`);
for (const locale of portfolioLocales) {
  const state = { locale, identifierPrefix: `portfolio-${locale}-`, year };
  const rendered = render(state);
  // Preserve React DOM, SVGs and Suspense boundaries for hydration.
  const html = rendered;
  if (!html.includes('<h1') || !html.includes('id="background"') || !html.includes('id="achievements"')) throw new Error(`Incomplete ${locale} render`);
  const critical = criticalPortfolioCss(css, html);
  const { title, description, properties } = portfolioMetadata(locale);
  const socialTags = Object.entries(properties).map(([property, value]) =>
    `<meta data-portfolio-seo property="${property}" content="${escapeHtml(value)}">`).join('\n');
  const headers = `<style data-portfolio-styles="${stylesheet}">${critical.replaceAll('</style', '<\\/style')}</style>
${socialTags}
${['bg', 'uk', 'ru'].includes(locale) ? `<link rel="preload" href="${asset('inter-cyrillic')}" as="font" type="font/woff2" crossorigin>` : ''}
<link data-portfolio-seo rel="canonical" href="https://oleksandr-vinichenko.com/${locale}/">
${portfolioLocales.map(lang => `<link data-portfolio-seo rel="alternate" hreflang="${lang}" href="https://oleksandr-vinichenko.com/${lang}/">`).join('\n')}
<link data-portfolio-seo rel="alternate" hreflang="x-default" href="https://oleksandr-vinichenko.com/en/">`;
  let document = template.replace('<html lang="en"', `<html lang="${locale}"`)
    .replace(/<title>.*?<\/title>/, `<title>${escapeHtml(title)}</title>`)
    .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${escapeHtml(description)}">`)
    .replace(/<link[^>]*rel="stylesheet"[^>]*>/g, '')
    .replace('</head>', `${headers}</head>`)
    .replace('<div id="root"></div>', `<div id="root">${html}</div><script id="portfolio-state" type="application/json">${JSON.stringify(state)}</script>`);
  // SSR asset names must agree with the client manifest. Validate every local
  // generated asset reference instead of emitting broken server-build URLs.
  const refs = [...document.matchAll(/(?:src|href)="(\/assets\/[^"#]+)"/g)].map(match => match[1]);
  for (const ref of refs) await readFile(path.join(root, 'dist', ref));
  await mkdir(path.join(root, 'dist', locale), { recursive: true });
  await writeFile(path.join(root, 'dist', locale, 'index.html'), document);
  if (locale === 'en') {
    // The root preference script redirects before paint. It needs no app entry;
    // starting another controller here wastes work before the language document.
    const fallbackMarkup = rendered.replace(/<noscript>([\s\S]*?)<\/noscript>/g, '$1');
    const fallback = document
      .replace(`<div id="root">${html}</div>`, `<noscript><div id="root">${fallbackMarkup}</div></noscript>`)
      .replace(/<script\b[^>]*type="module"[^>]*>[\s\S]*?<\/script>/g, '')
      .replace(/<link\b(?=[^>]*rel="preload")[^>]*>/g, '')
      .replace(/<style data-portfolio-styles[^>]*>[\s\S]*?<\/style>/g, '<noscript>$&</noscript>');
    await writeFile(path.join(root, 'dist/index.html'), fallback);
  }
}
console.log('Prerendered five portfolio languages; SPA fallback and hydration metadata generated.');
