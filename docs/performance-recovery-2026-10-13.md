# Portfolio performance recovery — 2026-10-13

The checkout changed after the preceding audit. Merge `a4ace95` retained the
optimized commits in history but removed their implementation from the working
tree. At `655a469`, `npm run build` ran ordinary Vite, the entry eagerly mounted
the SPA, and static rendering, native controls, font/image assets and independent
islands were absent. The former 90-point result described `d1e757c`, not this
later checkout.

This change recovers the lost frontend pipeline, fixes the timeline's theme flash,
and eliminates redundant startup work. The latest Atomity/Coding Kids entries,
translations, CV HTML/JavaScript/PDF and current project data remain unchanged.
Backend files are unchanged by this recovery.

## Final measured results

Lighthouse CLI 13.5.0 / Chromium 153.0.8010.12, cold cache/storage, mobile
412 × 823, DPR 1.75, simulated 150 ms RTT, 1,638.4 Kbps and 4× CPU slowdown.
Audits ran sequentially, after builds/typechecking/browser suites completed.
User applications were not closed. Some reports warn about a slower-than-expected
host CPU; every consecutive run is retained rather than selecting favorable runs.

The primary entry comparison below uses `/` for both builds. The final root
redirects to `/en/`; direct language entry is reported separately.

| Metric | Current-checkout baseline median (range) | Final root median (range) | Delta (%) | Status |
| --- | --- | --- | --- | --- |
| Lighthouse | 28 (27–30) | 98 (97–98) | +250.0% | Median meets 98–100; two runs score 97 |
| LCP | 10,582.8 ms (10,416.1–11,404.9) | 2,191.7 ms (2,121.2–2,197.5) | −79.3% | Original ≤1.2 s target unmet |
| TBT | 2,643.5 ms (1,855–4,709) | 0 ms (0–12) | −100% | All five root runs meet ≤200 ms |
| CLS | 0 (0–0) | 0 (0–0) | 0% | Zero in navigation audits |
| Local document TTFB | 6 ms (4–64) | 10 ms (7–12) | +66.7% | All final runs below 200 ms |
| Transferred bytes | 2,824,632 (1,745,906–3,024,043) | 195,311 (constant) | −93.1% | Includes both documents across redirect |

| Direct `/en/` metric | Final median | Range | Status |
| --- | --- | --- | --- |
| Lighthouse | 94 | 89–99 | 98–100 target unmet |
| LCP | 1,661.6 ms | 1,583.1–2,018.5 | Maintains iteration's ~2.1 s; original 1.2 s unmet |
| TBT | 191.5 ms | 18–290 | Median meets ≤200 ms; two runs exceed it |
| CLS | 0 | 0–0 | Zero in all five navigation runs |
| Local document TTFB | 21 ms | 13–25 | Below 200 ms |
| Transferred bytes | 139,851 | Constant | Compact single-document startup |

| Run | Direct score | Direct LCP / TBT (ms) | Root score | Root LCP / TBT (ms) |
| --- | --- | --- | --- | --- |
| 1 | 89 | 2,018.5 / 290 | 97 | 2,121.2 / 0 |
| 2 | 92 | 1,869.2 / 213 | 97 | 2,190.8 / 12 |
| 3 | 98 | 1,583.1 / 45 | 98 | 2,191.7 / 0 |
| 4 | 99 | 1,661.6 / 18 | 98 | 2,197.5 / 1 |
| 5 | 94 | 1,658.0 / 191.5 | 98 | 2,194.6 / 0 |

Raw local evidence: `artifacts/performance/ssg/restore-655-baseline-*`,
`recovery-v3-direct-*` and `recovery-v3-root-*`, including trace/devtools logs and
summary JSON. These artifacts are ignored; the tables retain reviewable results.
Lighthouse warns about redirect navigation; its optional Lantern insight analysis
can fail on multi-navigation paths. Root and direct results are not pooled.

Earlier recovery iterations are also retained. Their direct score/TBT medians
were 98/50 ms and 95/146.5 ms; root medians were 75/696.9 ms and 96/97.8 ms.
The final series above takes precedence. Different score ranges across these
series demonstrate remaining environment/measurement variability, not evidence
that every startup task is universally below 50 ms.

## Changes

