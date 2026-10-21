# Docker production motion fix — 2026-10-18

Section navigation now slides the outgoing and incoming panels together, including
About → Contact, without crossing empty panes. TOC highlights and descriptions
animate in the static production shell. Particle effects and compact card geometry
are preserved. These changes are validated locally; updating the hosted preview
requires deployment of this branch.

## Reproduction and changes

The supplied recording shows `fix-production-animations.preview.oleksandr-vinichenko.xyz`.
That deployment already contains the preceding native highlight implementation;
the problem cannot be dismissed as an older deployment or reduced-motion setting.

Baseline: commit `71a9e13`, built with the actual Node Alpine/Nginx Dockerfile.
The new playback regression fails on this image: About → Contact has intermediate
frames with no portfolio pane under the center of the viewport. The former 180ms
strip transition crosses three hidden, detached panes, and the first island can
evaluate/hydrate while that brief transition is running.

The fix addresses these paths:

- **Section continuity:** animate only two viewport surfaces with transforms for
  420ms. Retain outgoing content until `Animation.finished`, replacing the fixed
  200ms teardown timer. Distant destinations travel one viewport, never through
  hidden placeholders. Queue the latest click and consume wheel packets during
  motion so repeated events cannot restart or skip slides.
- **Main-thread work:** start destination widgets after the movement settles.
  Skip attachment into detached templates. Keep observing the map preview until
  attachment succeeds, allowing retry after navigating away during its download.
  A held-download regression fails without that retry and passes with it.
- **TOC feedback:** move the shared highlight toward the requested destination
  immediately, animate description text changes, and respond on pointer entry.
  Keep labels above the highlight even when a pressed link creates a stacking
  context. Reduced motion finishes current slides and cancels decorative motion.

No dependency, bento dimension, activity height reservation, backend contract or
deployment configuration was changed.

## Cold mobile Lighthouse comparison

Five cold browsers per version, Lighthouse 13.5.0 / Chromium 153.0.8010.12,
412×823, DPR 1.75, simulated 150ms RTT / 1,638.4 Kbps / 4× CPU.
Both serve direct `/en/` documents from Nginx, using the existing Docker API proxy
and a corresponding same-origin public API build URL. Runs are sequential, with
other automation pages idle. Values are medians with min–max ranges.

| Metric | Baseline | Final | Delta | Status |
| --- | --- | --- | --- | --- |
| Performance | 90 (90–100) | 100 (90–100) | +10 points / +11.1% | Median target met; consistent 98–100 unmet |
| LCP | 1,579.8ms (1,578.5–1,654.0) | 1,653.8ms (1,653.0–1,655.4) | +4.7% | ≤1.2s unmet |
| TBT | 0ms (0–19) | 0ms (0–0) | Both medians zero | ≤200ms met |
| CLS | 0 (0–0) | 0 (0–0) | No change | Met in this five-run suite |
| Document server response | 6ms (6–10) | 6ms (5–9) | 0% | Fast local server processing |
| Transferred bytes | 143,426 | 143,796 | +370 / +0.26% | Startup remains compact |
| Speed Index | 12,003ms (1,404–12,553) | 2,312ms (1,471–12,249) | −80.7% | Still volatile |

Scores in order: baseline **90, 100, 90, 100, 90**; final **100, 90, 90, 100, 100**.
All five runs are included. Score variation persists with zero final TBT; the
remaining Speed Index variance must not be attributed to hydration blocking.
The measured mobile LCP node is the hero paragraph, rather than the portrait.
In the DPR 1 CDP trace, the selected 144w portrait candidate and Inter font receive
High network priority.

Evidence: `artifacts/performance/ssg/docker-motion-baseline-api-20261018-{1..5}.*`
and `docker-motion-verified-final-20261018-{1..5}.*` (JSON, HTML, trace and network log).
Exploratory `docker-motion-baseline-*` and `docker-motion-final-api-*` sets were
superseded by the correctly configured comparison and final map-retry build;
they are retained and excluded from this table. Fresh root-redirect performance
runs and a hosted deployment of this patch were not measured. Root routing and
all language documents were exercised by the browser suites.

## Actual CDP traces and interaction limits

