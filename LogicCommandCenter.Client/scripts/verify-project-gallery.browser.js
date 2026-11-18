// Keep the project gallery's own Embla navigation and visibility-based autoplay.
async (page, { baseURL = 'http://127.0.0.1:4173' } = {}) => {
  const assert = (value, message) => { if (!value) throw new Error(message); };
  const results = [];
  for (const width of [1440, 390]) {
    const context = await page.context().browser().newContext({ viewport: { width, height: 900 } });
    const target = await context.newPage();
    await target.route('**/api/**', route => route.fulfill({ json: [] }));
    await target.route('**/hubs/**', route => route.abort());
    const errors = [];
    target.on('pageerror', error => errors.push(error.message));
    try {
      await target.goto(`${baseURL}/en/`);
      const navigate = async id => {
        await target.locator(`#section-toc-${id}`).click();
        await target.waitForFunction(id => id === 'about' ? scrollY < 2 : (() => { const h = document.querySelector('[data-section-id="' + id + '"] [data-section-heading]'); return h && Math.abs(h.getBoundingClientRect().top - parseFloat(getComputedStyle(h).scrollMarginTop)) < 6; })(), id, { timeout: 10000 }).catch(async () => {
          throw new Error(JSON.stringify(await target.evaluate(id => {
            const h = document.querySelector('[data-section-id="' + id + '"] [data-section-heading]');
            return { id, width: innerWidth, y: scrollY, top: h.getBoundingClientRect().top, margin: getComputedStyle(h).scrollMarginTop, active: document.activeElement.id, height: document.documentElement.scrollHeight };
          }, id)));
        });
      };
      await navigate('projects');
      const gallery = target.locator('.project-gallery');
      await gallery.waitFor();
      await target.waitForFunction(() => document.querySelector('.project-gallery-track')?.style.transform);
      const toggle = gallery.locator('button[aria-pressed]');
      if (await toggle.getAttribute('aria-pressed') === 'true') await toggle.click();
      const selected = () => gallery.locator('.project-gallery-dot').evaluateAll(dots => dots.findIndex(dot => dot.hasAttribute('aria-current')));
      const initial = await selected();
      const assertPreview = async () => {
        const activeTitle = await gallery.locator('.embla__slide[aria-hidden="false"] h3').innerText();
        await target.waitForFunction(title => document.querySelector('.project-preview-description h3')?.textContent === title,
          activeTitle);
        await target.waitForTimeout(350);
        const preview = gallery.locator('.project-preview');
        const activeId = await preview.getAttribute('data-active-project');
        assert(await preview.locator('.project-image-stack-card').first().getAttribute('data-project-image') === activeId,
          'The front image follows the active carousel project.');
        assert(await preview.locator('.project-image-stack-card').count() === 3, 'Three images stay stacked at rest.');
        assert(await preview.locator('img').first().evaluate(img => img.complete && img.naturalWidth > 0),
          'The active project screenshot loads.');
        assert(await preview.locator('.project-image-stack-card h3, .project-image-stack-card p').count() === 0,
          'Text stays outside the image stack.');
        const carouselBox = await gallery.locator('.project-gallery-carousel').boundingBox();
        const previewBox = await preview.boundingBox();
        assert(width >= 1024 ? previewBox.x > carouselBox.x + carouselBox.width : previewBox.y > carouselBox.y,
          'The preview sits beside the carousel on desktop and below it on mobile.');
        assert(await target.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'No horizontal overflow.');
      };
      await assertPreview();
      await gallery.locator('button:has(.lucide-chevron-right)').click();
      await target.waitForFunction(initial => [...document.querySelectorAll('.project-gallery .project-gallery-dot')].findIndex(dot => dot.hasAttribute('aria-current')) !== initial, initial);
      await target.keyboard.press('ArrowLeft');
      assert(await selected() === initial, 'Left arrow selects the previous project.');
      await target.keyboard.press('ArrowRight');
      assert(await selected() !== initial, 'Right arrow selects the next project.');
      await gallery.locator('button:has(.lucide-chevron-left)').click();
      assert(await selected() === initial, 'Previous returns to the original project.');
      await gallery.locator('.project-gallery-dot').nth(2).click();
      assert(await selected() === 2, 'Gallery dots select a project.');
      await assertPreview();
      await gallery.locator('.embla__slide[tabindex="0"]').focus();
      await target.keyboard.press('ArrowRight');
      await target.waitForFunction(() => document.activeElement.matches('.embla__slide[tabindex="0"][aria-hidden="false"]'));
      assert(await selected() === 3, 'Card arrow navigation transfers focus to the newly exposed card.');
      await target.keyboard.press('ArrowLeft');
      await target.waitForFunction(() => document.activeElement.matches('.embla__slide[tabindex="0"][aria-hidden="false"]'));
      assert(await selected() === 2, 'Reverse card navigation retains accessible focus.');
      await assertPreview();
      await gallery.locator('.project-preview-image-button').focus();
      await target.keyboard.press('Enter');
      await target.locator('[data-exploration-blocking]').waitFor();
      await target.keyboard.press('Escape');
      await target.locator('[data-exploration-blocking]').waitFor({ state: 'hidden' });
      assert(await gallery.locator('.project-preview-image-button').evaluate(node => node === document.activeElement),
        'Closing project details restores focus to the preview.');
      await target.emulateMedia({ reducedMotion: 'reduce' });
      await gallery.locator('.project-gallery-dot').nth(3).click();
      await assertPreview();
      await gallery.locator('.project-gallery-dot').nth(2).click();
      await target.emulateMedia({ reducedMotion: 'no-preference' });
      await gallery.evaluate(node => { window.__galleryNode = node.firstElementChild; });
      await navigate('contact'); await navigate('projects');
      assert(await selected() === 2 && await gallery.evaluate(node => node.firstElementChild === window.__galleryNode), 'Scrolling away retains gallery selection and nodes.');
      await toggle.click();
      const heldIndex = await selected();
      await target.waitForTimeout(5500);
      assert(await selected() === heldIndex, 'Keyboard focus must pause autoplay.');
      await target.locator('#projects-heading').focus();
      await target.waitForTimeout(5500);
      assert(await selected() === heldIndex, 'Pointer hover must pause autoplay independently of focus.');
      await target.mouse.move(0, 0);
      await target.waitForFunction(() => !document.querySelectorAll('.project-gallery .project-gallery-dot')[2].hasAttribute('aria-current'), null, { timeout: 8000 });
      await navigate('about');
      const pausedIndex = await selected();
      await target.waitForTimeout(5500);
      assert(await selected() === pausedIndex, 'Autoplay pauses when the gallery leaves the viewport.');
      await navigate('projects');
      await target.waitForFunction(index => [...document.querySelectorAll('.project-gallery .project-gallery-dot')].findIndex(dot => dot.hasAttribute('aria-current')) !== index, pausedIndex, { timeout: 8000 });
      assert(errors.length === 0, JSON.stringify(errors));
      results.push({ width, nextPrevious: true, arrowKeys: true, dots: true, retainedState: true, autoplayVisibility: true, pauseOnHoverAndFocus: true });
    } finally { await context.close(); }
  }
  return results;
}
