# Progressive portfolio startup audit — 2026-10-13

The static portfolio now runs a small native controller and activates independent
React islands after content paints, when a section is selected, a widget enters
the viewport, or the user requests a panel. The homepage no longer hydrates the
entire application at startup. Static content remains ready before navigation;
no section skeletons or larger bento cards were introduced.

## Measurements and acceptance

The fresh baseline uses the prerendered build with the restored compact layout,
not the earlier 89-point SPA result. CLI comparisons use Lighthouse 13.5.0,
Chromium 153.0.8010.12, cold browser storage/cache, mobile 412 × 823, DPR 1.75,
simulated 150 ms RTT, 1,638.4 Kbps and 4× CPU slowdown. Five consecutive runs
are retained, including the slower first run. These are local lab measurements,
not production field INP or a guarantee across devices and network conditions.

| Metric | Fresh baseline median (range) | Optimized median (range) | Delta | Status |
| --- | --- | --- | --- | --- |
| Lighthouse score | 61 (51–64) | 97 (75–99) | +59.0% | Original 98–100 target unmet |
| LCP | 1,962.5 ms (1,759.6–3,074.1) | 1,659.7 ms (1,655.7–1,665.7) | −15.4% | Meets iteration's ~2.1 s; original 1.2 s unmet |
| TBT | 3,273 ms (2,312.0–4,303.5) | 6 ms (0–891.5) | −99.8% | Median meets ≤200 ms; one run exceeds it |
| CLS | 0.000298 (0.000255–0.000298) | 0 (0–0) | −100% | Meets in all five navigation audits |
| Local document TTFB | 24 ms (21–234) | 12 ms (9–16) | −50.0% | Meets ≤200 ms in all five final runs |
| Total transferred bytes | 679,665 (596,190–679,954) | 135,865 (constant) | −80.0% | Startup payload reduced |

Above final series: `artifacts/performance/ssg/v3-commit-final-{1..5}.report.json`,
measured after the deep-link fix. Baseline: `v3-baseline-{1..5}.report.json`.
Raw traces/reports and screenshots
remain local ignored artifacts; these tables preserve the reviewable evidence.

| Direct `/en/` run | Score | LCP (ms) | TBT (ms) | CLS |
| --- | --- | --- | --- | --- |
| 1 | 98 | 1,656.8 | 0 | 0 |
| 2 | 99 | 1,655.7 | 0 | 0 |
| 3 | 96 | 1,665.7 | 103 | 0 |
| 4 | 75 | 1,660.3 | 891.5 | 0 |
| 5 | 97 | 1,659.7 | 6 | 0 |

The preceding five-run series (`v3-first-frame-{1..5}.report.json`) had score
98 median (79–99), LCP 1,659.0 ms (1,654.4–2,031.7), TBT 20.5 ms (4–543.5)
and CLS zero. Both series are retained. The final source differs by the deep-link
initial-pane selection fix; regular homepage behavior is unchanged and its
transferred payload increased by six bytes. The later series remains the primary
result, including run 4's TBT outlier. No favorable runs were selected.

Root entry redirects to the preferred language and must be measured separately.
This series was measured before the deep-link-only fix.
The five `/` runs have score **99 median (90–99)**, LCP **2,037.3 ms
(2,035.8–2,160.7)**, TBT **0 ms (0–273)**, CLS **0**, and local document TTFB
**10 ms (9–19)**. Transferred bytes are 146,245 in each run. Root audit artifacts:
`v3-final-root-{1..5}.report.json`. Lighthouse's optional Lantern insight analysis
reports multi-navigation errors on this redirect; the core metrics above remain
available. Root redirect cost is not folded into the direct-page median.

The additional Lighthouse MCP audit scored **100**, FCP **1,176.1 ms**, LCP
**1,585.3 ms**, TBT **0 ms**, CLS **0**, and Speed Index **1,512.7 ms**. It uses
360 × 640, DPR 1 and Chromium 154, so it is supplementary rather than part of
the comparable CLI series.

## Interaction and trace evidence

Five unthrottled CDP/Playwright profiles recorded the following maximum Event
Timing duration for each action. Missing events are represented as null in the
profiler, not reported as zero.

