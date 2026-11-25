# Robo-bear verification

The mascot implementation and functional checks are complete. The strict
four-100 Lighthouse gate remains **uncertified on the final revision**; its next
benchmark is deferred until the user provides a VM. Earlier
audits reached four 100s on desktop and a mobile median of four 100s, but later
repeats did not reproduce that Performance result. Every final audit measured CLS 0.

## Movement continuity pass

Performance benchmarking is deferred until the user supplies a separate VM.
The movement pass fixes a reproduced ~180px flight-to-perch jump caused by
measuring the chat during its entrance scale and resetting position on landing.
The landing target now comes from the untransformed fixed frame. A single
momentum-preserving trajectory handles the arc, banking and braking; arrival
follows its final animation frame. Resize adjustments use springs, and joint
loops/reactions retain their current angles. Landing adds a small 2.5px settle.

`verify-mascot-motion.browser.js` samples rendered transforms at animation frames
for desktop/mobile cold entrances, fall reversals, rapid flight-close-open and
viewport changes. Checks measured less than 0.5px between the last flight frame
and first seated frame. The full mascot check still verifies final geometry,
chat feedback, cancellation, scenarios, reduced motion and zero startup CLS.

## Current evidence

| Requirement | Evidence |
| --- | --- |
| Framework and routing discovery | Vite 7 / React 19 / React Router; `SiteControls` owns the drawer and lazy `ViniJrWidget`; Motion 12 was already installed. |
| Custom SVG rig, palette and explicit pivots | `RoboBearSvg.tsx`: named FX, head, ears, torso, arms and legs, 96×96 geometry, discrete visor expressions and four velocity-driven paw plumes. Clean desktop/mobile screenshots in `artifacts/mascot/`. |
| Priorities and cancellation | `verify-mascot-machine.ts` checks open/close, stale arrivals/cooldowns, reaction priority and non-repeating selection. Movement effects abort every owned wait and animation on a mode change. |
| Real chat lifecycle | `verify-mascot.browser.js` submits intercepted successful and failed requests, verifies thinking and the 2.8s bulb, and reopens a still-pending request. No live assistant requests are sent. |
| Geometry and input | Browser checks assert 1px torso overlap, feet over the border, badge clearance, 48px close-button clearance, resize tracking, click and keyboard reactions, mid-flight closure and cooldown interruption. |
| Desktop director | Five declarative scenarios, visible-anchor tracking, weighted non-repeating selection, 8–14s scheduling, two-card adjacency and card-edge clipping. Browser checks cover each scenario; the final check also waits for an automatic scheduled scene. |
| Mobile and reduced motion | Browser checks cover a 390×667 viewport, a complete interval without mobile roaming, static reduced-motion seating, completion feedback, and immediate reduced-motion dismissal. Anchor observers are disabled for these guards. |
| Loading and layout | Idle dynamic import with 1500ms timeout/fallback; no initial bear HTML; fixed portal, transform/opacity movement, viewport clipping, no scroll/frame layout reads in mascot code. Desktop/mobile Lighthouse CLS = 0. |
| SPA navigation | Browser check navigates to the blog and returns through the real assistant-action handler, retains the mascot instance, then verifies automatic and manual roaming against newly mounted anchors. |
| Debugging | With `VITE_APP_ENV=development`, `?mascotDebug=1` exposes poses, expressions, reactions, chat events and all scenarios, with a pause control for the automatic scheduler. |
| Page illustrations | The opportunities card opens the assistant from its guide illustration. The achievement highlights feature a celebratory still. Both illustrations are sized in the prerendered markup. |
| Existing UI regression | Showcase modal checks passed for mobile/desktop and light/dark, including zoom, reduced motion and focus restoration; gallery navigation, keyboard controls, retained state and autoplay checks passed at 390px and 1440px. Hydration checks cover all five locales, theme and language controls, queued early clicks, no-JavaScript content, and map activation on scroll. |
| Build and types | Production SSG build passed. Full TypeScript check has the same existing errors as clean HEAD; no new diagnostic signatures. |

## Earlier local Lighthouse evidence and limits

The API accepts `http://localhost:5173`; the `127.0.0.1:4173` preview origin is
rejected by CORS. Read-only API probes verified this. A production preview on the
accepted origin removed the Best Practices failures without changing API settings
or hiding console errors. Audits use Lighthouse 13.6 and clean Chrome 157
instances. No browser tests, builds or type checks run concurrently with the final audits.

The earlier accepted-origin audits used Lighthouse's unmodified default mobile and
desktop presets, including their network, CPU, viewport and user-agent settings.

| Device | Performance | Accessibility | Best Practices | SEO | TBT | CLS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Earlier local desktop | 99 | 100 | 100 | 100 | 73.5ms | 0 |
| Earlier local mobile (after idle pause) | 99 | 100 | 100 | 100 | 147.5ms | 0 |

Those desktop FCP/LCP: 0.41s/0.59s. Those mobile FCP/LCP: 0.94s/0.94s.
Before the final heading-visibility guard, a three-run mobile series scored
**99, 100, 100**, with TBT **99.5ms, 77.5ms, 90ms**; desktop scored four 100s.
After that guard, mobile series scored **99, 94, 78**, then **99, 99, 84**;
another run after an idle pause scored **99**. These reports are all retained.
Large timing variation also appears in unchanged initial document rendering;
desktop app activity was observed during the later series, but the cause has
not been isolated. The final revision therefore cannot be certified against
the strict Performance 100 requirement from this evidence.

Accessibility, Best Practices and SEO were 100 in every final run; CLS was
always 0. No audits were skipped and no throttling settings were weakened.
The earlier ~10.7KB gzip mascot chunk was absent from those long-task lists.
The movement pass builds to 11.26KB gzip and has not been benchmarked on the VM.
These are local lab measurements, not production field Core Web Vitals.

Initial desktop audits timed out in `ImageElements` while reading CSS sizing for
Leaflet tiles. Clean HEAD reproduced the same timeout. Giving generated tile
images HTML dimensions matching `getTileSize()` lets full desktop audits finish.
The activity spinner's inline baseline caused a small existing layout shift;
flex alignment removes it. Deferring off-screen Embla initialization until the
gallery is needed reduced mobile blocking time; leaving and returning preserves
its instance and selected slide, as verified by the gallery regression check.
The mobile map began at y=913.5, below the 823px viewport, but a 120px preload
margin still initialized Leaflet during startup. The static preview now remains
until the map enters the viewport; the mobile hydration check verifies activation
on scroll and explicit dimensions on the generated tiles.

A controlled earlier comparison at the same 360px mobile viewport and API
settings measured clean HEAD at 97/97/100/100, TBT 183.5ms, CLS 0, and the mascot
build at 98/100/100/100, TBT 152.5ms, CLS 0. This supports no observed regression
in that pair; it does not establish a reliable final four-100 gate. Accessibility
fixes include the visible locale code in its button name and contain section
paint so off-screen intrinsic sizing cannot overlap adjacent section targets.

Reports and browser logs are stored under the ignored `artifacts/mascot/` folder.
See the mascot README for repeatable functional verification commands.
