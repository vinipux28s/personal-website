// The public grid is static. Only a selected project owns a media viewer.
async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const errors = [];
  const requests = new Set();
  page.on('request', request => requests.add(new URL(request.url()).pathname));
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + new URL(r.url()).pathname); });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  page.setDefaultTimeout(7500);
  await page.goto(baseURL + '/en/#projects');
  await page.waitForSelector('html[data-hydrated=true]');
  const projects = page.locator('[data-project]');
  const order = await projects.evaluateAll(items => items.map(item => item.dataset.project));
  assert(order.join() === 'motion,sentinel-gate,autonomous-driving-car,synthi,dotlink,atomity-frontend-challenge', 'Flagship ordering');
  assert(await page.locator('.project-card a[href^="https://gitlab.com/"]').count() === 5, 'Public source links');
  assert(await page.locator('.project-card a[href$="/?guest=1"]').count() === 1, 'Motion opens a guest workspace');
  assert(await page.locator('.project-card a[href*="vectant.dev"]').count() === 0, 'No cold link to a challenged company domain');
  assert(await page.locator('.project-card a[href*="github.com"]').count() === 0, 'Public code resides on GitLab');
  const dialog = page.locator('dialog[open]');
  const waitClosed = async () => {
    await dialog.waitFor({ state: 'detached' });
    await page.waitForFunction(() => !new URLSearchParams(location.search).has('project'));
  };
  const video = page.locator('.project-preview video');
  assert(!await video.evaluate(el => !el.paused || el.autoplay), 'No autoplay');
  await page.locator('.project-play').click();
  await page.waitForFunction(() => document.querySelector('.project-preview video').currentTime > .1);

  for (const id of order) {
    const card = page.locator('[data-project="' + id + '"]');
    const trigger = card.locator('.project-links button');
    const nearby = id === 'synthi' ? ['/image2.png', '/image7.png'] : [];
    await Promise.all([...nearby.map(path => page.waitForRequest(request => new URL(request.url()).pathname === path)), trigger.click()]);
    await dialog.waitFor();
    assert(await video.evaluate(el => el.paused), 'Opening a gallery pauses the inline demo');
    assert(new URL(page.url()).searchParams.get('project') === id, id + ' is shareable');
    assert(await dialog.locator('h2').innerText() === await card.locator('h3').innerText(), id + ' detail title');
    const urls = await card.locator('a').evaluateAll(links => links.map(link => link.href));
    const details = await dialog.locator('a').evaluateAll(links => links.map(link => link.href));
    assert(urls.every(url => details.includes(url)), id + ' card links match detail links');
    if (id === 'synthi') assert((await dialog.innerText()).includes('former co-founder'), 'Former role and ownership note');
    if (id === 'synthi') {
      assert(requests.has('/image2.png') && requests.has('/image7.png'), 'Neighboring screenshots start loading before navigation');
      assert(!requests.has('/image4.png'), 'No eager download of the whole album');
    }
    const frames = dialog.locator('button[aria-pressed]');
    assert(await frames.count() >= 2, id + ' media choices');
    await page.keyboard.press('ArrowRight');
    assert(await frames.nth(1).getAttribute('aria-pressed') === 'true', 'Next media via keyboard');
    const zoom = dialog.locator('.cursor-zoom-in');
    await zoom.locator('img').evaluate(img => img.decode());
    if (id === 'synthi') {
      const touch = { pointerType: 'touch', isPrimary: true };
      await zoom.dispatchEvent('pointerdown', { ...touch, clientX: 210 });
      await zoom.dispatchEvent('pointerup', { ...touch, clientX: 70 });
      await frames.nth(2).waitFor();
      assert(await frames.nth(2).getAttribute('aria-pressed') === 'true', 'Swipe advances one photo');
    }
    await zoom.click();
    await dialog.locator('.showcase-detail-panel[inert]').waitFor();
    if (id === 'synthi') {
      await page.keyboard.press('ArrowRight');
      const enlarged = dialog.locator('img.max-h-\\[92vh\\]');
      await enlarged.evaluate(image => image.decode());
      assert(await enlarged.getAttribute('src') === '/image7.png', 'Arrow keys navigate zoomed photos');
      const touch = { pointerType: 'touch', isPrimary: true };
      await enlarged.dispatchEvent('pointerdown', { ...touch, clientX: 60 });
      await enlarged.dispatchEvent('pointerup', { ...touch, clientX: 180 });
      assert(await enlarged.getAttribute('src') === '/image4.png', 'Swipe back while zoomed');
      assert(await dialog.locator('.showcase-detail-panel[inert]').count() === 1, 'Zoom stays open while navigating');
    }
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.activeElement.matches('.cursor-zoom-in'));
    assert(await dialog.isVisible(), 'Escape first closes the image');
    await page.keyboard.press('Escape');
    await waitClosed();
    assert(await trigger.evaluate(el => el === document.activeElement), 'Return to ' + id + ' opener');
  }
  await projects.first().locator('.project-preview').click();
  await dialog.waitFor();
  await page.goBack();
  await waitClosed();
  await page.goForward();
  await dialog.waitFor();
  await page.keyboard.press('Escape');
  await waitClosed();
  for (const [alias, title] of [['autocar', 'AUTOCAR'], ['portfolio', 'oleksandr-vinichenko.com'], ['hivemind', 'HiveMind']]) {
    await page.goto(baseURL + '/en/?project=' + alias);
    await dialog.getByText(title, { exact: false }).first().waitFor();
    if (alias === 'hivemind') {
      assert((await dialog.innerText()).includes('personal goals'), 'The shared link describes the habit tracker');
      assert(await dialog.locator('a[href="https://gitlab.com/vinipux28/hivemind"]').isVisible(), 'HiveMind links to its own public source');
      await page.keyboard.press('ArrowRight');
      const demo = dialog.locator('video');
      await demo.evaluate(async player => { player.muted = true; await player.play(); });
      await page.waitForFunction(() => document.querySelector('dialog[open] video')?.currentTime > .1);
      assert(await demo.evaluate(player => player.videoWidth > 0 && player.videoHeight > 0), 'HiveMind plays video, not just audio');
    }
    await page.keyboard.press('Escape');
    await waitClosed();
  }
  assert(!errors.length, errors.join('\n'));
  return { order, video: 'plays on demand', deepLinks: true, history: true, keyboard: true, focus: true };
}
