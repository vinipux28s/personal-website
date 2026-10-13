# Portfolio prerendering audit — 2026-10-11

Historical snapshot. The [progressive-island audit](performance-audit-2026-10-13.md)
records the subsequent implementation and measurements.

The portfolio is now generated as static HTML in five languages and hydrated
without replacing its hero. The compact bento and ready section content are
preserved. The requested performance targets have **not** all been achieved:
hero paint improved, while startup TBT and total transferred bytes increased.
Theme and section interactions still exceed 50 ms in the recorded samples.

## Delivered build and routing

- `npm run build` builds the client manifest, builds a private Vite SSR entry in
  `node_modules/.cache/portfolio-ssg`, and renders `/en/`, `/bg/`, `/de/`, `/uk/`,
  `/ru/` and an English root fallback. No runtime Node server or new prerendering
  dependency is required. The existing Docker/GitLab build invokes this command.
- Generated documents contain navigation, hero, portrait, all portfolio sections
  and footer. Public initialization metadata contains only locale, identifier
  prefix and copyright year. A build-time fetch guard rejects network requests;
  rendering completed without APIs, SignalR, analytics or external services.
- The early bootstrap resolves the saved language on `/`, preserves query and
  fragment, and applies the theme before paint. Explicit language paths take
  precedence and update storage. JavaScript-disabled `/` remains English.
- Only portfolio homepages have language prefixes. Blog, admin, issue, API and
  OAuth paths retain their shapes. Home links, language cycling and assistant
  return handling recognize the prefixed homepages. Canonical, five language
  alternates and `x-default` are emitted for each static homepage.
- `spa.html` is an empty application shell for other routes. Nginx serves static
  language directories and falls back to that shell. Vite preview has equivalent
  document routing and gzip delivery, so blog/OAuth responses contain no
  prerendered homepage body.
- Client startup uses `hydrateRoot` for generated documents and `createRoot`
  elsewhere. The shared provider/route tree, identifier prefix, locale and year
  agree between server and first client render. Storage, portals, viewport state,
  authentication and project/issue selections initialize safely after hydration.
- OAuth cleanup removes the token while preserving other query parameters and
  fragments, and synchronizes BrowserRouter with the cleaned address.

## Rendering, resources and preserved UX

The emitted CSS is inline in static documents; the stylesheet asset remains for
SPA routes. The browser waterfall shows no duplicate stylesheet download on the
homepages. The existing self-hosted Inter fonts retain `font-display: optional`;
Latin is preloaded and Bulgarian/Ukrainian/Russian additionally preload Cyrillic.
All URLs come from the client output rather than guessed server asset names.

The external hashed portrait keeps explicit 144×144 dimensions, high fetch
priority, 144/288/432 candidates, and matching image/preload sizes of 144 CSS px
at widths >=768 px and 112 CSS px otherwise. Direct mobile CLI runs requested
only the 288 candidate at High priority. The DPR-1 browser profile selected only
144. Root redirects can cancel or revalidate the same candidate; the logs show
one full image transfer rather than downloads of different sizes.

Hero text is visible before JavaScript. The hand and availability pulse use CSS
with reduced-motion support. Initial opacity-zero gates were removed from
static section content. Portfolio palettes and shared controls resolve through
root CSS theme selectors/variables, while controls and widget adapters retain
deferred React subscriptions. Blog/admin/issue theme behavior is retained.

All section modules resolve before homepage hydration. An attempted deferred
attachment of offscreen boundaries was rejected after a regression check showed
that theme updates could clear their HTML. The delivered implementation hydrates
all sections together. Inactive carousel panes retain their HTML and fixed
viewport geometry, with CSS containing their rendering work; selection reveals
their existing content. Native hash navigation works before hydration. No
section-loading skeletons or navigation-triggered component downloads appeared
in the ready-content checks.

