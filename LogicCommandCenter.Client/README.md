# Portfolio client

The [React client](../README.md) renders static pages for English, Bulgarian, German, Ukrainian and Russian. A shared shell handles the language, theme, chat and blog routes. Vite reads public `VITE_*` settings from the repository root or the environment.

## Local development

Use Node 22.18 or newer with native TypeScript stripping. From this directory run the following commands.

```sh
npm ci --legacy-peer-deps
npm run dev
```

Set `VITE_API_URL` to your local API for blog and assistant features. The static portfolio can render independently. The Motion guest link defaults to the public app. Set `VITE_MOTION_GUEST_URL` only when testing another workspace.

## Updating content

| Change | Edit |
| --- | --- |
| Identity, section labels and locale-specific résumé locations | [site-copy.ts](src/i18n/site-copy.ts) and [sections.ts](src/i18n/sections.ts) |
| Work and education | [Background guide](src/components/features/background/README.md) |
| Project order, media and links | [projects-data.ts](src/components/features/projects/projects-data.ts) and [localized projects](src/i18n/data/projects.ts) |
| Awards, supporting documents and spotlights | [achievement-data.ts](src/components/features/dashboard/achievement-data.ts) and [localized awards](src/i18n/data/achievements.ts) |
| Résumé | [Template](scripts/cv.html), [localized copy](scripts/cv-copy.mjs) and the shared work history |
| Static page and social metadata | [build-ssg.mjs](scripts/build-ssg.mjs) and [portfolio-metadata.ts](src/lib/portfolio-metadata.ts) |

When changing a résumé, run `npm run cv:build`. It renders all five single-column PDFs, checks for a single A4 page and copies the English PDF to the API knowledge folder. Review the generated files in `artifacts/cv/`. The public `cv.html` endpoint redirects legacy links to the localized PDF. Clients link directly to the PDFs.

## Verification

```sh
npm run typecheck
node scripts/verify-background-data.mjs
node scripts/verify-achievement-data.mjs
node scripts/verify-assistant-actions.mjs
node scripts/verify-mascot-machine.ts
npm run build
```

Use installed Playwright and axe-core for browser and PDF checks. For example, the following installs them in an ignored tools directory and uses the matching Chromium build.

```sh
npm install --prefix artifacts/tools playwright axe-core
export PLAYWRIGHT_MODULE_PATH="$PWD/artifacts/tools/node_modules/playwright"
export AXE_CORE_PATH="$PWD/artifacts/tools/node_modules/axe-core/axe.min.js"
artifacts/tools/node_modules/.bin/playwright install chromium
npm run cv:check
```

You can also set `CHROME_PATH` to a local Chrome executable. Serve the production build with `npx vite preview --host 127.0.0.1 --port 4173` and use a separate shell with the same environment variables. The tests below use that URL unless `BROWSER_BASE_URL` is set.

```sh
node scripts/run-browser-checks.mjs verify-ssg.browser.js verify-react-hydration.browser.js verify-performance.browser.js
node scripts/run-browser-checks.mjs verify-language-switch.browser.js verify-locale-scroll.browser.js verify-scroll-progress.browser.js
node scripts/run-browser-checks.mjs verify-project-gallery.browser.js verify-dotlink.browser.js verify-showcase-modal.browser.js verify-achievements.browser.js
node scripts/run-browser-checks.mjs verify-portfolio-accessibility.browser.js
node scripts/run-browser-checks.mjs $(cd scripts && printf '%s ' verify-blog*.browser.js)
node scripts/verify-assistant-blog.mjs
```

- `verify-recruiter.browser.js` needs a running local API with `Assistant__Enabled=true` and `VITE_ASSISTANT_STREAM_MODE=api`. It sends two sample chat questions to localhost. Contact and publishing checks never send external messages.
- `node scripts/verify-static-delivery.mjs http://localhost:3000` checks the Nginx container, including headers, redirects, PDF page counts, video range requests and missing assets.
- [Mascot playback checks](src/components/mascot/README.md) run with `VITE_APP_ENV=development`. The public site loads the mascot when a visitor opens chat.

Read the [rendering notes](../docs/react-hydration.md) for startup behavior and the [interaction guide](../UX-CONTRACT.md) for the public navigation and project previews.
