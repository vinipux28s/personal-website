// Use a real local production build. Intercept maps, CAPTCHA and all form submissions.
async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const requests = [];
  const errors = [];
  const tiles = 'https://basemaps.cartocdn.com/**';
  let failTiles = false;
  page.setDefaultTimeout(7500);
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', request => requests.push(new URL(request.url()).pathname));
  await page.route('**/*', route => {
    const req = route.request();
    if (new URL(req.url()).origin === new URL(baseURL).origin && req.method() === 'GET') return route.continue();
    if (/^https:\/\/api\.emailjs\.com\//.test(req.url())) return route.fulfill({ status: 503, body: 'Test failure' });
    if (req.url().includes('google.com/recaptcha/')) return route.fulfill({ contentType: 'application/javascript', body: '' });
    errors.push('Unexpected request ' + new URL(req.url()).pathname);
    return route.abort();
  });
  await page.route(tiles, route => route.fulfill(failTiles ? { status: 503, body: '' } : {
    contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"/>',
  }));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(baseURL + '/en/');
  await page.waitForSelector('html[data-hydrated=true]');
  const portrait = page.locator('.about-portrait-card img');
  assert(await portrait.evaluate(el => el.complete && el.naturalWidth && el.fetchPriority === 'high'
    && el.width > 0 && el.hasAttribute('height') && el.sizes.length > 0), 'Reserved responsive portrait');
  assert(requests.filter(path => /profile-[0-9]+-.*webp/.test(path)).length === 1, 'Only the chosen portrait should load');
  assert(!requests.some(path => /api\/|rastertiles|InteractiveMap|MascotOverlay|ViniJrWidget|QuickContact|ShowcaseDetailModal|recaptcha|\.mp4/.test(path)),
    'Opening the portfolio must not load optional panels, API data or video');
  assert(await page.locator('[data-section-id] [aria-busy=true]').count() === 0, 'No loading placeholders');
  const contact = page.locator('.about-actions button');
  await contact.click();
  await page.locator('dialog[open] input[name=name]').waitFor();
  await page.keyboard.press('Escape');
  await page.waitForSelector('.about-actions button:focus');
  const toggle = page.locator('button.map-toggle');
  await toggle.click();
  await page.locator('.leaflet-tile-loaded').first().waitFor();
  await page.locator('.leaflet-container').focus();
  await page.keyboard.press('Escape');
  await page.waitForSelector('button.map-toggle:focus');
  // The current document can reuse decoded tiles without another request.
  failTiles = true;
  await page.reload();
  await page.waitForSelector('html[data-hydrated=true]');
  await toggle.click();
  await page.waitForSelector('a.map-toggle[href^="https://www.openstreetmap.org/"]');
  assert(await page.locator('.about-map img').first().evaluate(img => img.naturalWidth > 0), 'Local map restored on tile failure');
  await page.locator('.contact-actions button').click();
  const dialog = page.locator('dialog[open]');
  await dialog.locator('input[name=name]').waitFor();
  assert(!requests.some(path => path.includes('recaptcha')), 'Opening contact does not request CAPTCHA');
  for (const [name, value] of Object.entries({ name: 'Test', email: 'test@example.invalid', subject: 'Demo', message: 'Keep my draft' })) {
    await dialog.locator('[name=' + name + ']').fill(value);
  }
  await dialog.locator('[type=submit]').click();
  await dialog.locator('[role=alert] a[href="mailto:viniwell2807@gmail.com"]').waitFor();
  assert(await dialog.locator('textarea').inputValue() === 'Keep my draft', 'Draft survives delivery failure');
  assert(!/configur|[.]env|exception/i.test(await dialog.innerText()), 'Private configuration details stay off screen');
  assert(await page.locator('script[data-contact-captcha]').count() === 1, 'One script after form intent');
  assert(!errors.length, errors.join('\n'));
  return { portrait: true, lazyPanels: true, mapFallback: true, contactFallback: true };
}