| Action | Baseline (ms) | Final five samples (ms) | Status |
| --- | --- | --- | --- |
| Theme cycle 1 | 72 | 40, 40, 40, 48, 40 | All ≤50 |
| Theme cycle 2 | 368 | 48, 40, 40, 40, 40 | All ≤50 |
| Theme cycle 3 | 200 | 40, 40, 40, 24, 40 | All ≤50 |
| Background tab | 472 | 48, 40, 40, 24, 40 | All ≤50 |
| Projects tab | 104 | 24, 24, 24, 24, 32 | All ≤50 |
| Vault tab | 88 | 32, 24, 40, 24, 24 | All ≤50 |
| Contact tab | 88 | 24, 24, 24, 24, 24 | All ≤50 |
| About tab | 120 | 32, 24, 24, 24, 32 | All ≤50 |

The controls paint their selected state before the deferred palette/pane work.
Event Timing measures the input's next paint, not completion of the 180 ms pane
transition, subsequent island activation or full theme rasterization. This
distinction matters: deferred work is still real work. The second profile began
while a typecheck was running; it remains in the table rather than being removed.

Other actions are not uniformly ≤50 ms: maximum all-action samples across these
profiles were **224, 120, 176, 88 and 88 ms**. First contact opening reached
224 ms and status closing reached 72 ms in the first profile. No claim of
production INP ≤50 ms is made. Field INP requires production collection.

The fresh unthrottled baseline startup had eight long tasks, maximum 450 ms.
The first final unthrottled startup had one 159 ms document-processing task before
FCP. A separate real 4× CPU CDP profile recorded two startup tasks, **54 and
60 ms**, and observed LCP 1,124 ms. Theme/tab samples at 4× CPU were 56–104 ms,
and the maximum across all actions was 192 ms. Long tasks are greatly reduced,
not universally eliminated. Simulated Lighthouse timings and real CDP slowdown
are separate measurements.

The measured LCP element remains the hero description paragraph, not the portrait.
CDP records the portrait's High priority and font High priority. Initial mobile
startup does not evaluate React/Motion, offscreen sections, Leaflet or reCAPTCHA.
The profile artifacts are `v3-native-final-normal[-2..-5]-browser.json` and
matching `-trace.json`; the slowdown profile is `v3-native-final-cpu4-browser.json`.
A dedicated Chrome DevTools MCP was unavailable; traces were captured through
CDP using Playwright rather than claiming an unavailable tool was used.

## Implementation choices

1. Vite builds static homepages for all five locales and an English root fallback.
   Server rendering uses public locale/prefix/year metadata only, with a fetch
   guard preventing build-time APIs, analytics and SignalR. Server artifacts stay
   under `node_modules/.cache`, outside the public build.
2. The native shell owns navigation, preferences and static markup. Each React
   island owns only its marked host, matching its server provider tree and ID
   prefix. Browser-only state initializes after hydration. There is no whole-page
   root replacement or overlapping React ownership.
3. Inactive sections are already parsed in HTML templates, with readable noscript
   copies. Selecting a pane promotes its existing nodes; after the compositor
   transition the previous pane returns to its template. Explicit containment and
   `content-visibility: hidden` avoid offscreen rendering work. The suggested
   `content-visibility: auto` alone left expensive inactive layout in traces.
4. A real macrotask yield, idle scheduling and a paint boundary separate module
   loading and island activation. A microtask is not used as a browser paint yield.
   Arbitrary audit-only delays are not used. Native anchors and early action
   feedback work before the controller loads; actions replay into their panels.
5. Portfolio colors use scoped root CSS variables and frozen inactive palettes.
   Theme labels respond immediately; React subscriptions update necessary widget
   adapters after paint. System/light/dark cycling and the existing storage key
   remain intact. Blog/admin/issue adapters retain their existing behavior.
6. The build extracts and inlines critical CSS from emitted assets; full styles
   load before a React widget activates. Responsive hashed WebP candidates and
   self-hosted fonts use matching preloads, with 144 CSS px portrait width at
   ≥768 px and 112 px below that breakpoint.
