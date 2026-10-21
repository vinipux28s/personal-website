# Continuous portfolio scrolling validation - 2026-10-19

This is the historical scrolling comparison. The subsequent [startup and accessibility remediation](portfolio-startup-accessibility-2026-10-20.md) changes the deferred DOM strategy and records current startup measurements and validation.

The version measured here uses one native document scroller in both the static production shell and React route. The project gallery retains its carousel. In this earlier version, section markup stays connected, widget hydration remains deferred, and layout/style containment limits repeated layout without size estimates or paint clipping.

## Performance comparison

Five cold-context runs per viewport and revision in local Chrome, four-times CPU slowdown, cache disabled, 850px viewport height. API reads return deterministic empty fixtures; other origins are blocked. Startup is sampled through 2.5 seconds after shell readiness. The scrolling workload sends sixteen 350px wheel packets down and sixteen up. Our other browser checks did not run concurrently with measurement. The workstation itself was not an isolated laboratory host.

Values below compare `before.json` with the retained `after-release.json` build. They are medians, with the complete five-run range in brackets. Negative percentage changes mean lower cost. Startup blocking is the sum of observed long-task duration above 50ms; it is an instrumentation proxy, not Lighthouse TBT. Results are mixed: the no-regression performance target is not established across every measured metric.

| Viewport | Metric | Before | After | Median change |
| --- | --- | --- | --- | --- |
| 390px | LCP, ms | 1,580.0 [1,480.0-2,996.0] | 1,332.0 [920.0-2,144.0] | -15.7% |
| 390px | Observed startup blocking, ms | 408.0 [201.0-1,506.0] | 545.0 [262.0-926.0] | 33.6% |
| 390px | Scrolling main-thread work, ms | 9,325.8 [8,920.7-10,032.5] | 8,159.0 [6,414.1-8,336.5] | -12.5% |
| 390px | Startup JavaScript at 2.5s, encoded bytes | 13,120.0 [13,120.0-13,120.0] | 13,117.0 [13,117.0-13,117.0] | -0.0% |
| 390px | Main-thread rAF callback gap p95, ms | 400.0 [333.3-583.5] | 283.4 [250.0-383.5] | -29.2% |
| 1440px | LCP, ms | 1,816.0 [908.0-2,332.0] | 1,560.0 [1,172.0-2,908.0] | -14.1% |
| 1440px | Observed startup blocking, ms | 1,442.0 [1,334.0-2,331.0] | 2,119.0 [1,936.0-3,583.0] | 46.9% |
| 1440px | Scrolling main-thread work, ms | 11,742.9 [9,643.5-14,228.6] | 6,129.2 [5,601.9-7,280.0] | -47.8% |
| 1440px | Startup JavaScript at 2.5s, encoded bytes | 120,500.0 [120,500.0-166,936.0] | 167,302.0 [120,848.0-167,302.0] | 38.8% |
| 1440px | Main-thread rAF callback gap p95, ms | 400.1 [183.3-683.3] | 200.0 [183.3-250.0] | -50.0% |

The final LCP median changed by -15.7% on mobile and -14.1% on desktop; scrolling main-thread work changed by -12.5% and -47.8%. Observed startup blocking increased by 33.6% and 46.9%. Layout/style containment and fewer redundant startup attribute writes limit repeated rendering work.

The JavaScript column measures completed transfers at a fixed sampling point, rather than total eventual bundle size. Deferred map imports completed within that window in some baseline runs and outside it in others (desktop baseline: 120,500-166,936 bytes). Changes in that column cannot alone establish a change in total downloaded code; no dependency was added.

## Additional observations and limits

