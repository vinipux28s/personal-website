# Robo-bear verification

The current canvas pass has full-frame artwork for each scene. The Lighthouse
results below describe earlier revisions of the mascot.

## Movement continuity pass

Performance benchmarking is deferred until the user supplies a separate VM.
The movement pass fixes a reproduced ~180px flight-to-perch jump caused by
measuring the chat during its entrance scale and resetting position on landing.
The landing target now comes from the untransformed fixed frame. A single
momentum-preserving trajectory handles the arc, banking and braking; arrival
follows its final animation frame. Resize adjustments use springs. The landing drawing and a small 2.5px settle
carry the bear into its seated pose.

`verify-mascot-motion.browser.js` samples rendered transforms at animation frames
for desktop/mobile cold entrances, fall reversals, rapid flight-close-open and
viewport changes. Checks measure the distance between the last flight frame
and first seated frame. The full mascot check also verifies final geometry,
chat feedback, cancellation, scenarios, reduced motion and zero startup CLS.

## Current evidence

| Requirement | Evidence |
| --- | --- |
| Framework and routing discovery | Vite 7 / React 19 / React Router; `SiteControls` owns the drawer and lazy `ViniJrWidget`; Motion 12 was already installed. |
| Complete drawings on one canvas | `MascotCanvas.tsx` draws complete 96px poses, velocity-driven plumes, and chat feedback. The browser check samples flame pixels and verifies that the bear has a single canvas. |
| Priorities and cancellation | `verify-mascot-machine.ts` checks open/close, stale arrivals/cooldowns, reaction priority and non-repeating selection. Movement effects abort every owned wait and animation on a mode change. |
| Real chat lifecycle | `verify-mascot.browser.js` submits intercepted successful and failed requests, verifies thinking and the 2.8s bulb, and reopens a still-pending request. No live assistant requests are sent. |
| Geometry and input | Browser checks assert 1px torso overlap, feet over the border, badge clearance, 48px close-button clearance, resize tracking, click and keyboard reactions, mid-flight closure and cooldown interruption. |
| Desktop director | Five declarative scenarios, visible-anchor tracking, weighted non-repeating selection, 8–14s scheduling, two-card adjacency and dedicated top and side peek drawings. Browser checks verify fixed card registration and painted paw contact for all three edges. Browser checks cover each scenario; the final check also waits for an automatic scheduled scene. |
| Mobile and reduced motion | Browser checks cover a 390×667 viewport, a complete interval without mobile roaming, static reduced-motion seating, completion feedback, and immediate reduced-motion dismissal. Anchor observers are disabled for these guards. |
| Loading and layout | Idle dynamic import with 1500ms timeout/fallback; no initial flying rig markup; fixed portal, transform/opacity movement, viewport clipping, no scroll/frame layout reads in mascot code. Desktop/mobile Lighthouse CLS = 0. |
| SPA navigation | Browser check navigates to the blog and returns through the real assistant-action handler, retains the mascot instance, then verifies automatic and manual roaming against newly mounted anchors. |
| Debugging | With `VITE_APP_ENV=development`, `?mascotDebug=1` exposes poses, expressions, reactions, chat events, all scenarios, playback controls, and a pause control for the automatic scheduler. |
| Page illustrations | The achievement highlights reserve space for the decorative celebratory pose in the prerendered page. The Available for Work card contains text and actions. The dock opens chat. |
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

## Visual review for the raster bear

Run the capture command in the mascot README. Review the desktop, mobile,
and reduced motion clips beside their named stills. Automated checks cover
geometry and behavior. Use the clips to make the visual calls below.

| Pass | Look for | Send back for revision when |
| --- | --- | --- |
| Character | At button size, ears, eyes and cheeks read on both themes. At chat size, the paws connect to the suit and the same bear is recognizable. | The face looks blank, sprites show halos, or the joints look detached. |
| Timing | The bear launches from offscreen or interrupts its current scene, banks, slows in time to plant its seat, and exits cleanly. Inspect launch, contact and interruption at normal and reduced playback speeds. | A pose pops, a jet disconnects, or the bear jumps position during the handoff. |
| Story | The dock opens chat and the perched bear attends to the question. The bulb and smile appear with the reply. The highlights pose reads as celebration. | The bear competes with the content, blocks a control, or celebrates before a successful reply. |
| Fallback | Reduced motion uses immediate static seating. The achievement illustration and canvas fallback remain legible at mobile width. | Movement continues with reduced motion enabled or art pushes content aside after loading. |