Separate ordinary-network traces use 390×844 / DPR 1 with actual CPU throttling,
not Lighthouse simulation. Normal local navigation TTFB is 8.3ms baseline and
13.6ms final; actual 4× final TTFB is 12.3ms. These meet the local ≤200ms target.
Lighthouse's simulated navigation TTFB is approximately 452ms and includes its
network model; the document-server-response audit is not full navigation TTFB.

| Action | Baseline normal | Final normal | Final actual 4× CPU |
| --- | --- | --- | --- |
| Controls open | 40ms | 40ms | 88ms |
| Theme cycle | 40 / 40 / 40ms | 40 / 40 / 40ms | 64 / 72 / 80ms |
| Background / Projects / Vault / Contact / About | 48 / 24 / 24 / 24 / 24ms | 40 / 24 / 24 / 24 / 24ms | 144 / 88 / 88 / 56 / 72ms |
| Status open / close | 80 / 56ms | 104 / 136ms | 128 / 80ms |
| Quick contact open | 160ms | 224ms | 136ms |

These are Event Timing samples, not field INP or animation durations. Native TOC
and theme actions meet 50ms in the normal trace; modal actions and actual 4× CPU
samples do not. Startup long tasks remain: baseline one 59ms task, final normal
one 88ms task, final actual 4× tasks of 62ms and 66ms. Eliminating every >50ms
startup task is not claimed.

The actual 4× trace also recorded a **0.26724 startup layout shift**, with hero
container sources, despite zero CLS in all five simulated final audits and both
normal traces. Its cause is not established here. Natural-height activity remains
intentional; neither this outlier nor future live-article shifts justify silently
resizing the bento or adding the rejected fixed activity area. Universal CLS 0
and production field INP are not claimed.

Trace evidence: `artifacts/performance/docker-motion-{baseline,final,final-cpu4}-20261018-{browser,trace}.json`.

## Production-build verification

- All five suites pass against the final Docker image: `verify-motion-playback`,
  `verify-native-motion`, `verify-progressive`, `verify-ssg`, `verify-portfolio-ui`.
  The runner now accepts `BROWSER_BASE_URL` so it tests Nginx directly.
- Playback samples every animation frame at 1440px and 390px: adjacent/far/reverse
  navigation has intermediate visible positions and no empty center frames.
  Tests cover wheel bursts, rapid clicks, description/highlight movement, labels'
  stacking, delayed contact modules, reduced motion during a paused slide, and
  leaving/returning during a held map download. Page/hydration errors: none.
- Chrome 155 additionally verifies playback; a Playwright MCP screenshot shows
  both panels during a paused mobile slide. Recordings are saved as
  `artifacts/performance/docker-motion-playback/playback-{1440,390}.webm`.
- All five languages remain readable without JavaScript. Original nodes survive
  hydration; preferences, blocked storage, early controls/status, auth restoration,
  deep links, OAuth cleanup and SPA fallback pass. Particle resizing, carousel
  words, filtered rows, pulses and live reduced-motion changes pass.
- Empty/failed/three-article fixtures preserve the **457.5px desktop bento** and
  natural loading area of approximately **68.5px**. Ready sections have no added
  section skeleton. Functional suites use read-only API fixtures; the existing
  local API image returns 404 for published articles, so this is not validation
  of the current backend blog integration.
- Alpine build and `nginx -t` pass. Five locale pages are gzip-compressed and
  no-cache; hashed assets have a one-year immutable cache. Blog/OAuth paths use
  the empty SPA, missing assets return 404, hidden manifests return 403, and
  existing security headers are present. Server-build artifacts are absent from
  the runtime image. Original user containers were preserved.
- TypeScript 6 app checking with `--ignoreDeprecations 6.0` retains the same **88**
  prior diagnostics, with no additions. The scoped premium audit retains the same
  five existing findings. DESIGN.md lint still rejects the existing `clamp()`
  frontmatter dimension and warns about a missing primary color; motion prose
  was updated without changing those tokens. None is represented as a clean
  full-project check.

Final image: `lcc-motion-check:final`,
`sha256:bfb397422603c3185802972dd81f8053a3d57370f0e9685dfc793f4617726614`.
The healthy isolated container `lcc-motion-fixed` serves `http://127.0.0.1:4301/en/`.
Build, browser, static-check and delivery logs use the `docker-motion-*` prefix
under ignored `artifacts/performance/`; no credentials are included in this report.
