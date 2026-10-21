# Portfolio startup and accessibility verification — 2026-10-20–21

The production portfolio keeps native document scrolling while reducing connected startup elements to 265. The shared navigation controller preserves section anchors, browser history, heading focus, retained widgets, and continuous document progress. The supplied portrait and the preceding continuous-scrolling changes are included in this branch.

## Implementation

- All non-hero wrappers use `content-visibility:auto` and `contain-intrinsic-size:1px 800px`. The block-size override remembers rendered heights. Navigation measures the wrappers rather than skipped descendants.
- Explicit navigation prepares the intervening static sections and temporarily disables automatic skipping along that path, restoring it on arrival or interruption. This prevents a long native jump from crossing an unprepared viewport between observer deliveries.
- Containment alone left median observed startup blocking above 200ms, so the requested fallback is enabled in generated production documents. Native templates defer non-hero bodies; IntersectionObserver uses `rootMargin:"600px 0px"`. Nearby bodies attach when browsing starts, explicit navigation and keyboard entry attach synchronously, and attached nodes remain connected. Live section headings remain discoverable. No-JavaScript documents expose complete content through noscript fallbacks.
- Static shell icons use HTML spans with deduplicated CSS masks in place of repeated SVG path nodes. Each unique icon has a small image shared across its instances, avoiding SVG shadow-tree style/layout work. React islands keep matching server/client SVG markup. Closed timeline details and unrequested dialogs/drawers do not create detailed DOM trees. The map retains its static preview and starts its interactive engine on focus, sustained hover (500ms), or after 1000ms without scrolling, wheel, or touch-move input. Input cancels pending hover activation; viewport activation checks actual visibility after the quiet period.
- Critical CSS retains the generated theme classes used by prerendered content and native activity states. Activated widgets load their complete stylesheet. Pruning unused theme selectors reduced the vector-mask stylesheet from 181,740 to 179,653 bytes. The final bitmap masks and compositor animation bring it to 190,292 bytes; the DOM reduction is not an HTML/CSS byte-size reduction.
- Passive visibility hydration also waits for 1000ms without scroll/wheel/touch-move input. Prerendered content stays visible and readable throughout a gesture; existing pointer/focus handlers activate widgets on intent. Already hydrated widgets retain their state and update activity from actual visibility. Shared widget styles remain deferred with hydration. A diagnostic trace attributed 3.43s to style recalculation and 1.16s to layout during a throttled scroll workload; starting React and its stylesheet during a gesture moved substantial work into scrolling. Eager stylesheet preparation was rejected because one desktop startup set had median blocking of 290ms.
- The particle mesh paints its initial frame without a continuous animation loop. Pointer interaction starts motion. Scroll/wheel/touch-move input preserves the painted frame and pauses playback until 1000ms without input. Resize redraws static particles, reduced motion never starts playback, and cleanup cancels pending resumption. Visibility remains independent of the navigation highlight.
- Static icon masks are pre-rendered into 31 lossless 96px PNG derivatives (37,971 bytes total) for display sizes up to 24px. Their alpha values preserve the shapes while CSS supplies the theme color. Normal builds use the committed content-hashed assets and fall back to SVG for uncached icon changes. The optional generator uses the existing Playwright/Chrome verification tooling and Pillow already used by portrait preparation; no package dependency was added.
- Lighthouse identified the desktop status dot's animated box-shadow as non-composited. Its static halo now animates with transform and opacity, remaining static under reduced motion.
- Heading targets have stable IDs and `tabindex=-1`. Explicit navigation focuses with `preventScroll:true`; passive scrolling and navbar hover do not move focus. Scroll margins follow the measured navigation dock's bottom edge plus 8px for the focus ring. Focus entering content also clears the header. React hover no longer steals focus when the header moves under a stationary pointer.
- Native scrolling checks reduced motion, cancels pending navigation on new input, and corrects once after scroll end if a deferred intrinsic height changes the destination. Progress remains document scrollTop divided by the available document range, with 160ms smoothing and immediate reduced-motion updates.
- Progress measures its exact range in ResizeObserver after layout and caches it until dimensions change. Responsive CSS supplies the initial header clearance; the controller skips identical inherited-property writes. This removes the startup forced-layout reads identified by Lighthouse.
- Gallery controls have translated names and 44px minimum hit areas. Left/right arrows navigate within the gallery and transfer focus when the focused card becomes inactive. An arrow pressed during the first gallery download is replayed after hydration if focus remains on its original control. Autoplay pauses for hover, keyboard focus, open project details, offscreen visibility, a hidden page, and reduced motion. Selection and hydrated nodes survive section navigation.
- Muted/accent text, selected filters, statuses, and primary actions retain their palette with accessible contrast. Contact status filters use document theme tokens before and after hydration and expose their selected state with `aria-pressed`. Adjacent gallery cards retain full text opacity. Decorative pins/icons no longer create unnamed controls. Control names include their visible labels.

