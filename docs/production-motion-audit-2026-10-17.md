# Deployed portfolio motion and performance — 2026-10-17

Target: `https://dev.preview.oleksandr-vinichenko.xyz/en/`, the supplied
HTTP-authenticated preview serving a production build. Source base: `74cc39e`.
Fix branch: `fix/production-animations`. No push or deployment was performed.

## Findings and changes

The deployed hand wave, hero availability pulse, map pulses, particle engine and
native section transform transition still work. Several other effects depended
on Motion event handlers in the prerendered App shell, which deliberately has no
React root. Those handlers never run on that shell. The footer availability dot
also depended on an unhydrated Motion component.

- Restore social-link, action-button and tech-chip hover effects using native
  CSS, plus action-button pressed feedback. Remove the tech chips' redundant
  inline Motion transform so it cannot override CSS hover styles.
- Move the footer availability pulse to CSS. It runs only while Contact is active
  and the document is visible; reduced motion disables decorative movement.
- Preserve particle positions proportionally when the canvas resizes. Ignore
  zero-size notifications from hidden panes instead of collapsing particles
  against an edge.
- Keep the compact bento, ready section HTML, natural-height live activity,
  deferred React, viewport map and intent-only CAPTCHA. No runtime dependency or
  startup request was added. Critical text never starts at opacity zero.

## Final five-run measurements

