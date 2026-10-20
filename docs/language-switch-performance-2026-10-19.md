# Language switching without a document reload

The baseline is `e5e7619` on `dev`. Both language controls and assistant actions
called `location.assign` after updating the React locale. This downloaded another
prerendered document, discarded widget state, and restarted startup animations.
The React route synchronizer also depended on locale changes, allowing the old
pathname to briefly restore the previous language during a Router transition.

React routes now navigate within their existing tree and synchronize preferences
only when the route changes. The static portfolio loads the target language's
existing prerendered document on demand and copies its text and localized
attributes into retained shell nodes. Mounted islands receive the shared locale
event; cold islands receive translated HTML and retain deferred hydration. No
React framework, translation bundle, or extra language document is loaded eagerly.
The active pane, scroll, filters, disclosures, panels, drafts, loaded posts, image,
canvas, navigation, and controls remain. History, canonical URLs, CV links, and
accessible labels follow the language. Older requests cannot overwrite newer
intent. Failed or incompatible documents leave the current page usable with a
localized retry message. Direct URLs and no-JavaScript pages remain prerendered.

## Measurements

Production Vite builds, Lighthouse CLI 13.5.0, Chromium 153.0.8010.12. Three
consecutive cold Lighthouse runs per entry and version; mobile 412 × 823, DPR
1.75, simulated 150 ms RTT, 1,638.4 Kbps, 4× CPU slowdown. Baseline preview used
4173. Another checkout restarted that shared port during browser verification, so
final verification used an isolated preview on 4180 with the same Vite settings.
Its served HTML was checked against this checkout's build. User applications were
left running. All samples, including blocking-time outliers, are retained.

Language-switch measurements use three complete five-language cycles at
390 × 844 and 4× CPU slowdown, with cache disabled and identical read-only API
fixtures. Time includes the automated click, translation/document loading, ready
state, and two animation frames; it is not a field INP measurement.

| Language-switch metric | Before | After |
| --- | --- | --- |
| Median ready time | 1,411.5 ms | 747.1 ms (-47.1%) |
| Ready-time range | 802.9–1,983.4 ms | 565.8–2,121.9 ms |
| Document navigations | 15 / 15 | 0 / 15 |
| Retained hero node | 0 / 15 | 15 / 15 |

Startup results below are **median (minimum–maximum)** across the original three
runs. The root includes its existing language redirect and is kept separate.

| Entry | Metric | Before | After |
| --- | --- | --- | --- |
| `/en/` | Lighthouse | 99 (84–99) | 99 (99–100) |
| `/en/` | FCP, ms | 1,307.7 (1,253.7–1,435.3) | 1,247.8 (1,169.2–1,309.1) |
| `/en/` | LCP, ms | 1,588.3 (1,583.6–1,655.4) | 1,654.4 (1,580.7–1,656.2) |
| `/en/` | Speed Index, ms | 3,035.9 (2,552.0–3,214.8) | 2,484.4 (1,986.5–2,687.4) |
| `/en/` | TBT, ms | 54 (13–575.5) | 4 (0–38) |
| `/en/` | CLS | 0 | 0 |
| `/en/` | Local document TTFB, ms | 14 (11–16) | 12 (10–12) |
| `/en/` | Transferred bytes | 141,136 | 142,190 |
| `/bg/` | Lighthouse | 99 (99–99) | 99 (84–99) |
| `/bg/` | FCP, ms | 1,246.0 (1,172.0–1,269.4) | 1,343.5 (1,201.4–1,761.0) |
| `/bg/` | LCP, ms | 1,812.1 (1,808.7–1,816.1) | 1,804.0 (1,732.1–1,806.7) |
| `/bg/` | Speed Index, ms | 2,407.0 (2,321.2–2,794.6) | 2,690.2 (2,431.3–3,374.2) |
| `/bg/` | TBT, ms | 5 (0–14) | 44 (1–519) |
| `/bg/` | CLS | 0 | 0 |
| `/bg/` | Local document TTFB, ms | 14 (10–17) | 14 (9–15) |
| `/bg/` | Transferred bytes | 162,447 | 163,507 |
| `/` | Lighthouse | 98 (98–98) | 98 (98–99) |
| `/` | FCP, ms | 1,513.9 (1,512.0–1,515.9) | 1,507.0 (1,506.5–1,507.0) |
| `/` | LCP, ms | 2,187.0 (2,113.9–2,190.9) | 2,181.5 (2,107.0–2,182.0) |
| `/` | Speed Index, ms | 2,589.3 (2,416.9–2,797.4) | 2,272.2 (2,182.9–2,577.8) |
| `/` | TBT, ms | 0 (0–0) | 0 (0–9) |
| `/` | CLS | 0 | 0 |
| `/` | Local document TTFB, ms | 11 (10–11) | 11 (10–14) |
| `/` | Transferred bytes | 197,071 | 198,205 |

Median startup scores remain 99/99/98, and CLS stays zero. Initial transfer grows
by about 1.1 KB (0.6–0.7%); no dependency was added. The original samples include a
575.5 ms baseline English blocking spike and a 519 ms final Bulgarian spike.
Individual timings did not all improve: Bulgarian FCP, Speed Index, and TBT were
higher in this three-run series. Overall startup scores and timing bands remain
comparable, but these local samples do not establish universal non-regression or
field INP. Lighthouse flagged a slow host CPU in the baseline English outlier and
the expected root redirect in every root audit.

Because the Bulgarian blocking spike warranted another check, five additional
consecutive final-build audits were run under the same settings. All five scored
99 with zero CLS. Their medians (ranges) were FCP 1,197.9 ms
(1,156.1–1,300.9), LCP 1,804.1 ms (1,729.2–1,807.8), Speed Index 2,190.1 ms
(1,901.5–2,712.5), TBT 10 ms (0–88), and local TTFB 10 ms (9–14). These confirm
the same startup performance band; they supplement the original series above
without replacing or discarding it.

## Verification and evidence

`npm run build` passed, including all five prerendered languages. These production
browser suites passed on the final build:

```text
node scripts/run-browser-checks.mjs verify-language-switch.browser.js verify-ssg.browser.js verify-progressive.browser.js verify-native-motion.browser.js
```

Coverage includes exact localized hero/control/CV copy, cold island hydration,
retained nodes and widget state at 390/1440 px, history, assistant actions, retained
contact drafts, slow/failing requests, retry, out-of-order responses, five-locale
no-JavaScript delivery, OAuth language cycling, blocked storage, deferred map and
CAPTCHA activation, keyboard section navigation, and reduced motion. Mobile and
desktop screenshots were inspected.

TypeScript 5.9.3 comparison against the baseline source found the same 115
diagnostics before and after, with no new file/code/message combinations. The
strict UI source audit reports 55 existing findings, none in the changed source
files; neither check is claimed globally clean.

Ignored local evidence is under `artifacts/performance/ssg/language-before-*`,
`language-after-*`, `language-confirm-bg-*`, and
`artifacts/performance/language-switch/{baseline,final,summary}.json`. Build and
browser logs, the full TypeScript comparison, UI audit, and
`artifacts/language-switch-{390,1440}.png` are also retained locally.

Reproduce with the existing `scripts/audit-mobile.mjs` and new
`scripts/profile-language-switch.mjs`, selecting the preview URL as an argument.
Set `LIGHTHOUSE_CLI`, `PLAYWRIGHT_MODULE_PATH`, and `CHROME_PATH` to installed
tooling; set `BROWSER_BASE_URL` for browser suites. Audits ran sequentially after
builds and browser checks. API fixtures perform no writes. Production deployment,
field performance, and physical-device testing are outside this local validation.