The development React route uses the same navigation, focus, containment, visibility, and progress behavior. Native template packing is a production prerendering optimization. No dependency, backend API, or schema was added; the existing backend portrait URL constant follows the renamed asset.

## Startup measurements

`scripts/measure-startup.mjs` uses three fresh Chrome contexts per viewport, a height of 850px, disabled cache, and CDP CPU slowdown of 4. API reads return deterministic empty fixtures; other origins are blocked. Sampling ends 2.5 seconds after shell readiness. No other build or browser check ran alongside the final measurements. The workstation itself is not an isolated laboratory host.

“Observed blocking” sums long-task duration above 50ms across this window, including work before first paint. It is a startup-blocking proxy, **not Lighthouse TBT**. Values are medians with full ranges in brackets.

| Stage | Width | Observed blocking, ms | LCP, ms | Connected elements | SVG elements including descendants |
| --- | --- | --- | --- | --- | --- |
| Before remediation | 390 | 880 [179–1,045] | 1,468 [904–1,660] | 1,352 | 392 |
| Containment only | 390 | 290 [177–569] | 1,032 [940–1,204] | 1,352 | 392 |
| Final acceptance | 390 | 5 [0–274] | 1,156 [1,136–1,420] | 265 | 24 |
| Before remediation | 1440 | 3,284 [2,482–5,090] | 2,408 [2,200–3,676] | 1,365 | 392 |
| Containment only | 1440 | 1,814 [1,430–2,393] | 1,452 [1,416–1,776] | 1,373 [1,373–1,405] | 392 |
| Final acceptance | 1440 | 24 [0–26] | 1,060 [1,024–1,748] | 265 | 24 |

Connected elements drop by approximately 80%, below the requested approximate 350-element baseline. Counts consistently use `document.getElementsByTagName('*').length`; template descendants and noscript source text are not connected elements. Four section templates remain inert at startup. Serialized HTML still contains complete fallback content.

Chromium's `contentvisibilityautostatechange` events confirm skipped offscreen wrappers: Projects, Vault, and Contact on mobile; Vault and Contact on desktop. Nearby wrappers may fall within Chromium's overscan region while their template bodies remain inert.

Both final medians are below 200ms. The complete mobile samples are 5/0/274ms and desktop samples are 24/0/26ms. The mobile outlier exceeds 200ms, so this is not an all-runs budget pass. Earlier samples are retained and are not substituted for this final set.

A stale design-audit helper from this task had remained running since October 18 and consumed a CPU core. It was stopped before the final acceptance run. Earlier candidates and their timing outliers remain available locally. Other workstation load is uncontrolled; historical comparisons are not interleaved experiments. These measurements do not establish production field INP, real-network performance, process memory use, or a universal no-regression guarantee.

## Lighthouse TBT verification

Lighthouse 13.5.0 used actual DevTools CPU throttling at 4× and fresh headless Chrome processes with GPU disabled. Mobile uses the default 412×823 emulation/network preset; desktop uses its 1350×940 preset and desktop network settings, also with 4× CPU slowdown. The local blog API was unavailable; these audits use actual preview networking, not the deterministic fixtures above.

The reference runs additionally restrict only each newly launched benchmark Chrome process and its descendants to processor affinity mask 15 (logical processors 0–3). This is an explicit reference condition on a hybrid i5-1235U workstation, not a claim about which processors are performance cores. User processes and normal builds are unaffected. Per-run condition files record the affected process IDs. Affinity-restricted results must not be substituted for unrestricted results or treated as a controlled before/after improvement.

| Reference preset | TBT samples, ms | Median TBT, ms | Median LCP, ms | CLS samples | Performance scores |
| --- | --- | --- | --- | --- | --- |
| Mobile | 3.5 / 15.6 / 0 | 3.5 | 1,592 | 0 / 0 / 0 | 99 / 99 / 99 |
| Desktop | 0 / 297.0 / 14.8 | 14.8 | 1,049 | 0 / 0.0419 / 0.0203 | 97 / 86 / 98 |

Both reference medians meet 200ms; the desktop outlier does not. Earlier unrestricted desktop diagnostics reached TBT 1,321.5ms and LCP 2,088ms (`lighthouse-compositor-desktop-1.json`), and other exploratory audits failed to establish a CPU idle period. Failed audits are not zero-TBT passes. This evidence does not establish that every unrestricted cold start meets budget.

