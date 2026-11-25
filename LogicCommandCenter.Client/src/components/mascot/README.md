# Vini jr.

`SiteControls` owns open state and passes request progress from `ViniJrWidget`.
Only a successful, non-aborted stream completion increments `completed`; failed
requests return to idle without a lightbulb. `MascotLoader` imports the overlay
from an idle callback (1500ms timeout/fallback), with no server markup.

`useMascotMachine` owns priority and interruption. Each movement effect owns its
animations, waits and observers; changing mode aborts that entire effect. Cute
reactions are transient overlays on the current perch. Page visibility, viewport
and motion-preference changes cancel roaming. Mobile and reduced motion do not
install anchor observers. A fixed body portal at z-index 41 sits above chat (40)
and below dialogs. Only the bear button accepts pointer input.
The project's reactive reduced-motion hook also handles preference changes while
the page is open. Anchor discovery observes the stable app root so assistant
navigation from the blog back to the portfolio discovers the new cards.

The opportunities card and achievement highlights have static illustrations
exported from the same rig. They reserve their space in the initial document
and use no animation code. The opportunities illustration sits inside the
localized button that opens the actual assistant.

Add scenarios with a single `MascotScenario` object in `scenarios.ts`, combining
`fly`, `perch`, `peek`, `hide`, `hop`, `hover`, and `depart`. Optional `adjacent`
requires two cards in a row. Selection excludes the previous scenario and uses
weights; no eligible anchor means retry at the next 8–14s interval. Attach
`data-mascot-anchor` to real cards to make them available. Peeks use a static
viewport clip matching the card boundary, leaving the card surface untouched.

The rig uses a 96×96 coordinate system. Its seat is y=70; feet reach y=88. Every
joint has an explicit view-box pivot (both Motion origin axes are set so its
SVG fill-box default cannot replace the joint). Flame mounts follow the same shoulder/hip
rotations as their paw nozzles. Flame scale/opacity follow Motion velocity
values without React renders. Geometry is measured only before transitions or
through debounced drawer resize notifications. The untransformed fixed chat frame
provides the landing target while the drawer scales in; the bear never retargets
with a position reset on arrival. A single momentum-preserving trajectory drives
position and banking, brakes to zero speed, and completes on the final animation
frame. Powered flight takes about 24% longer than the initial timings. The
plumes build at launch and taper during braking. Resize adjustments use
interruptible springs. A small landing settle and
continuous head/leg loops connect flight with the seated pose. Scrolling cancels card scenes
without measuring layout.

Set `VITE_APP_ENV=development` in the repository root `.env` and restart Vite,
or run `VITE_APP_ENV=development npm run dev` from the client directory.
For Docker Compose, set the same variable and rebuild the client. For a static
preview, set the variable when building. An unset value or `production` keeps
the panel off.

Open `/en/?mascotDebug=1` to test all arm/leg poses, eyes, both reactions, real chat
open/close, thinking/ready previews, and all five scenarios. Pause automatic
roaming to test one scenario at a time. Scenario previews
require closed chat, desktop, motion enabled, and visible cards; hopping needs
two adjacent cards. “Reset preview” restores automatic expressions. Debug text
is development tooling; visitor-facing button labels use the five site locales.

Run from the client directory:

```sh
node --experimental-strip-types scripts/verify-mascot-machine.ts
VITE_APP_ENV=development npm run build
PLAYWRIGHT_MODULE_PATH=/path/to/playwright CHROME_PATH=/path/to/chrome \
  node scripts/run-browser-checks.mjs verify-mascot.browser.js verify-mascot-motion.browser.js
```

The browser check covers actual successful/failed requests, header clearance,
resizing, rotating paw/flame alignment, rapid open/close, stale cooldown
cancellation, every scenario, keyboard
reactions, SPA navigation, zero startup CLS, mobile parking and reduced-motion
feedback. Reduced-motion checks require seating/dismissal within 250ms and verify
that SVG limbs remain static. Use a production preview
at port 4173. API traffic is intercepted by the check; no messages are sent to a
live assistant.

`verify-mascot-motion.browser.js` samples rendered transforms on animation frames
at desktop and mobile sizes. It checks cold drawer entrances, fall reversals,
rapid flight/close/open interruptions and viewport changes for position jumps.
Its animation-frame geometry reads are test instrumentation, not runtime code.