Leaflet is excluded from the server bundle. A local WebP Burgas map, attribution,
location details and `--:--:--` clock render statically. The interactive map loads
on the client; its preview remains until remote tiles succeed, including when
tile requests fail. Zoom, dragging, attribution and the live clock remain.

The English desktop bento at 1440×1000 retained exactly the baseline bounds:
**x=130.8, y=298.05, width=1168, height=455.1 px**, using the same one-article title
and publication-date fixture. Latest activity still shows its loading animation,
fetches published articles after hydration, and retains its error/empty states
and natural height. Its loading region measured 68.3 px; three articles grow
naturally. No 244 px reservation or extra sizing wrapper was introduced.

## Measurement protocol

The old 89-point result in the October 10 report predates the compact/eager-section
corrections and is not the baseline for this change. Five fresh baseline runs
were captured before prerendering, followed by five final direct-English and five
final root-entry cold CLI runs. Every run in those sets is included below.

- Lighthouse 13.5.0 and pinned Chromium 153.0.8010.12 for all primary sets.
- Vite production preview at `http://127.0.0.1:4173/`; performance is not measured
  from the development server on 5173.
- 412×823, DPR 1.75, simulated 150 ms RTT, 1,638.4 Kbps, 4× CPU slowdown.
- Serial runs with no overlapping builds, typechecks or browser suites. The
  browser used for MCP functional checks was left on `about:blank`.
- CPU calibration was unstable: baseline indices ranged 1359–2874.5 and final
  direct indices 507.5–2172. Three of the five final direct runs contain
  Lighthouse's slow-host CPU warning. Background development services were
  running after the Docker checks. No warned or slower run was excluded.
  These deltas describe this session; they are not a controlled causal estimate
  or a production performance guarantee.
- Local observed TTFB below is Lighthouse's LCP-breakdown navigation value, not
  simulated RTT or a backend throughput test. Redirect runs trigger a Lighthouse
  Lantern insight warning and lack that breakdown; their core metrics are still
  available and retained.
- Playwright/CDP interaction profiles use 390×844, DPR 1, with no artificial
  network throttling; one has no CPU throttling and the other uses 4× CPU. They
  measure Event Timing samples, not field INP. No fresh pre-change interaction
  profile was recorded, so an interaction delta is unavailable.
- Preview 4173 is outside the development API CORS allowlist. The CLI runs
  exercise unavailable-posts state. Delayed, empty, failed and three-post fixtures
  were tested separately; production API timing is not established.

## Five-run results

Each cell is **median (minimum–maximum)**. Times are milliseconds.

| Metric | Fresh baseline `/` | Final `/en/` | Final `/` -> `/en/` |
| --- | ---: | ---: | ---: |
| Performance score | 50 (45–62) | 61 (59–65) | 62 (57–65) |
| LCP | 5377 (5059–5657) | 2166 (1686–2285) | 2247 (2210–2481) |
| FCP | 2892 (2805–3067) | 2099 (1427–2206) | 2079 (1713–2409) |
| TBT | 1015 (538–1513) | 3208 (1657–3714) | 2872 (2124–3801) |
| CLS | 0 (0–0) | 0.000298 (same all runs) | 0.000298 (same all runs) |
| Observed local TTFB | 7.9 (5.9–51.7) | 67.2 (33.5–92.7) | Breakdown unavailable |
| Transferred bytes | 628064 (628064–628068) | 679701 (679656–680036) | 745360 (696478–745776) |

| Metric | Baseline | Post-optimization, direct `/en/` | Delta (%) | Status |
| --- | ---: | ---: | ---: | --- |
| LCP | 5377 ms | 2166 ms | -59.7% | Above 1200 ms |
| FCP | 2892 ms | 2099 ms | -27.4% | Improved |
| TBT | 1015 ms | 3208 ms | +216.1% | Regression; long tasks remain |
| CLS | 0 | 0.000298 | N/A from zero | Strict zero not achieved |
| Local TTFB | 7.9 ms | 67.2 ms | +749.8% | Below 200 ms; increased |
| Lighthouse performance | 50 | 61 | +22.0% | Below 98–100 |
| Transferred payload | 628064 B | 679701 B | +8.2% | Increased |
| Maximum sampled interaction | Not captured freshly | 504 ms, unthrottled profile | N/A | Above 50 ms; field INP unknown |

