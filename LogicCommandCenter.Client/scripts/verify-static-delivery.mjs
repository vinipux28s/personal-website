// Run against an isolated Nginx instance, including the production Alpine image.
import assert from 'node:assert/strict';
const base = process.argv[2] || 'http://127.0.0.1:4180';
const results = [];
let asset;
for (const pathname of ['/', '/en/', '/bg/', '/de/', '/uk/', '/ru/', '/blog', '/demo/dotlink', '/issues/123', '/auth/callback']) {
  const response = await fetch(base + pathname, { headers: { 'Accept-Encoding': 'gzip' }, redirect: 'manual' });
  const body = await response.text();
  assert.equal(response.status, 200, `${pathname} must serve a document.`);
  assert.match(response.headers.get('cache-control'), /no-cache/);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(response.headers.get('x-frame-options'), 'SAMEORIGIN');
  assert.equal(response.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
  if (pathname === '/' || /^\/(en|bg|de|uk|ru)\/$/.test(pathname)) {
    assert.match(body, /<h1/);
    assert.match(body, /id="background"/);
    assert.equal(body.match(/data-entry="/g)?.length, 5);
    assert.equal(body.match(/data-project="/g)?.length, 6);
    assert.equal(body.match(/data-award="/g)?.length, 8);
    assert.match(body, /property="og:title" content="Oleksandr Vinichenko/);
    assert.doesNotMatch(body, /data-deferred-section|github\.com\/vinipux28|data-exploration|profile-144-/);
    const locale = pathname.split('/')[1] || 'en';
    const cv = '/cv' + (locale === 'en' ? '' : '-' + locale) + '.pdf';
    assert(body.includes('href="' + cv + '"'), 'Localized PDF on ' + pathname);
    assert.match(body, /id="contact"/);
    assert.equal(response.headers.get('content-encoding'), 'gzip');
    asset = body.match(/src="(\/assets\/profile-[^"]+)"/)?.[1];
  } else assert.match(body, /<div id="root"><\/div>/, 'SPA routes must not flash portfolio HTML.');
  results.push({ pathname, status: response.status, compression: response.headers.get('content-encoding'), cache: response.headers.get('cache-control') });
}
assert.ok(asset, 'Resolve the actual hashed portrait.');
const image = await fetch(base + asset);
assert.match(image.headers.get('cache-control'), /max-age=31536000/);
assert.match(image.headers.get('cache-control'), /immutable/);
assert.equal(image.headers.get('x-frame-options'), 'SAMEORIGIN');
for (const file of ['cv', 'cv-uk', 'cv-de', 'cv-bg', 'cv-ru']) {
  const response = await fetch(base + '/' + file + '.pdf');
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /application\/pdf/);
  assert.match(response.headers.get('cache-control'), /no-cache/);
  const bytes = Buffer.from(await response.arrayBuffer()).toString('latin1');
  assert(bytes.startsWith('%PDF-'));
  assert.equal(bytes.match(/\/Type\s*\/Page\b/g)?.length, 1, file + ' is a one-page PDF.');
}
const previous = await fetch(base + '/Oleksandr%20Vinichenko%20-%20Front-End%20Engineer.pdf', { redirect: 'manual' });
assert.equal(previous.status, 301);
assert.equal(previous.headers.get('location'), '/cv.pdf');
const favicon = await fetch(base + '/favicon.ico');
assert.equal(favicon.status, 200);
assert.match(favicon.headers.get('content-type'), /image\//);
const sitemap = await fetch(base + '/sitemap.xml');
assert.equal(sitemap.status, 200);
assert.match(sitemap.headers.get('content-type'), /xml/);
const xml = await sitemap.text();
for (const path of ['/en/', '/bg/', '/de/', '/uk/', '/ru/', '/blog', '/demo/dotlink']) {
  assert(xml.includes('<loc>https://oleksandr-vinichenko.com' + path + '</loc>'));
}
assert(!xml.includes('admin'));
const previousDemo = await fetch(base + '/demoaudiodadas.mp4', { redirect: 'manual' });
assert.equal(previousDemo.status, 301);
assert.equal(previousDemo.headers.get('location'), '/projects/hivemind-demo.mp4');
for (const path of ['/autocar_sim_demo.mp4', '/autocar_showcase_demo.mp4', '/projects/hivemind-demo.mp4']) {
  const video = await fetch(base + path, { headers: { Range: 'bytes=0-63' } });
  assert.equal(video.status, 206, path);
  assert.match(video.headers.get('content-type'), /video\/mp4/);
  assert.equal((await video.arrayBuffer()).byteLength, 64);
}
for (const pathname of ['/assets/missing.js', '/entry-server.js', '/missing.pdf', '/missing.mp4']) assert.equal((await fetch(base + pathname)).status, 404);
assert.equal((await fetch(base + '/.vite/manifest.json')).status, 403);
console.log(JSON.stringify({ base, documents: results, pdfs: 5, previousResume: 301, favicon: 200, videoRange: 206, hashedAssetCaching: true, missingAssets: 404, serverBundle: 'not public', manifest: 403 }, null, 2));