Earlier traces attributed approximately 180–203ms of forced style/layout to the progress range read. Moving range measurement after layout, matching initial responsive header clearance, and skipping identical inherited-property writes removed the corresponding forced-reflow entries. The final reference audits report no non-composited animations after replacing the status dot's animated box-shadow with transform/opacity. Native layout and host scheduling still contribute variable blocking.

## Scrolling performance cross-check

The five-run workload uses actual CDP 4× CPU slowdown: sixteen 350px wheel packets down and sixteen up, with 65ms between packets. API/external-origin fixtures match the earlier report. This compares the preceding continuous-scrolling release (`after-release.json`, October 19) with `delivery-final.json` (October 21); it is not an interleaved experiment on an isolated host. Values are medians with complete ranges.

| Width | Metric | Previous continuous scrolling | Current release |
| --- | --- | --- | --- |
| 390 | Scrolling main-thread work, ms | 8,159 [6,414–8,336] | 3,757 [3,390–4,113] |
| 390 | Main-thread rAF gap p95, ms | 283.4 [250–383.5] | 83.4 [66.7–133.1] |
| 390 | Gaps above 34ms, % | 56.25 [45.79–57.58] | 21.71 [19.85–27.50] |
| 1440 | Scrolling main-thread work, ms | 6,129 [5,602–7,280] | 3,468 [3,216–4,160] |
| 1440 | Main-thread rAF gap p95, ms | 200 [183.3–250] | 83.4 [83.1–100] |
| 1440 | Gaps above 34ms, % | 60.20 [57.84–65.31] | 24.41 [21.43–25.00] |

Median scrolling main-thread work is 53.9% lower on mobile and 43.4% lower on desktop than the historical comparison. These rAF gaps measure throttled main-thread callbacks, not compositor-presented frame rates. Sampled post-scroll heap medians are 1.63MiB mobile and 2.31MiB desktop (previously 7.27MiB and 9.98MiB). These include uncollected allocations, not retained-heap or process-memory measurements.

Startup CLS in this workload has median 0.0036 [0–0.2512] on mobile and 0.0193 [0–0.0427] on desktop. Two mobile runs reached 0.2512, exceeding the 0.1 good-CLS threshold. Five separate diagnostic cold starts recorded no 0.2512 shift (four had no shifts; one recorded a 0.0036 shift on a decorative hero glow), so that probe did not identify the outlier source; it does not replace the workload outliers. The layout-stability target is therefore not met in every run, and an across-the-board no-regression claim is not supported.

The final input delay applies only to passive interactive activation; readable prerendered content remains present while scrolling. Exploratory profiles before this quiet-period behavior are retained, including slower desktop sets. They are not substituted for the final five-run measurements. The later first-arrow replay fix waits one paint after gallery hydration and does not execute during these startup/scroll workloads.

## Functional and accessibility checks

All focused browser scripts passed against the production preview:

| Check | Verified behavior |
| --- | --- |
| `verify-portfolio-accessibility.browser.js` | Zero axe WCAG A/AA violations across five sections in English, two themes, and 1440/390px viewports (20 section states plus four whole-document scans). Heading focus clears the dock; gallery targets have names and 44px dimensions. Forward Tab visits About → Background → Projects → Vault → Contact, checking every focused section control for visibility and header occlusion. |
| `verify-scroll-progress.browser.js` | Continuous boundary advancement, reverse movement, completion, content/viewport range changes, clicks, keyboard activation, rapid navigation, interruption, direct anchors, history, assistant actions, reduced motion, preserved heading focus on navbar hover, and article progress at 1440/768/600/390/320px. Also passed on the development route. |
| `verify-project-gallery.browser.js` | Next/previous, arrows from controls and focused cards, accessible focus transfer, dots, retained selection/nodes, hover/focus pause, autoplay resumption, and offscreen pause at 1440/390px. |
| `verify-gallery-hydration-keyboard.browser.js` | First arrow replay and active-card focus with the project module download deliberately delayed. |
| `verify-progressive.browser.js` | Deferred section attachment, node preservation through hydration, independent islands, keyboard navigation, map activation, and intent-only CAPTCHA. |
| `verify-ssg.browser.js` | All five locales readable without JavaScript, native anchors, locale hydration, preferences, blocked storage, early controls, OAuth cleanup, and SPA fallback. |
| `verify-startup-theme.browser.js` | Correct initial ink, retained headings, and visibility before hydration in all five locales and both themes. |
| `verify-portfolio-links.browser.js` | Localized islands and project/issue/search deep links without hydration warnings. |
| `verify-portfolio-ui.browser.js` | Compact activity loading/empty/error/content states, system theme, and native wheel scrolling. |
| `verify-native-motion.browser.js` | Navigation highlight, controls, footer words, filtering, particle resize, static startup, pointer playback, scroll pause/resumption, cleanup, reduced motion, and reduced-motion initial hydration in all locales. |
| `verify-motion-playback.browser.js` | Painted content during transitions, rapid reversal, real wheel interruption, reduced motion, and delayed map return without remounting. |
| `verify-performance.browser.js` | No section-loading skeletons, compact activity geometry, responsive portrait hints, deferred widgets, status reopening, intent-only CAPTCHA, and narrow layouts. |
| `verify-background-data.mjs` | Background data checks in all five locales. |
| `verify-background.browser.js` | Disclosure interaction and keyboard state, filters, chronology, 40 locale/theme/layout combinations, reduced motion, 200% equivalent viewport, long histories, and empty content on the development route. |

