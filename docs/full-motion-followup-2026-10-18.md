# Full portfolio motion follow-up — 2026-10-18

The user clarified that the missing effects concern **all animations**, rather
than hover states alone. Runtime changes are committed as `1b8dfe8`, extending
commits `52832bc` and `3908036` on
`fix/production-animations`. The supplied deployed URL was checked again: its
original waves/pulses still run in a fresh browser context, but it does not yet
contain the preceding restoration's `data-portfolio-hover` markers. No push,
merge or deployment was performed in this follow-up.

## Restored behavior

- The native navigation moves its existing shared highlight on pointer/keyboard
  selection, returns it to the active item on dismissal, and recalculates its
  geometry on resize. Only the transform animates between the measured bounds.
- Navigation descriptions animate in and out; their accessible references and
  hidden state follow the visible state. Controls retain pressed feedback and
  their opening/closing rotation. Theme colors retain CSS transitions.
- Hero cards and section content retain entrance movement through transform-only
  CSS. Their text and cards stay at opacity one throughout; there is no hidden
  initial hero or section-loading state, and no card resizing.
- `AnimatePresence initial={false}` suppresses only each widget's first render.
  Newly inserted carousel words, filtered achievement rows and hover details
  regain their transitions after interaction.
- Inactive, hidden-document and reduced-motion word carousels render a static
  word and stop the timer. Leaving mid-transition cannot leave a pending animated
  word mounting into a detached template.
- A shared `useSyncExternalStore` preference hook replaces Motion 12.23's
  mount-only preference snapshot in portfolio consumers. It has a matching server
  snapshot and reacts when reduced motion is enabled **or disabled** without a
  reload. Native CSS/WAAPI effects also respect that preference.

## Matched five-run local audit

Before: committed `3908036` production build. After: the final build containing
this follow-up. Both used `http://127.0.0.1:4173/en/`, Lighthouse 13.5.0,
Chromium 153.0.8010.12, CLI-compatible chrome-launcher, cold browser/cache,
412×823, DPR 1.75, simulated 150 ms RTT / 1,638.4 Kbps / 4× CPU. No builds or
browser test suites ran during the audit series. All runs were retained.

Values are **median (minimum–maximum)**; percentage deltas use the medians.

| Metric | Baseline | Final | Delta | Status |
| --- | --- | --- | --- | --- |
| Lighthouse performance | 90 (86–90) | 90 (90–100) | 0% | Consistent 98–100 not met |
| LCP | 1,665.5 ms (1,659.0–1,847.8) | 1,583.9 ms (1,580.2–1,661.0) | −4.9% | ≤1,200 ms not met |
| TBT | 48 ms (23–409) | 0 ms (0–0) | −100% | ≤200 ms in all final runs |
| CLS | 0 (0–0) | 0 (0–0) | Unchanged | Zero in all local runs |
| Document response, Lighthouse server audit | 18 ms (14–166) | 13 ms (8–14) | −27.8% | Local server target met |
| Transferred bytes | 140,003 (constant) | 140,773 (constant) | +0.55% | +770 bytes |
| Speed Index | 11,684.2 ms (4,522.0–12,013.1) | 12,599.8 ms (1,425.4–12,629.0) | +7.8% | Remaining score limitation |

The median Lighthouse score remains 90; the single 100-point run is not a claim
of consistent target compliance. Speed Index remains highly variable in these
headless captures. Startup still avoids React, Leaflet and CAPTCHA on mobile.
These measurements validate the local production build, not a new deployment.
The earlier [deployed audit](production-motion-audit-2026-10-17.md) remains the
production evidence; its live activity insertion can cause nonzero CLS under
the user's chosen natural-height layout. Field INP is not measured here.

The final ordinary CDP trace used 390×844, DPR 1, cache disabled and no CPU or
network throttling. Observed LCP was 448 ms, actual local navigation TTFB 11 ms,
and the seven-second startup sample contained no long tasks. Controls opening
took 32 ms; theme samples were 40 / 40 / 48 ms; section samples were
40 / 24 / 24 / 24 / 32 ms. Status opening/closing were 104 / 72 ms and quick
contact opening 176 ms. These remain lab interaction samples: the universal
50 ms interaction target is not met, and these timings must not replace the
simulated Lighthouse series or be presented as deployed results.

## Verification

- Production client/SSR build and all five generated language pages passed.
- Expanded `verify-native-motion.browser.js` passed at desktop and mobile widths:
  four visible hero entrances before app JavaScript, hover/tap feedback, actual
  moving highlight, tooltip dismissal, control rotation, section transition,
  footer pulse, word entrance, filtered-row entrance, live preference stop/resume,
  and navigation away during an active word transition.
- Initial reduced-motion hydration passed for all five languages, with fully
  visible achievement rows and no hydration/page errors. The particle resize
  regression also passed.
- Playwright MCP confirmed the moving highlight and localized tooltip in German.
- Existing progressive loading, UI-state and all 16 SSG verification groups
  passed. No section skeletons returned. The desktop bento remains **457.5 px**
  and the activity spinner retains its natural **68.5 px** height. Empty, failed
  and three-article fixtures, mobile widths, system themes and wheel navigation
  passed.
- Screenshot checks wait for deliberate theme transitions to settle before
  capturing their final palette.
- Full TypeScript still reports 88 diagnostics, including the existing
  `NodeJS.Timeout` typing issue in `ProjectSlider`. The design detector reports
  the existing wordmark max-width transition.
  The scoped premium audit retains five existing findings in untouched Primer
  wrappers and scrollbar styling. Neither is presented as a clean full-project
  static check.

Evidence is retained under ignored `artifacts/performance/`:

- `ssg/full-motion-baseline-20261018-{1..5}.*`
- `ssg/full-motion-final-20261018-{1..5}.*`
- `full-motion-build-20261018.log`
- `full-motion-checks-20261018.log`
- `full-motion-typecheck-20261018.log`
- `full-motion-design-check-20261018.json`
- `full-motion-ui-audit-20261018.json`
- `full-motion-settled-screenshots-20261018.log`
- `full-motion-final-20261018-{browser,trace}.json`

Run the expanded browser checks with the existing local runner or Playwright MCP;
use the existing `audit-deployed.mjs` and `profile-performance.mjs` for repeatable
measurements. No dependencies, backend contracts or deployment settings changed.
