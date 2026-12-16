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
  const pronunciation = page.locator('.pronunciation audio');
  assert(await pronunciation.evaluate(clip => clip.readyState === 0), 'No audio download before activation');
  await guide.click();
  await page.waitForFunction(() => document.querySelector('.pronunciation audio').currentTime > 0);
  await page.locator('#pronunciation-guide').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('#pronunciation-guide').waitFor({ state: 'hidden' });

  assert(await pronunciation.evaluate(clip => clip.paused), 'Escape stops the pronunciation');
  await guide.press('Enter');
  await page.waitForFunction(() => document.querySelector('.pronunciation audio').ended);
  await page.locator('.pronunciation button[aria-pressed=false]').waitFor();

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
  const opaque = await chat.locator('[data-mascot-chat]').evaluate(element => {
    const swatch = document.createElement('span');
    swatch.style.backgroundColor = 'var(--portfolio-page-bg)';
    element.append(swatch);
    const matches = getComputedStyle(swatch).backgroundColor === getComputedStyle(element).backgroundColor;
    swatch.remove();
    return matches;
  });
  assert(opaque, 'Page text must stay hidden behind the assistant even without backdrop blur');
  for (const [question, answer] of [
    ['What is your expected salary range?', 'market-aligned compensation'],
    ['How do I pronounce your name?', 'vee-nee-CHEN-koh'],
  ]) {
    await chat.locator('textarea').fill(question);
    await chat.locator('textarea').press('Enter');
    await chat.getByText(answer, { exact: false }).first().waitFor();
  }
  assert(replies === 2, 'Both responses came from the local API');
  await chat.locator('textarea').fill('Short screen check');
  for (const selector of ['[data-chat-role=user]', '[type=submit]']) {
    const readable = await chat.locator(selector).first().evaluate(element => {
      const { color, backgroundColor } = getComputedStyle(element);
      return backgroundColor !== 'rgba(0, 0, 0, 0)' && backgroundColor !== color;
    });
    assert(readable, 'Chat needs a visible fill behind the message and send icon');
  }
  const overlay = page.locator('[data-mascot-overlay]');
  for (const [width, height] of [[1440, 720], [320, 568], [390, 667], [844, 390], [390, 844], [1440, 1000]]) {
    await page.setViewportSize({ width, height });
    const compact = width < 768 || height < 760;
    await overlay.waitFor({ state: compact ? 'detached' : 'attached' });
    await chat.locator('[data-chat-header] [data-chat-avatar]').waitFor({ state: compact ? 'visible' : 'detached' });
    await page.waitForFunction(() => {
      const log = document.querySelector('#assistant-panel [role=log]');
      return log.scrollHeight - log.clientHeight - log.scrollTop <= 4;
    });
    const visible = await chat.evaluate(panel => {
      const box = panel.getBoundingClientRect();
      const header = document.querySelector('.portfolio-navigation-dock').getBoundingClientRect();
      const log = panel.querySelector('[role=log]');
      return box.top >= header.bottom && box.bottom <= innerHeight && log.clientHeight >= 75 &&
        log.scrollWidth <= log.clientWidth + 1 && panel.scrollWidth <= panel.clientWidth + 1;
    });
    assert(visible, 'Chat clipped at ' + width + ' × ' + height);
    if (width === 390 && height === 844) {
      // Simulate keyboards that only shrink or pan the visual viewport.
      for (const [available, offset] of [[510, 0], [385, 35], [280, 0]]) {
        await page.evaluate(([height, offsetTop]) => {
          Object.defineProperties(visualViewport, {
            height: { value: height, configurable: true },
            offsetTop: { value: offsetTop, configurable: true },
          });
          visualViewport.dispatchEvent(new Event('resize'));
        }, [available, offset]);
        await page.waitForFunction(() => {
          const panel = document.querySelector('#assistant-panel');
          const bounds = panel.getBoundingClientRect();
          const log = panel.querySelector('[role=log]');
          const send = panel.querySelector('[type=submit]').getBoundingClientRect();
          const input = panel.querySelector('textarea').getBoundingClientRect();
          return bounds.top >= visualViewport.offsetTop && bounds.bottom <= visualViewport.height + visualViewport.offsetTop &&
            send.bottom <= bounds.bottom && input.bottom <= bounds.bottom && input.width > 100 && log.clientHeight >= 72 &&
            log.scrollHeight - log.clientHeight - log.scrollTop <= 4;
        });
      }
      await page.evaluate(() => {
        delete visualViewport.height;
        delete visualViewport.offsetTop;
        visualViewport.dispatchEvent(new Event('resize'));
      });
    }
  }
  await page.keyboard.press('Escape');
  await chat.waitFor({ state: 'hidden' });
  assert(await toggle.evaluate(el => el === document.activeElement), 'Return keyboard focus to chat opener');
  await toggle.click();
  await chat.waitFor();
  await page.setViewportSize({ width: 390, height: 667 });
  const menu = page.locator('.navigation-toggle');
  await menu.click();
  await chat.waitFor({ state: 'hidden' });
  const links = page.locator('#section-links a');
  const usable = await links.evaluateAll(items => items.filter(item => {
    const box = item.getBoundingClientRect();
    return document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)?.closest('a') === item;
  }).length);
  assert(usable === 6, 'The mobile menu must expose every link after closing chat');
  await page.locator('#section-links [href="#background"]').click();
  await page.waitForSelector('#background-heading:focus');
  await toggle.click();
  assert(await chat.locator('textarea').inputValue() === 'Short screen check', 'Menu preserves the draft');
  await page.setViewportSize({ width: 1440, height: 1000 });
  await jump('projects');
  await chat.waitFor({ state: 'hidden' });
  await toggle.click();
  await chat.waitFor();
  await page.reload();
  await page.waitForSelector('html[data-hydrated=true]');
  assert(await toggle.getAttribute('aria-expanded') === 'false' && !await chat.isVisible(), 'Reload starts with chat closed');
  assert(!errors.length, errors.join('\n'));
  return { tech, work: 5, education: 2, navigation: true, contact: true, replies, escape: true, reload: true };
}
