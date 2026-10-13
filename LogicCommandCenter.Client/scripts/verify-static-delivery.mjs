// Run against an isolated Nginx instance, including the production Alpine image.
import assert from 'node:assert/strict';
const base = process.argv[2] || 'http://127.0.0.1:4180';
const results = [];
let asset;
for (const pathname of ['/', '/en/', '/bg/', '/de/', '/uk/', '/ru/', '/blog', '/issues/123', '/auth/callback']) {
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
for (const pathname of ['/assets/missing.js', '/entry-server.js']) assert.equal((await fetch(base + pathname)).status, 404);
assert.equal((await fetch(base + '/.vite/manifest.json')).status, 403);
console.log(JSON.stringify({ base, documents: results, hashedAssetCaching: true, missingAssets: 404, serverBundle: 'not public', manifest: 403 }, null, 2));