Desktop/mobile screenshots in both themes were inspected for the portrait, icons, gallery controls, contrast, and layout. The scoped design detector reports one existing `max-width` animation warning on wordmark expansion; this runs after interaction and was retained to preserve navigation behavior.

These checks cover automated WCAG rules, DOM focus, and browser keyboard behavior. They are not an exhaustive WCAG certification or a manual screen-reader/assistive-technology audit. Project/issue backend writes and production deployment were not performed.

## Build and typecheck

- `npm run build` passes and generates all five localized production documents. Existing Sass/SignalR annotation warnings remain.
- TypeScript 5.9.3 `tsc -b --force --pretty false` reports 88 existing diagnostics versus 90 in committed HEAD and 89 in the initial working tree, with **zero new diagnostics** after normalizing line/column movement. A separate HEAD source snapshot used the same compiler and dependencies. The gallery timer error and the retired navigation hook's type-import error are resolved. The repository-wide typecheck still exits nonzero; existing Primer exports, implicit-any events, unused declarations, and other unrelated diagnostics are not represented as passing.
- `git diff --check` passes.
- The served English production HTML matches `dist/en/index.html`, SHA-256 `af7b3034fe21221dc570cbc34acb1b24957f974aad107bea596c336cd25739aa`.

## Reproduction and evidence

From `LogicCommandCenter.Client`, use the existing preview on port 4173 and development route on port 5173. Set `PLAYWRIGHT_MODULE_PATH`, `CHROME_PATH`, and `AXE_CORE_PATH` to installed verification tools; none is shipped to visitors.

```powershell
npm run build
node scripts/measure-startup.mjs delivery-final http://127.0.0.1:4173
node scripts/measure-portfolio-scroll.mjs delivery-final http://127.0.0.1:4173
node scripts/run-browser-checks.mjs verify-portfolio-accessibility.browser.js verify-scroll-progress.browser.js verify-project-gallery.browser.js verify-gallery-hydration-keyboard.browser.js verify-progressive.browser.js verify-ssg.browser.js verify-startup-theme.browser.js verify-portfolio-links.browser.js verify-portfolio-ui.browser.js verify-native-motion.browser.js verify-motion-playback.browser.js verify-performance.browser.js
node scripts/verify-background-data.mjs
# Set LIGHTHOUSE_CLI_PATH to the installed Lighthouse CLI.
$env:BROWSER_CPU_AFFINITY='15'
node scripts/measure-reference-lighthouse.mjs reference-final http://127.0.0.1:4173
# Omit BROWSER_CPU_AFFINITY for a separate unrestricted audit.
$env:BROWSER_BASE_URL='http://127.0.0.1:5173'
node scripts/run-browser-checks.mjs verify-scroll-progress.browser.js verify-background.browser.js
```

Local raw artifacts live under ignored `artifacts/startup-accessibility/`: `before.json`, `containment.json`, `delivery-final.json`, `reference-final-{mobile,desktop}-{1,2,3}.json`, matching `-conditions.json` files, earlier unrestricted Lighthouse reports, and screenshots. Scrolling profiles are `artifacts/performance/continuous-scroll/{after-release,delivery-final}.json`. `artifacts/startup-cls-diagnosis.json` records the separate layout-shift probe. Companion logs record builds, focused browser suites, the design detector, and baseline/final typechecks. Exploratory runs remain available and are not presented as final measurements.

To prepare changed icons, first build to emit uncached vector masks, run `node scripts/prepare-portfolio-icons.mjs` using the existing Playwright/Chrome and Pillow installations, then rebuild. Normal builds use the committed PNGs and require none of those optional generation tools.

References: [MDN content-visibility](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/content-visibility), [W3C focus not obscured](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum), and [W3C target size minimum](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum). Gallery controls use the requested 44px target, exceeding the AA minimum target dimension.