- Recover Vite's private server build, five prerendered language documents,
  hashed WebP/font assets, critical CSS, native shell and independently activated
  React roots. Portfolio homepages use language prefixes; blog/admin/issues/OAuth
  keep their endpoint paths. Build-time fetch remains forbidden.
- Make the timeline use root theme CSS and frozen inactive-pane palettes. Remove
  its React theme subscription/local `data-theme`, and remove opacity-zero row
  entrance animations. The same colors apply before and after hydration; filters,
  disclosure transitions, keyboard behavior and existing appearance remain.
- Reuse the prerendered About position/navigation state instead of mutating styles
  and reading scroll geometry again at startup. Skip redundant preference writes.
  Deep links still connect their island before modal hydration; explicit section
  fragments take precedence over search, and language actions preserve selection.
- Root entry contains a complete English `noscript` fallback with its CSS. With
  JavaScript enabled it redirects without painting that fallback, preloading its
  resources or downloading a second app entry. All five language documents still
  render immediately and activate their native controller normally.
- Recover viewport-triggered map loading, form-intent CAPTCHA, paused hidden
  effects, public activity fetching and the compact bento. Activity still shows
  its loading animation and grows naturally; no fixed 244 px reservation.

## Trace and interaction evidence

The earlier native trace contained a 119.6 ms layout task: JS yielding alone does
not split browser layout work. Final CDP traces record one startup task before
FCP in each profile: 104 ms unthrottled, 69 ms at real 4× CPU slowdown. Neither
profile recorded a startup long task after FCP. These are samples, not a universal
absence of long tasks. CDP FCP was 1,367.0 ms unthrottled and 521.3 ms at 4×;
observed LCP was 1,368 and 2,624 ms respectively. Real CDP slowdown and simulated
Lighthouse timing are distinct measurements.

Unthrottled Event Timing samples: theme cycles 40/40/40 ms; Background 32 ms,
Projects/Vault/Contact 24 ms each; About 40 ms. The next paint shows control
feedback before deferred palette/pane work; it does not measure completion of
the 180 ms transition. Other actions exceed 50 ms: status open/close 56/72 ms,
contact open 200 ms. At 4× CPU, the maximum sampled interaction was 392 ms.
Production field INP remains unmeasured.

Traces: `artifacts/performance/recovery-final-{normal,cpu4}-{browser,trace}.json`.
Lighthouse/Chrome DevTools/Playwright MCP connectors were unavailable for this
iteration; the existing CLI and local Playwright/CDP tools were used instead.

## Validation and limits

- Complete static build passed. All five languages and root remain readable
  without JavaScript; no homepage markup appears on SPA routes.
- Sixteen SSG groups passed: saved/explicit locale, blocked storage, query/hash,
  OAuth cleanup, authentication preservation, early actions, retained nodes and
  language cycling. Deep project/issue links and assistant language selection
  preserve their destinations.
- Ten delayed-hydration theme cases passed across five locales and both themes:
  correct initial ink, identical post-hydration color, all rows at opacity 1,
  retained headings and no hydration warnings.
- Progressive widgets, project/issue links, system-theme/wheel navigation and
  delayed/failed/empty/three-article activity fixtures passed. Compact grid height
  measured 457.5 px in the local pinned browser; the older MCP reference was
  455.1 px. Bounds checks allow less than 3 px for browser font/emoji metrics.
  Hero layout/CSS/font sources were not resized. Activity loading height is 68.5 px.
- Background filters/disclosures, new roles, 40 locale/theme/viewport cases,
  reduced motion, narrow/zoom layouts, long/empty fixtures and visitor/admin blog
  checks passed. Assistant action parsing and five-language blog navigation,
  persisted chat/draft/conversation, toolbar state and return/back fixtures passed.
  The scoped premium static audit reports zero findings.
- Nginx 1.28.3 syntax/delivery passed: gzip, no-cache HTML, immutable hashed assets,
  security headers, missing-assets 404, private manifest 403 and server bundle 404.
  Alpine image validation was not rerun; production deployment is separate.
- Full TypeScript checking reports the same 88 existing diagnostics. None names
  the new bootstrap/theme/island implementation files. This is not a clean
  repository-wide typecheck.

Live article insertion and status data can still cause shifts under the selected
natural-height layout. Zero navigation CLS does not guarantee zero production
CLS. The merge also removed backend assistant-knowledge implementation; that
separate backend recovery is outside this frontend performance change.
