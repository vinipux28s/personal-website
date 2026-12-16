// Exercise the production loader. Debug mode keeps the overlay mounted on close.
async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  page.setDefaultTimeout(7500);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto(baseURL + '/en/');
  await page.waitForSelector('html[data-hydrated=true]');
  const toggle = page.locator('[data-assistant-toggle]');
  const overlay = page.locator('[data-mascot-overlay]');
  const seat = () => page.waitForFunction(() => {
    const bear = document.querySelector('[data-mode="PERCHED_ON_CHAT"] [data-mascot-body]');
    const panel = document.querySelector('[data-mascot-chat]');
    if (!bear || !panel) return false;
    const { x, y } = bear.getBoundingClientRect();
    const top = panel.getBoundingClientRect().top;
    return Math.abs(y + 69 - top) < 2 && document.elementFromPoint(x + 48, top + 8)?.closest('[data-mascot-body]') === bear;
  });
  const fall = async () => {
    const start = await page.locator('[data-mascot-body]').boundingBox();
    await page.keyboard.press('Escape');
    await page.waitForFunction(y => {
      const bear = document.querySelector('[data-mode="FREE_FALLING"] [data-mascot-body]');
      return bear && bear.getBoundingClientRect().y > y + 20;
    }, start.y);
  };
  await toggle.click();
  await seat();
  await fall();
  await toggle.click();
  await seat();
  await fall();
  await overlay.waitFor({ state: 'detached' });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await toggle.click();
  await seat();
  await page.keyboard.press('Escape');
  await overlay.waitFor({ state: 'detached' });
  await page.setViewportSize({ width: 390, height: 844 });
  await toggle.click();
  await page.locator('[data-chat-avatar]').waitFor();
  if (await overlay.count()) throw new Error('Duplicate mascot on compact screen');
}
