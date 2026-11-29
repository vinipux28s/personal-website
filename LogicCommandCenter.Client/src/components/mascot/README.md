# Vini Jr.

The live bear uses one canvas. Its artwork comes from complete drawings of the
approved blue bear, including takeoff, flight, powered hover, tucked hop,
landing, seated dangle, drop, thinking, celebration, and both tap reactions.
The canvas draws plumes and chat feedback with the artwork. The guide and
achievement portraits use frames from the same sheet.

## Artwork and registration

Edit `art/vini-frames.svg` to revise the drawings. Its seven-column grid uses
96 × 96 drawing units and exports at 144 pixels per cell. The ordered frame
ranges, hold times and repeat points are in `mascotClips.ts`. Export the sheet
from the art directory with ImageMagick.

```sh
magick -background none RSVG:vini-frames.svg -quality 88 -define webp:alpha-quality=100 vini-frames.webp
```

The seated art registers at y=70. In a peek the whole canvas is registered to
the selected card at y=64 for the top edge or x=54 for the left edge. The
right edge mirrors the side drawings and registers at x=42. The body mask is
part of the drawing. Reach, grip, glance, blink and release frames paint the
paws across the real card while keeping the rest behind it.

## Runtime

`SiteControls` owns chat visibility. Only a successful, non-aborted reply
increments the completion count. `useMascotMachine` owns priority and
interruption. The overlay loads at idle. The atlas decodes on chat open or the
first visible scene. The fixed overlay retains its single interactive bear
button, localized in all five site languages.

Flight uses a continuous trajectory, banks and tapers its thrust into the
landing. The drawer seat is measured from the untransformed fixed chat frame.
Opening chat with the guide in view launches from the guide position. The
guide returns after the departing bear clears the page. Reduced motion
seats and dismisses immediately while retaining static chat feedback.

Desktop roaming chooses among visible cards after 8–14 seconds and respects
the scenario's anchor count and adjacency. Scrolling, resizing, tab suspension
and chat opening cancel active card scenes. Mobile and reduced motion skip
roaming and anchor observation.

## Preview and verification

Run with `VITE_APP_ENV=development` and open `/en/?mascotDebug=1`. The director
offers chat controls, expressions, reactions, automatic roaming, each scenario
and individual top, left and right peek controls. A side peek needs visible
space beside an eligible card. Expand **Canvas sample** to see the approved
idle loop at site size.

From the client directory, run the checks against a development-enabled build
served by Vite preview on port 4173.

```sh
node --experimental-strip-types scripts/verify-mascot-machine.ts
VITE_APP_ENV=development npm run build
PLAYWRIGHT_MODULE_PATH=/path/to/playwright CHROME_PATH=/path/to/chrome \
  node scripts/run-browser-checks.mjs verify-mascot.browser.js verify-mascot-motion.browser.js
```

The browser checks cover actual successful and failed requests, four rendered
plumes, edge contact and occlusion for all three peeks, interruption, mobile,
reduced motion, and position continuity. API calls are intercepted. Use
`node scripts/review-mascot.mjs` with the same environment to record the guide
handoff, chat feedback and departure.