The static HTML adds transfer weight while making the visual content independent
of JavaScript. Earlier paint also brings more hydration work into the TBT window.
That does not excuse the regression: startup blocking remains a major bottleneck.
Only English has the repeated performance distribution; all five languages have
functional, no-JavaScript and hydration coverage.

The supplementary final Lighthouse MCP mobile run scored **68**, with FCP
**1326 ms**, LCP **1777 ms**, TBT **2653 ms** and CLS **0**. It uses 360×640, DPR 1,
Chromium 154 and mobile throttling, and is not substituted for the CLI result.

## Trace findings and interaction samples

The actual LCP element is the hero description paragraph, not the portrait.
In the final unthrottled CDP profile it painted at 912 ms; the React entry request
started at 931 ms and completed at 980 ms. In the 4× profile the paragraph painted
at 2276 ms and the entry request started at 4249 ms. Static content genuinely
paints before the React entry; hydration is scheduled after first contentful
paint, not an arbitrary audit-specific delay. Early user actions can start it
immediately.

The unthrottled load snapshot contains two long tasks, longest 107 ms. The 4×
snapshot contains 17, longest 4136 ms. Long tasks are not eliminated. Across the
unthrottled interaction trace, style recalculation tasks reached about 80 ms,
layer work remained, and opening contact introduced a roughly 270 ms reCAPTCHA
evaluation task. Section activation still requires substantial style/layout
work despite already-present content. The dedicated Chrome DevTools MCP was
unavailable; Chrome CDP tracing/network inspection was used through Playwright
and the local profiling script.

| Action | Unthrottled Event Timing sample | 4× CPU sample |
| --- | ---: | ---: |
| Open controls | 96 ms | 632 ms |
| Theme: system -> light | 64 ms | 208 ms |
| Theme: light -> dark | 384 ms | No entry captured |
| Theme: dark -> system | 216 ms | No entry captured |
| Background | 504 ms | 2896 ms |
| Projects | 120 ms | 1152 ms |
| Vault | 152 ms | 1552 ms |
| Contact section | 136 ms | 816 ms |
| About | 280 ms | 1120 ms |
| Open live status | 104 ms | 472 ms |
| Close live status | 56 ms | 144 ms |
| Open quick contact | 464 ms | 312 ms |

Missing Event Timing entries are not zero-latency evidence. These are individual
samples on an unstable host, not field INP or percentile measurements. Direct
root mutation removes React styling reconciliation from the portfolio, but
does not remove browser style, layout, compositing or third-party work.

Lighthouse identifies the latest-activity status paragraph as the tiny initial
CLS contributor. A three-article insertion can shift more content under the
chosen natural-height layout. The full interaction profiles also recorded
approximately 0.0164/0.0175 cumulative shifts, including async status-panel
content after opening. Strict zero CLS across a visit is not established.

## Validation and rollout boundaries

- Complete local static build and the existing Node 25 Alpine/Nginx image build
  passed. Nginx syntax and HTTP delivery passed both in an isolated Windows
  instance and in the production Alpine image running as its existing non-root
  user. Documents returned `no-cache`, portfolio HTML was gzip compressed,
  hashed assets had one-year immutable caching, missing JS returned 404,
  hidden manifest access returned 403, and security headers were retained.
- The final compatibility-prop typecheck cleanup emitted the same fingerprinted
  client assets as the benchmarked build, and the English document remained
  exactly 374576 bytes. The complete build and sixteen browser checks passed
  again afterward; equivalence evidence is saved with the raw audit artifacts.
