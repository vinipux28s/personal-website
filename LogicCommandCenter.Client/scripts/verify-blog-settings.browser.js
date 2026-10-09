// Run with Playwright browser_run_code_unsafe(filename). Blog APIs are mocked; no posts are sent.
async (page) => {
  const assert = (value, message) => { if (!value) throw new Error(message); };
  const makePost = (id, title, publishedAt, status = 'Published') => ({
    id, slug:id, title, publishedAt, status, excerpt:'A practical note from the project.', contentMarkdown:'## Section\n\nAn article.',
    imageUrls:[], tags:['.NET'], readingTimeMinutes:3, author:{id:'author',name:'Test author'},
    linkedInCopy:'LinkedIn copy', xCopy:'X copy', reactions:[], comments:[], reactionCount:0, commentCount:0,
    socialMetrics:[{platform:'LinkedIn',externalUrl:'https://www.linkedin.com/posts/example',reactionCount:12,commentCount:1,repostCount:null,lastSyncedAt:'2026-10-09T08:00:00Z'}],
  });
  const posts = [makePost('older','Older published article','2026-10-01T08:00:00Z'), makePost('latest','Latest published article','2026-10-09T08:00:00Z'), makePost('draft','Unpublished draft','2026-10-10T08:00:00Z','Draft')];
  const handler = async route => {
    const url = new URL(route.request().url());
    if (!url.pathname.startsWith('/api/')) return route.fallback();
    if (url.pathname === '/api/auth/me') return route.fulfill({json:{id:'author',name:'Test author',isAdmin:true}});
    if (!url.pathname.startsWith('/api/blog/posts')) return route.continue();
    if (route.request().method() !== 'GET') return route.fulfill({status:400,json:{message:'No writes in this check'}});
    if (url.pathname === '/api/blog/posts') {
      const search = url.searchParams.get('search')?.toLowerCase();
      return route.fulfill({json:posts.filter(post => !search || post.title.toLowerCase().includes(search))});
    }
    const id = url.pathname.split('/').at(-1);
    return route.fulfill({json:posts.find(post => post.id === id) ?? posts[1]});
  };
  await page.addInitScript(() => { localStorage.setItem('auth_token','test-admin-token'); localStorage.setItem('lcc-locale','en'); localStorage.setItem('lcc-theme-mode','dark'); });
  await page.route('**/api/**', handler);
  try {
    await page.setViewportSize({width:1440,height:1000});
    await page.emulateMedia({colorScheme:'light'});
    await page.goto('http://localhost:5173/blog');
    await page.getByRole('heading',{level:1,name:'Blog',exact:true}).waitFor();
    await page.locator('.blog-featured-card').waitFor();
    assert(await page.locator('.blog-featured-card a.blog-post-link').getAttribute('href') === '/blog/latest','Landing should feature the newest published post, never an unpublished draft.');
    assert(await page.locator('.blog-post-list .blog-post-entry').count() === 3,'The list should retain all admin-visible posts.');
    assert(await page.locator('.blog-index-page a[href*="linkedin"], .blog-index-page a[href*="x.com"]').count() === 0,'Social banners must not appear in the blog index.');
    const dock = page.locator('[data-site-controls]');
    await dock.locator('button[aria-expanded]').click();
    const themeButton = dock.locator('button').filter({has:page.locator('svg.lucide-moon, svg.lucide-sun, svg.lucide-monitor')});
    await themeButton.click();
    await page.waitForFunction(() => document.documentElement.dataset.theme === 'light' && localStorage.getItem('lcc-theme-mode') === 'system');
    await page.emulateMedia({colorScheme:'dark'});
    await page.waitForFunction(() => document.querySelector('.blog-shell').dataset.theme === 'dark');
    await themeButton.click();
    await page.waitForFunction(() => document.querySelector('.blog-shell').dataset.theme === 'light' && localStorage.getItem('lcc-theme-mode') === 'light');
    const languageButton = dock.locator('button').filter({has:page.locator('svg.lucide-globe')});
    const languages = [['bg','Блог','Всички статии'],['de','Blog','Alle Artikel'],['uk','Блог','Усі статті'],['ru','Блог','Все статьи'],['en','Blog','All posts']];
    for (const [locale, title, listTitle] of languages) {
      await languageButton.click();
      await page.waitForFunction(locale => document.documentElement.lang === locale, locale);
      await page.getByRole('heading',{level:1,name:title,exact:true}).waitFor();
      await page.getByRole('heading',{level:2,name:listTitle,exact:true}).waitFor();
    }
    await languageButton.click();
    await page.getByRole('link',{name:'Редактор',exact:true}).click();
    await page.getByRole('heading',{name:'Нова статия',exact:true}).waitFor();
    await page.getByRole('button',{name:'Пиши',exact:true}).waitFor();
    await page.getByRole('button',{name:'Преглед',exact:true}).waitFor();
    await page.getByRole('button',{name:'Удебелен (Ctrl+B)',exact:true}).waitFor();
    assert(await dock.locator('button[aria-expanded]').getAttribute('aria-expanded') === 'true','Toolbar expansion should survive navigation to the editor.');
    assert(await page.locator('.blog-shell').getAttribute('data-theme') === 'light','The editor should share the selected theme.');
    const panel = await page.locator('.blog-publish-panel').boundingBox();
    const editor = await page.getByPlaceholder('Заглавие на статията').boundingBox();
    assert(panel.x > editor.x + editor.width,'Desktop publishing should sit to the right of the article fields.');
    for (const width of [390,320]) {
      await page.setViewportSize({width,height:1000});
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),`Editor should fit ${width}px screens.`);
      assert(await page.locator('.blog-publish-panel').evaluate(node => node.getBoundingClientRect().top < document.querySelector('.blog-editor-layout > div').getBoundingClientRect().top),'On mobile publishing should remain accessible above the article fields.');
    }
    await page.getByRole('link',{name:'Портфолио',exact:true}).click();
    await page.getByRole('link',{name:'Blog',exact:true}).click();
    await page.getByRole('heading',{level:1,name:'Блог',exact:true}).waitFor();
    assert(await dock.locator('button[aria-expanded]').getAttribute('aria-expanded') === 'true','Main-site navigation should retain the same toolbar instance.');
    await page.locator('.blog-featured-card .blog-post-link').click();
    await page.getByRole('navigation',{name:'Съдържание',exact:true}).waitFor();
    await page.getByRole('heading',{name:'Коментари',exact:true}).waitFor();
    await page.getByRole('button',{name:'Копирай връзката',exact:true}).first().waitFor();
    assert(await page.locator('.blog-shell').getAttribute('data-theme') === 'light','Article pages should retain the shared theme.');
    await page.getByRole('link',{name:'Начало на блога',exact:true}).click();
    await page.setViewportSize({width:1440,height:1000});
    await languageButton.click(); // German
    await languageButton.click(); // Ukrainian
    await languageButton.click(); // Russian
    await languageButton.click(); // English
    await page.getByRole('textbox',{name:'Search articles',exact:true}).fill('older');
    await page.waitForFunction(() => document.querySelectorAll('.blog-post-entry').length === 1);
    assert(await page.locator('.blog-landing').count() === 0,'Filtered results should avoid repeating the landing hero.');
    await page.getByRole('button',{name:'Clear search',exact:true}).click();
    await page.locator('.blog-featured-card').waitFor();
    return 'Passed: published-post landing, compact list without social banners, shared toolbar across main/blog/editor/article, five locales, localized reading controls, theme persistence, OS theme changes, right publishing column, mobile layout, and search.';
  } finally { await page.unroute('**/api/**',handler); }
}
