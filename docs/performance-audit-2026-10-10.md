# Performance audit — 2026-10-10

**Superseded UX changes, 2026-10-11:** Portfolio sections now load and mount
at startup, before section navigation. The fixed activity height, extra map
wrapper and offscreen rendering containment were removed to restore the
original compact bento layout and show ready sections when scrolling. The
measurements below describe the earlier performance build and are not current
scores for this revision.

Measured optimizations improved the production preview, but the requested LCP,
INP and 98–100 Lighthouse targets have not all been achieved.

## Measurement conditions

- Started on the existing `http://localhost:5173/` Vite development server.
- Built and audited `http://127.0.0.1:4173/` separately; development payloads and
  React Strict Mode are not representative of production delivery.
- Lighthouse 13.5.0, Chromium 154, cold navigation. Baseline and final comparison
  use the same CLI mobile defaults: 412×823, DPR 1.75, simulated 150 ms RTT,
  1,638.4 Kbps throughput and 4× CPU slowdown.
- Lighthouse MCP was unavailable initially and became available during the run.
  Its final mobile audit uses 360×640, DPR 1. Its desktop mode still explicitly
  applies the same mobile bandwidth and 4× CPU slowdown; it is not equivalent to
  Lighthouse CLI's desktop preset. The installed connector source was inspected
  to confirm these settings.
- Chrome DevTools MCP was unavailable. Chrome's CDP network/performance tracing
  was accessed through Playwright MCP and a local Playwright profiling script.
