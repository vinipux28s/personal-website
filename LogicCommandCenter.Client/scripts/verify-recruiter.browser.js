// Exercise public navigation and real streaming responses against an isolated API.
// Contact form submission and calls to external APIs are forbidden in this test.
async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  page.setDefaultTimeout(7500);
  const errors = [];
  let replies = 0;
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.route('**/*', route => {
    const request = route.request();
    const url = new URL(request.url());
    if (['GET', 'HEAD', 'OPTIONS'].includes(request.method())) return route.continue();
    if (['127.0.0.1', 'localhost'].includes(url.hostname) && /\/api\/assistant\/chat\/stream$/i.test(url.pathname)) {
      replies++;
      return route.continue();
    }
    errors.push('Unexpected request to ' + url.pathname);
    return route.abort();
  });
  await page.goto(baseURL + '/en/');
  await page.waitForSelector('html[data-hydrated=true]');
  const visible = await page.locator('body').innerText();
  assert(!/Live Status|Explore 0\/|Issues & Discussion|No feedback yet|204k\+ LOC|Command Center/.test(visible), 'Retired panels must stay absent');
  assert(await page.locator('h1').innerText() === 'Oleksandr Vinichenko', 'Name');
  const tech = await page.locator('.about-stack li').allTextContents();
  assert(tech.length === 10 && tech.includes('TypeScript') && tech.includes('Google Cloud'), 'Visible technology labels');
  const intro = page.locator('.about-intro');
  for (const word of ['Atomity', 'Technologica', 'Vectant', '.NET', 'React', 'GitLab', 'LinkedIn']) {
    assert((await intro.innerText()).includes(word), 'Missing headline detail ' + word);
  }
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await intro.locator('.profile-email button').click();
  assert(await page.evaluate(() => navigator.clipboard.readText()) === 'viniwell2807@gmail.com', 'Copy address');
  const guide = page.locator('.pronunciation button');
  await guide.click();
  await page.locator('#pronunciation-guide').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('#pronunciation-guide').waitFor({ state: 'hidden' });

  const jump = async id => {
    await page.locator('#section-links a[href="#' + id + '"]').click();
    await page.waitForFunction(key => {
      const heading = document.getElementById(key + '-heading');
      const top = heading.getBoundingClientRect().top;
      const bottom = document.querySelector('.portfolio-navigation-dock').getBoundingClientRect().bottom;
      return document.activeElement === heading && document.querySelector('.portfolio-page').dataset.activeSection === key &&
        top >= bottom && top < (key === 'contact' ? innerHeight : bottom + 30);
    }, id);
  };
  await jump('background');
  const items = page.locator('#background-list > li');
  assert((await items.evaluateAll(els => els.map(el => el.dataset.entry))).join() === 'atomity,vectant,technologica-2026,technologica-2025,coding-kids', 'Work order');
  assert(await items.locator('ul li').count() === 10 && await items.locator('.work-context').count() === 5, 'Every job explains context and shows two bullets');
  assert(await items.first().evaluate(el => el.getBoundingClientRect().bottom < innerHeight), 'Experience visible immediately');
  await page.locator('.background-filters button').last().click();
  await page.waitForSelector('[data-entry=vscpi]');
  assert(await items.count() === 2, 'Education');
  await page.locator('.portfolio-wordmark').click();
  await page.waitForFunction(() => window.scrollY < 2);
  await page.locator('.about-highlights a').first().click();
  await page.waitForSelector('[data-entry=atomity]');
  await jump('projects');
  await jump('achievements');
  await jump('contact');
  await page.locator('.contact-actions button').click();
  const dialog = page.locator('dialog[open]');
  await dialog.locator('input[name=name]').waitFor();
  assert(await dialog.locator('form').evaluate(form => !form.checkValidity()), 'Blank form is invalid');
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });

  const chat = page.locator('#assistant-panel');
  const toggle = page.locator('[data-assistant-toggle]');
  await toggle.click();
  await chat.locator('textarea').waitFor();
  await page.waitForFunction(() => document.activeElement.matches('#assistant-panel textarea'));
  for (const [question, answer] of [
    ['What is your expected salary range?', 'market-aligned compensation'],
    ['How do I pronounce your name?', 'vee-nee-CHEN-koh'],
  ]) {
    await chat.locator('textarea').fill(question);
    await chat.locator('textarea').press('Enter');
    await chat.getByText(answer, { exact: false }).first().waitFor();
  }
  assert(replies === 2, 'Both responses came from the local API');
  await page.keyboard.press('Escape');
  await chat.waitFor({ state: 'hidden' });
  assert(await toggle.evaluate(el => el === document.activeElement), 'Return keyboard focus to chat opener');
  await toggle.click();
  await chat.waitFor();
  await page.reload();
  await page.waitForSelector('html[data-hydrated=true]');
  assert(await toggle.getAttribute('aria-expanded') === 'false' && !await chat.isVisible(), 'Reload starts with chat closed');
  assert(!errors.length, errors.join('\n'));
  return { tech, work: 5, education: 2, navigation: true, contact: true, replies, escape: true, reload: true };
}