| Viewport | Observation | Before median | After median |
| --- | --- | --- | --- |
| 390px | Main-thread callback gaps above 34ms, % | 21.29 | 56.25 |
| 390px | Sampled JS heap after scrolling, MiB | 4.84 | 7.27 |
| 390px | Connected DOM nodes at startup | 327.00 | 1352.00 |
| 1440px | Main-thread callback gaps above 34ms, % | 32.30 | 60.20 |
| 1440px | Sampled JS heap after scrolling, MiB | 6.53 | 9.98 |
| 1440px | Connected DOM nodes at startup | 347.00 | 1373.00 |

These rAF samples describe the throttled main thread; they do not measure compositor-presented frames. Heap snapshots include uncollected allocations, and the connected DOM is intentionally larger because every section remains readable. No forced-GC retained-heap or whole-process RAM comparison was performed. Higher callback-gap share, heap use, or startup blocking in these samples must not be described as improvements. This report does not establish a blanket no-regression result or production field INP/network performance.

## Functional verification

- Production build: `npm run build`; five localized static documents and SPA fallback generated.
- Shared scroll contract passed at 1440px, 390px, and 320px in development and production: section boundaries, intermediate native motion, reverse scrolling, history, keyboard, assistant navigation, resizing/content range, reduced motion, and article progress.
- Static delivery/browser checks passed for all five languages with JavaScript disabled, retained nodes through hydration, preferences, blocked storage, early controls, OAuth cleanup, and locale switching.
- Project and issue modal/search deep links passed without hydration errors.
- Startup theme checks passed in light/dark across all five locales.
- Native motion checks passed: navigation highlight, controls, footer words, achievement filtering, particle resizing, and reduced-motion locale hydration.
- Final playback checks passed at 1440px and 390px: continuous painted content, rapid reversal, real wheel interruption followed by navigation, reduced motion, and returning to a delayed map without remounting it.
- Project gallery checks passed at 1440px and 390px: next/previous controls, direct slide selection, retained selection/nodes across section navigation, and autoplay pausing offscreen and resuming on return.
- Deferred startup React/Leaflet/CAPTCHA checks passed; first form intent loads CAPTCHA once.
- Final performance behavior check passed: intrinsic activity sizing, responsive portrait hints, map activation, status reopening, intent-only CAPTCHA, and 320px/390px/1440px overflow checks.
- `git diff --check` passed.

Chrome can apply one leftover compositor step when an immediate jump interrupts native smooth scrolling. Immediate navigation waits two animation frames for cancellation to settle, then jumps without an animated transition; new wheel/touch input or a destination cancels the queued jump. Achievement tags fade in stable row space so leaving a hovered row cannot restore or shift document scroll.

The final verified English production document has SHA-256 `10f14cef7d567ebe75ea92ce45e9a391c356f826e6d29f278a274aa3c3fb0f97`.

The broad static design audit still reports 55 existing findings in forms/controls and scrollbar rules. These are not claimed as resolved by this scrolling change.

## Reproduction and evidence

Set `PLAYWRIGHT_MODULE_PATH` and `CHROME_PATH` to the installed tools, then run from `LogicCommandCenter.Client`:

```powershell
npm run build
node scripts/measure-portfolio-scroll.mjs comparison http://127.0.0.1:4173
node scripts/run-browser-checks.mjs verify-scroll-progress.browser.js verify-progressive.browser.js verify-portfolio-links.browser.js verify-ssg.browser.js verify-startup-theme.browser.js verify-native-motion.browser.js verify-motion-playback.browser.js verify-performance.browser.js verify-project-gallery.browser.js
```

Raw local evidence is retained under `artifacts/performance/continuous-scroll/`: `before.json`, `after-initial.json`, `after-final.json`, `after-release.json`, `after-css-swap.json`, and the layout diagnostic `load-trace.json`. Browser logs and screenshots use the `artifacts/continuous-scroll-*` prefix. Artifacts are ignored by Git; this report retains the measured ranges for review.

The stylesheet-swap experiment in `after-css-swap.json` did not establish a reliable improvement and is excluded from the delivered implementation and comparison table. No source behavior changed after the retained `after-release.json` measurements.