- Interaction sampling: fresh 390×844 context, no artificial throttling, controls
  opened and theme cycled three times. The maximum Event Timing duration across
  four interactions is a lab sample, not field INP. [INP measures interactions
  across a visit](https://web.dev/articles/inp).
- Baseline audits reported a slow-host CPU calibration warning. Subsequent
  results varied with host conditions. These are individual runs, not a field
  percentile or a statistically controlled performance distribution.

## Priority findings before refactoring

| Priority | Category | Evidence | Change |
| --- | --- | --- | --- |
| 1 | Critical rendering path | Two external font CSS waterfalls; Geist's blocking font display; delayed hero entrances | Self-host variable Inter with Latin/Cyrillic subsets, preload Latin, optional font display; show hero and navigation immediately |
| 2 | Main-thread JS | reCAPTCHA evaluation around 200 ms in the development CDP trace; hidden status/auth modules loaded initially | Load CAPTCHA when contact opens; split status, authentication and contact panels; memoize auth context; isolate shell theme subscriptions and transition theme rendering |
| 3 | Network payload | 346,983-byte portrait at about 112–144 CSS px; hidden dashboard imported an unused Recharts module | Responsive 144/288/432 WebP portraits, high priority and explicit dimensions; remove unused chart export and Recharts dependency |
| 4 | Layout stability | Production mobile CLS 0.170; activity results replaced a small loading message | Reserve a verified 244 px activity region; reserve map loading height |
| 5 | Rendering/resource work | Forced canvas layout reads, offscreen map requests and automatic multi-zoom tile loading | ResizeObserver sizing, cached pointer bounds, offscreen rendering containment, viewport-triggered map import; start directly at Burgas |

The original public portrait remains available for existing author/media URLs.
Status connects and starts receiving live updates on first opening and remains
mounted afterward. The map retains zoom, dragging, attribution and local time.
The unused contact modal instance was removed; the working quick-contact form
retains its state after loading.

## Results

The table compares the same CLI mobile configuration. Lower is better except
for the Lighthouse score. TTFB and interaction duration come from the separate
matching browser profiles; TTFB is navigation start to response headers, not
Lighthouse's server-processing-only duration.

| Metric | Baseline | Post-optimization | Delta | Status |
| --- | ---: | ---: | ---: | --- |
| LCP, simulated mobile | 4,656 ms | 3,455 ms | −25.8% | Above 1,200 ms |
| FCP, simulated mobile | 3,758 ms | 2,139 ms | −43.1% | Improved |
| TBT, simulated mobile | 4,284 ms | 48.5 ms | −98.9% | Improved |
| CLS | 0.170 | 0.000 | −100% | Meets target |
| Interaction duration, lab sample | 448 ms | 120 ms | −73.2% | Above 50 ms; field INP unknown |
| TTFB, local browser navigation | 16.3 ms | 9.8 ms | −39.9% | Meets local target; host noise, not a backend throughput claim |
| Lighthouse performance | 35 | 89 | +154.3% | Below 98–100 |
| Lighthouse total transfer weight | 1,352,370 bytes | 279,583 bytes | −79.3% | Improved |
| Load long tasks, unthrottled browser profile | 17 | 4 | −76.5% | Four startup tasks remain; longest 146 ms |

Independent final Lighthouse MCP mobile result: **66/100**, LCP **3,913 ms**,
TBT **640 ms**, CLS **0**. Its desktop viewport with mobile throttling scored
**35/100**. The standard CLI desktop preset scored **86/100**, LCP **763 ms**,
TBT **326 ms**, CLS **0**. These different emulations must not be substituted
for one another. Prior runs on earlier iterations ranged widely; the final
values above are retained instead of selecting the highest score.

The remaining critical path includes the client-rendered React/Motion entry,
the portfolio route chunk and its stylesheet. Reaching the 1.2 s target under
the mobile network profile likely requires prerendering/server rendering of
critical content and further separation of interactive enhancements. This is
an inference from the remaining waterfall, not a verified future score.
Theme/control interactions still incur style and layout work; 50 ms INP is not
established by the sampled check. Long tasks have been reduced, not eliminated.

## Validation and limits

- Production build passed; only existing SignalR PURE annotation warnings.
- Playwright: portrait priority/dimensions, absence of initial mobile map/status/
  CAPTCHA/external-font requests, stable three-post region, status reopening,
  contact form, visible map with four loaded tiles and 320/390/1440 px widths.
- Keyboard section navigation, footer mounting, theme synchronization and all
  five language switches passed; the fresh desktop check had no page errors.
- Existing mocked visitor/admin coverage passed: anonymous reads, draft
  rejection, preserved session, restored admin controls and responsive layouts.
  Fixed its ambiguous article-heading assertion to specifically wait for h1.
- Nginx syntax and HTTP headers validated using an isolated Windows Nginx
  instance. Test adaptation changed only listen address, filesystem root and
  upstream host. HTML routes returned `no-cache`; hashed assets returned one-year
  immutable caching; public files returned one-hour revalidation; missing assets
  returned 404; security headers remained present. Gzip was already configured.
- Docker Desktop was unavailable, so the Linux container and deployed headers
  were not exercised. No production deployment, OAuth login or publishing was
  performed. Production analytics are disabled on localhost and were not audited.
- Preview port 4173 is outside the backend's development CORS allowlist, so the
  preview exercises the unavailable-posts state. A delayed three-post response
  was tested separately through Playwright; production API timing is unverified.
- Vite's stale optimized-dependency cache was resolved by restarting the matching
  server on port 5173 with `--force --strictPort`.

## Reproduction and artifacts

From the repository root, with an existing Playwright installation supplied via
`PLAYWRIGHT_MODULE_PATH` and optional `CHROME_PATH`:

```powershell
npm --prefix LogicCommandCenter.Client run build
node LogicCommandCenter.Client/node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4173 --strictPort
# In another terminal:
npx --yes lighthouse@13.5.0 http://127.0.0.1:4173/ --only-categories=performance --output=json --output=html --output-path=artifacts/performance/recheck --save-assets --chrome-flags="--headless --no-sandbox"
node LogicCommandCenter.Client/scripts/profile-performance.mjs http://127.0.0.1:4173/ recheck
```

Run `scripts/verify-performance.browser.js` with Playwright MCP
`browser_run_code_unsafe(filename)`. Asset regeneration uses Pillow through
`scripts/prepare-performance-assets.py`; generated assets and the Inter license
are checked into the source tree, so production builds do not need that tool.

Raw Lighthouse reports, network logs, Chrome traces, screenshots and Nginx header
checks are under ignored `artifacts/performance/`. The comparison uses
`baseline-production.report.json`, `final-comparable-production.report.json`,
`baseline-production-browser.json` and `final-production-browser.json`.
MCP output is saved as `final-mcp-mobile.json` and `final-mcp-desktop.json`.