See [the site-wide mascot test plan](./MASCOT_TEST_PLAN.md) for repeatable cases and expected results.

The local capture intercepts chat requests. Compare successive runs using the
same viewport, theme and fixture. Keep the frame-sampled continuity check and
the hydration CLS check as separate gates. Capture traces and run Lighthouse
without video recording when evaluating performance.

### Cartoon production pass

1. Establish the silhouette, palette and contours in a three-pose model sheet.
   Compare standing, lift-off and the seated grin at page size.
2. Use the model sheet to produce an ink-and-paint cutout atlas. Trim each part
   to the alpha bounds and export transparent WebP. The four production parts
   are in `public/mascot/`.
3. Assemble the pieces on the shared 96px rig in `mascot-art.css`. Keep brow,
   eye, and mouth shapes independent so the same drawing can act through the sequence.
4. Review the dock activation as a short sequence. Look for a held standing
   pose before ignition, the bend of the legs in the climb, a small squash
   at seat contact, and the open grin after the answer. Step through the
   exported clips before checking the real-time version.

<details>
<summary>Built-in image generation prompts</summary>

**Model sheet**

Use case: illustration-story. Create an original 2D cartoon animation MODEL SHEET for a lovable little space bear named Vini Jr. Show three full-body key poses of precisely the same character at the same scale in a single horizontal row, well separated: left standing with a little knowing smile and one brow raised, center lifting off with one knee up and focused eyes, right a seated delighted squint. Clear blank light warm neutral background, no text, floor, props or shadow outside bear. Aim for the exact medium of a hand-drawn TV cartoon cel: committed loose dark-indigo contour lines with gentle line weight changes; rich simple flat painted color fills; one clean-edged cool shadow tone tucked under muzzle and at one side of body plus a single sparse hand-painted accent shape. Absolutely no 3D rendering, lighting gradients, gloss, plastic, airbrushing, busy detail or surface texture. Warm and endearing, a little mischievous. Bold silhouette that will read at 72 pixels: a very large slightly asymmetrical cornflower-blue pilot hood with two circular bear ears, small warm peach ear centers, ivory bean-shaped exposed face, well spaced dark oval eyes plus very small pupils and expressive brows, tiny nose, broad grin, short pear-shaped blue suit with ivory belly patch and one cyan square on chest, small pale lavender mittens, stubby indigo boots with cornflower toe caps. The colored shapes describe volume like cels in a 2D animated short. Keep face distinctive, sweet and simple. Human animation studio character development art.

**Cutout atlas**

Use case: illustration-story. Using the attached Vini Jr. cartoon space bear model sheet as the character reference, create the final production CUTOUT parts for the SAME character, seen straight-on for 2D TV cartoon animation. 1:1 transparent square. Strict 2x2 grid with empty transparent gutter, ONE item in each cell with at least 8% padding around each item. TOP LEFT: completely isolated head ONLY, about 1.27 times as wide as it is tall, with big blue hood, round peach-centered bear ears, one little right-side swoop of the hood, balanced front-view ivory bean-shaped face, tiny navy nose low on the face, and two tiny peach cheek dashes on sides. IMPORTANT: absolutely blank throughout the eye area and blank under the nose. No eyes, no brows, no mouth; animator draws moving expressions in those spaces. Ivory occupies most of the lower 70 percent of head. TOP RIGHT: isolated round torso ONLY, about 1.24 times as wide as it is tall, tucked shoulders and small pear-shaped body, warm ivory belly patch, small bright flat cyan square chest badge. BOTTOM LEFT: one isolated curving arm, shown with shoulder UP on the right and soft lavender mitten DOWN on the left, width about 0.60 of height. BOTTOM RIGHT: one isolated left boot and short shin, pointing slightly to the lower left, width about 0.76 of height. Use the reference's matte, brighter cornflower blue, warm ivory, peach, lavender, dark indigo and clear thick ink outline with a single dark blue hard-edged shadow shape per part. Exact look is clean ink-and-paint from a hand-drawn cartoon, intentionally subtle line weight variation. No gloss, airbrush, soft gradients, rendered lighting, accessory, separate marks, labels, sheet dividers, checkerboard, scenery, texture flecks or drop shadow. Transparent alpha outside parts. Work at strong clean silhouette and make the pieces consistent when assembled.

</details>