- The public runtime image contains neither `node_modules` nor `entry-server.js`.
  The temporary test container and Windows Nginx instance were stopped afterward.
- Sixteen grouped Playwright checks passed: five no-JS languages, five retained
  hero-node hydration checks, stored/explicit locale precedence, blocked storage,
  preserved authentication/autoplay/query/fragment, early controls/contact and
  status replay, OAuth cleanup with all-language cycling, root no-JS fallback,
  and empty blog/issue/OAuth server documents. No hydration warnings were caught.
- Delayed/failed/empty/three-article checks passed at 320/390/1440 widths, including
  no overflow/clipping, preserved natural height, ready section navigation,
  wheel navigation and system-theme changes. Consistent desktop article fixture
  bounds matched the compact baseline exactly. Failed map tiles retained the
  loaded local preview. Project and issue deep links restored their detail views
  after hydration with no page errors in the fixture checks.
- Existing visitor/admin checks passed: anonymous published-only requests,
  preserved real session, draft rejection, restored admin controls, public
  author image and responsive layouts. No real OAuth login or API writes were
  performed by the fixture checks.
- Full TypeScript validation remains red with 88 existing diagnostics in issue,
  guestbook and UI modules (including Primer exports and old import paths). The
  new SSR/startup/routing/map modules have no diagnostics in that run. Vite build
  success does not mean the repository-wide typecheck passed.
- The UI detector returned no findings for the edited portfolio entry. Existing
  visual language was preserved; this was not a redesign.
- Existing uncommitted work was retained. The deployment pipeline builds the new
  static output through its existing command. No commit, push or production
  deployment was performed. Production cache behavior, API timing, field INP,
  throughput and deployed CWVs remain unverified.

Further responsiveness work should target hydration cost, style/layout and layer
work in the carousel/controls, and contact's third-party evaluation. Reintroducing
missing offscreen sections or a fixed activity reservation is not an acceptable
shortcut. Those remaining costs require another measured iteration; this report
does not claim the 1.2 s / 50 ms / 98–100 targets were delivered.

## Reproduction and evidence

From `LogicCommandCenter.Client`, using pinned tools outside application
dependencies:

```powershell
npm run build
node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4173 --strictPort
# In another terminal, set paths to Lighthouse 13.5.0 and Chromium 153:
$env:LIGHTHOUSE_CLI = '<installed lighthouse>/cli/index.js'
$env:CHROME_PATH = '<pinned Chromium>/chrome.exe'
node scripts/audit-mobile.mjs http://127.0.0.1:4173/en/ recheck-direct 5
node scripts/audit-mobile.mjs http://127.0.0.1:4173/ recheck-root 5
```

Use Playwright MCP `browser_run_code_unsafe(filename)` with
`scripts/verify-ssg.browser.js`, `scripts/verify-portfolio-ui.browser.js` and the
existing visitor check. Against an isolated instance of the image, run
`node scripts/verify-static-delivery.mjs http://127.0.0.1:<port>`.

The local profiler runs from the repository root with `PLAYWRIGHT_MODULE_PATH`
pointing to an existing Playwright package and optional `CPU_SLOWDOWN=4`:
`node LogicCommandCenter.Client/scripts/profile-performance.mjs http://127.0.0.1:4173/en/ recheck`.

Ignored artifacts are under `artifacts/performance/`: `ssg/baseline-1..5`,
`ssg/shipped-direct-1..5`, `ssg/shipped-root-1..5`, `ssg/comparison.json`,
`ssg/shipped-mcp-mobile.json`, `shipped-normal-*`, `shipped-cpu4-*`, the UI and
baseline-fixture screenshots, build/typecheck logs and both Nginx delivery JSON
files. Earlier exploratory audit sets are retained and are not the final results.

Implementation references: [Vite 7 SSR](https://v7.vite.dev/guide/ssr) and
[React hydration requirements](https://react.dev/reference/react-dom/client/hydrateRoot).
