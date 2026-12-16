# Vini Jr.

Opening chat shows the bear inside the header on narrow or short screens. At 768 × 760 pixels or larger, the bear sits on the panel. The chat frame follows the space above the on-screen keyboard. The animated bear uses one Retina-scaled `<canvas>` rendered by a unified organic
Bezier character engine (`mascotPose.ts` + `mascotRenderer.ts`). Vini Jr. is a
fluid, hand-drawn-feeling cartoon mechanical bear: a seamless cobalt ceramic
silhouette with glossy dome highlights, porcelain acoustic ear dishes, a curved
midnight-indigo OLED visor with luminous ice-cyan eyes and expressions, a live
telemetry chest core, compact twin aero-pack pods, and integrated palm/boot
repulsor thrusters. The achievement portrait (`art/vini-celebrate.webp`) is
exported directly from the same celebration pose.

## Renderer and registration

Edit `mascotPose.ts` to refine pose curves, squash-and-stretch, ear follow-through,
and expression timing, and `mascotRenderer.ts` to adjust the unified outer-ink
silhouette, visor graphics, thruster plumes, and chat feedback VFX.

- All animations evaluate deterministically from `(clip, elapsed, after, peek)`
  so 60 Hz playback, slow-motion (0.1×–1×), reverse, single-frame stepping, and
  freeze remain bit-exact while keeping logical `data-frame` indices synced with
  `mascotClips.ts`.
- Powered flight aligns the four palm and boot repulsor cuffs with
  `POWERED_NOZZLES` in `mascotRenderer.ts`, shooting multi-layered cyan plasma
  plumes on ignition and tapering smoothly on approach. Free-fall dims the chest
  core and puffs power-cut smoke from the four dead ports.
- The seated torso registers at `y=70` (`SEAT_Y`) with chunky rocket-boots
  dangling to `y=88` in front of the chat/card border.
- In edge peeks, the canvas stays fixed to the card at `y=64` (top), `x=54`
  (left), or mirrored `x=42` (right). The body is strictly clipped behind the
  card edge while both mittens paint over the edge with subtle contact shadows.

## Runtime

`SiteControls` owns chat visibility. Only a successful, non-aborted reply
increments the completion count. `useMascotMachine` owns priority and
interruption. The overlay loads at idle with zero external image decoding for
the live canvas. The fixed overlay retains its single interactive bear button,
localized in all five site languages.

Flight uses a continuous trajectory, banks, and tapers thrust into a bouncy
landing settle. The drawer seat is measured from the untransformed fixed chat
frame. Opening chat launches from offscreen or interrupts the bear's current
position with preserved velocity. Reduced motion seats and dismisses immediately
while retaining static chat feedback.

In the development playground, desktop roaming chooses among visible cards after 8–14 seconds and respects the
scenario's anchor count and adjacency. Scrolling, resizing, tab suspension, and
chat opening cancel active card scenes. Mobile and reduced motion skip roaming
and anchor observation.

## Preview and verification

Run with `VITE_APP_ENV=development` and open `/en/?mascotDebug=1`. The debug
panel provides the following controls.

- Pinned playback toolbar: **Freeze animation**, **Playback speed** (`1×`,
  `0.5×`, `0.25×`, `0.1×`), **Reverse** / **Play forward**, **← Frame** /
  **Frame →** single-step controls, and **Restart**.
- **Canvas sample** pose studio: interactive showcase of every state (`Idle / Wave`,
  `Seated`, `Takeoff`, `Flight`, `Hover`, `Thinking`, `Excited`, `Celebrate`,
  `Wink Dance`, `Cheek Squish`, `Free-Fall`, `Peek Top`, `Peek Side`) with a
  dark/light backdrop toggle, **Replay pose**, and **Record 3s WebM** export.
- **Mascot director**: chat lifecycle triggers, reactions, pose/eye overrides,
  automatic roaming toggle, and manual triggers for all scenarios and edge peeks.

From the client directory, run the checks against a development-enabled build
served by Vite preview on port 4173.

```sh
node --experimental-strip-types scripts/verify-mascot-machine.ts
VITE_APP_ENV=development npm run build
PLAYWRIGHT_MODULE_PATH=/path/to/playwright CHROME_PATH=/path/to/chrome \
  node scripts/run-browser-checks.mjs verify-mascot.browser.js verify-mascot-motion.browser.js verify-mascot-playback.browser.js
```

Use `node scripts/review-mascot.mjs` with the same environment to record flight,
chat feedback, peeks, and departure. See the [site-wide test plan](../../../docs/MASCOT_TEST_PLAN.md)
for the full route, animation, and interruption matrix.