7. The static Burgas map preview remains until viewport-triggered Leaflet loading.
   Map theme rules no longer inject live stylesheet replacements. reCAPTCHA loads
   once on contact-form focus/pointer intent, not startup or merely opening the
   panel. Existing backend/email/security contracts are retained.
8. Latest activity retains its compact loading animation, then requests current
   public articles. Its native renderer avoids importing React for this fetch.
   Empty/error states and natural content growth remain; no 244 px reservation.
9. Project/issue deep links promote the destination pane before activating its
   root. Hydrating a modal inside a template gave Motion a disconnected document;
   the final regression test verifies connected roots and restored URL state.

## Functional and delivery verification

- `npm run build` completed, generating populated root/five-language documents
  plus the separate empty SPA fallback. No build-time live requests occurred.
- `verify-ssg.browser.js`: 16 groups passed, covering all five languages without
  JavaScript, root fallback, native anchors, retained hero nodes, saved/explicit
  locale, blocked storage, query/fragment preservation, OAuth cleanup, early
  contact/status replay and non-home SPA routes.
- `verify-portfolio-ui.browser.js`: delayed, failed, empty and three-article
  fixtures passed; no overflow at 320, 390 and 1,440 px; system-theme and wheel
  navigation passed. Desktop compact grid is **455.1 px high**, loading activity
  **68.3 px high**. Natural article growth is preserved. Desktop/mobile screenshots
  were inspected with consistent fixtures.
- `verify-progressive.browser.js`: parsed inactive content, retained DOM nodes,
  independent section hydration, keyboard navigation, viewport map activation,
  no dynamic map stylesheet and intent-only CAPTCHA passed.
- `verify-performance.browser.js`: updated compatibility suite passed against
  preview, covering ready content, natural activity sizing, status reopening,
  portrait hints, map, CAPTCHA intent and responsive widths.
- `verify-portfolio-links.browser.js`: all five localized background islands,
  project modal, issue modal and restored search passed without hydration errors.
- Existing visitor/admin blog fixture checks passed. API tests use read-only
  fixtures; no emails, content writes or production deployment were performed.
- Current generated build passed Nginx syntax and static delivery checks on
  Windows Nginx 1.28.3: all portfolio/SPA routes, gzip, HTML no-cache, fingerprinted
  immutable caching, security headers, missing-asset 404 and hidden-manifest 403.
- The current Alpine Docker build could not run: Docker Desktop's Linux engine
  returned HTTP 500 at `_ping`. Earlier Alpine delivery checks are historical
  evidence, not proof for this final build. No unrelated containers or Docker
  Desktop sessions were stopped. Dockerfile still copies only `dist` into Nginx.
- Full app typechecking still reports **88 pre-existing errors**; no errors were
  reported in the newly introduced implementation files. Production build and
  targeted browser checks pass; the repository-wide typecheck is not clean.

The navigation audits recorded zero CLS with their observed activity responses.
Delayed live article insertion can shift content under the authorized natural
height layout; status widgets can also shift as live data arrives. These limits
are reported rather than changing card geometry to force a metric. Production
network/cache behavior and field INP remain unmeasured.

## Reproduction

From `LogicCommandCenter.Client`, run `npm run build` and serve with Vite preview
on port 4173. Set `LIGHTHOUSE_CLI` and `CHROME_PATH` to the pinned installations,
then run:

```text
node scripts/audit-mobile.mjs http://127.0.0.1:4173/en/ direct 5
node scripts/audit-mobile.mjs http://127.0.0.1:4173/ root 5
node scripts/verify-static-delivery.mjs http://127.0.0.1:4180
```

From the repository root, set `PLAYWRIGHT_MODULE_PATH` to the installed Playwright
module and run `node LogicCommandCenter.Client/scripts/profile-performance.mjs
http://127.0.0.1:4173/en/ final`. Set `CPU_SLOWDOWN=4` for the separate real CPU
slowdown trace. The profile script writes artifacts relative to the repository.

Run the `verify-*.browser.js` functions through Playwright MCP against their
documented development/preview servers. The existing Docker/GitLab pipeline
continues to use the complete `npm run build`; production rollout is separate.