Lighthouse 13.5.0, Chromium 153.0.8010.12, mobile 412×823, DPR 1.75,
150 ms simulated RTT, 1,638.4 Kbps and 4× simulated CPU slowdown. The authenticated
runner uses Lighthouse's Node API and the same chrome-launcher defaults and
browser flags as the existing CLI workflow. Each run launches a fresh browser;
HTTP auth is established using an origin-scoped challenge before measurement,
then interception is disabled. Lighthouse resets page storage/cache as usual.
Credentials come from environment variables and are redacted from saved reports.
See [Lighthouse's authenticated-page guidance](https://github.com/GoogleChrome/lighthouse/blob/main/docs/authenticated-pages.md).

No builds or browser checks ran alongside the final series. Automation test tabs
were blank/closed; the user's applications were left alone. Host scheduling and
GPU contention remain uncontrolled. Retain all runs, including the preliminary
investigation below. Values are **median (minimum–maximum)**.

| Metric | Current deployment, unchanged | Local fixed production build | Requested target |
| --- | --- | --- | --- |
| Lighthouse performance | 90 (89–98) | 90 (90–97) | Consistent 98–100 not met |
| LCP | 1,492.6 ms (1,433.7–2,016.7) | 1,656.9 ms (1,586.8–1,663.0) | ≤1,200 ms not met |
| TBT | 0 ms (0–37) | 10 ms (0–45) | ≤200 ms met in every final run |
| CLS | 0.001016 (0–0.001620) | 0 (0–0) | Strict zero not met on deployment |
| Document response, Lighthouse server audit | 186 ms (64–371) | 17 ms (11–23) | Local ≤200 ms met |
| Simulated full TTFB, Lighthouse metrics | 743 ms (684–1,267) | 456 ms (453–457) | Includes simulated network latency |
| Transferred bytes | 137,661 (137,062–137,707) | 140,003 (constant) | Different server/API environments |
| Speed Index | 10,292.8 ms (3,767.6–11,487.4) | 11,674.2 ms (4,322.7–12,559.2) | Primary final score limitation |

These columns compare different origins and backend conditions, not a deployed
before/after experiment. A percentage improvement attributable to this patch
cannot be claimed. Local article fetching uses the existing localhost API default;
live content uses the deployed API. A production delta requires deploying this
branch and repeating the remote series.

Speed Index is poor and volatile in these headless captures even when simulated
TBT is zero. Preliminary traces contain renderer tasks with very large wall time
and negligible thread CPU time, unlike the ordinary CDP startup trace. This is
evidence of measurement/environment sensitivity, not proof that the high values
can be ignored or that the website achieves 98–100. Do not describe TBT as the
only remaining score limiter.

The live activity loading state changes height when its response arrives. Its
buttons are the layout-shift sources in the deployed audits. Preserve the user's
chosen natural-height layout; no fixed 244 px reservation was introduced.

## CDP observations and interactions

Ordinary CDP tracing used 390×844, DPR 1, cache disabled and no CPU/network
throttling. It is separate from the simulated Lighthouse results.

- Deployment: observed LCP 1,044 ms, FCP 1,042.6 ms, no startup long tasks.
  Actual full navigation TTFB was 330.2 ms, including connection/authentication.
- Fixed local build: observed LCP 928 ms, FCP 925.2 ms, one 107 ms startup
  task at 112.3 ms, before FCP. No startup long tasks after FCP. Actual local
  navigation TTFB was 20.1 ms.
- Both identify the hero specialization paragraph as LCP. Responsive portrait
  requests select one candidate: 144w at DPR 1 in CDP, 288w at DPR 1.75 in Lighthouse.

| Sampled action | Deployment | Fixed local build |
| --- | --- | --- |
| Open controls | 48 ms | 40 ms |
| Theme cycles | 40 / 48 / 48 ms | 48 / 40 / 40 ms |
| Background / Projects / Vault / Contact / About | 48 / 144 / 136 / 56 / 88 ms | 40 / 24 / 24 / 24 / 24 ms |
| Open / close status | 48 / 128 ms | 40 / 56 ms |
| Open quick contact | 232 ms | 272 ms |

These are individual Event Timing samples, not field INP or causal performance
deltas across different origins. Theme and local section samples meet 50 ms;
contact and status closing do not. Field INP needs production user measurements.

An additional deployed CDP run used **actual 4× CPU throttling**, the same CDP
viewport and ordinary network delivery: FCP 1,176.8 ms, LCP 1,180 ms and actual
navigation TTFB 292 ms. It recorded a 64 ms startup long task after FCP; the trace
also contains longer layout/script tasks before FCP. Theme samples were
72 / 64 / 56 ms, section samples 80 / 112 / 120 / 64 / 56 ms, status open/close
152 / 152 ms and contact 160 ms. Thus neither eliminating every task above 50 ms
nor meeting a 50 ms interaction budget under actual 4× CPU is established. This
run must not be substituted for the simulated mobile Lighthouse series.

Delivery checks confirm HTTP/2, gzip HTML/JS, `no-cache` HTML, one-year immutable
hashed assets, self-hosted fonts, `nosniff` and `SAMEORIGIN`. Initial mobile requests
retain the native shell without React, Leaflet or CAPTCHA on the critical path.

## Verification

- `npm run build`: client build, private SSR build and all five locale documents passed.
- `verify-native-motion.browser.js`: desktop/mobile CSS motion before app JS,
  pressed states, reduced motion, actual section transform transitions, footer
  pulse, preserved content and deterministic canvas shrink/hide/expand passed
  through Playwright MCP and the pinned local Chromium runner. The particle
  remained at 75.05% of canvas width after resizing, rather than collapsing.
- `verify-progressive.browser.js`: parsed panes, retained DOM, independent
  hydration, keyboard navigation, viewport map and intent-only CAPTCHA passed.
- `verify-portfolio-ui.browser.js`: delayed/failed/empty/three-article states,
  all sections ready, system themes, wheel navigation, widths 320/390/1440 passed.
  Compact desktop bento remained **457.5 px**; activity loading height **68.5 px**.
  Desktop light/dark and mobile screenshots were checked.
- `verify-ssg.browser.js`: all 16 groups passed, including five-language no-JS
  rendering, hydration, preferences/auth/deep links, blocked storage, early
  control replay, OAuth cleanup and SPA fallback.
- Full TypeScript check still reports 88 diagnostics. None are in the changed
  App or particle engine; this is not a clean full-project typecheck claim.
- Scoped premium static audit reports five existing findings in untouched Primer
  button wrappers and scrollbar styling. The design detector reports the existing
  wordmark `max-width` transition. No unrelated UI redesign was made.
- No API writes, emails, production configuration changes or deployment occurred.

## Evidence and reproducibility

Ignored evidence directory: `artifacts/performance/`.

- Final deployed reports/traces: `ssg/deployed-isolated-20261017-{1..5}.*`.
- Final fixed local reports/traces: `ssg/animation-final-local-20261017-{1..5}.*`.
- Ordinary CDP: `deployed-20261017-*`, `animation-final-20261017-*`.
- Actual 4× CPU deployed CDP: `deployed-cpu4-20261017-*`.
- Browser/build/static/typecheck logs: `animation-*-20261017.*`.
- Screenshots: `ssg/ui-{empty,failed,three}-*.png`.

All preliminary series remain available; they are not combined with the final
series because browser-launch flags or active test-tab conditions differed:

| Investigation label | Completed runs | Score median (range) | TBT median (range), ms |
| --- | --- | --- | --- |
| `deployed-baseline-20261017` — Puppeteer launch defaults | 5 | 62 (61–64) | 8,987 (8,533.5–11,493) |
| `deployed-authcache-20261017` — interception disabled before audit | 3 | 62 (61–62) | 10,646.5 (9,315–10,939.5) |
| `deployed-chrome155-20261017` — installed Chrome 155 cross-check | 5 | 66 (64–68) | 4,567.5 (3,441.5–5,260) |
| `deployed-cli-launch-20261017` — CLI launcher, test tab active | 5 | 78 (71–96) | 487 (1–1,233) |

The auth-cache series stopped on a connection timeout during run four's auth
preflight. Removing interception did not resolve the large wait tasks. The first
Puppeteer/Chrome 155 series used different browser defaults from the CLI; final
series consistently use chrome-launcher. No failed run was silently retried into
the same series or overwritten.

Run from `LogicCommandCenter.Client` with existing external tooling:

```powershell
$env:LIGHTHOUSE_CLI = '<installed lighthouse/cli/index.js>'
$env:CHROME_PATH = '<pinned Chromium executable>'
$env:AUDIT_HTTP_USERNAME = '<preview username>'
$env:AUDIT_HTTP_PASSWORD = '<preview password>'
node scripts/audit-deployed.mjs https://dev.preview.oleksandr-vinichenko.xyz/en/ new-deployed-label 5
```

Use a new label to preserve earlier evidence. `profile-performance.mjs` accepts
the same optional credential variables; `CPU_SLOWDOWN=4` enables actual CDP CPU
throttling. Dedicated Lighthouse/Chrome DevTools MCP servers were not exposed;
Playwright MCP, Lighthouse's installed Node API and local CDP provided the checks.
