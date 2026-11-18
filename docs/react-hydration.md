# Portfolio React hydration

The production build emits the same component/provider tree used by the browser,
including SVGs and Suspense boundaries. It no longer packs the page into native
templates and icon masks or starts `portfolio-shell.ts`. Critical CSS, five static
locale documents, the pre-paint theme preference and the responsive portrait
preload remain. Offscreen sections retain content-visibility containment.

After first paint, `preparePortfolioStyles` fetches the complete stylesheet in
parallel with React. Hydration waits for it: critical CSS only covers initial
markup and cannot supply runtime Leaflet positioning or all interactive states.
With Vite's `cssCodeSplit: false`, removing the original stylesheet link means
dynamic imports do not fetch that CSS themselves. Both startup and the client
mount share one stylesheet promise, including a retry after a failed request.

`main.tsx` starts React after first contentful paint, or on earlier interaction
intent. The bootstrap retains clicks on prerendered controls until child effects
are installed; Shell then replays them once in order. React owns subsequent
navigation, locale updates, the spring dock and all section interactions. Existing
dynamic imports still defer Leaflet and assistant/contact/status panels.

Native exploration text updates must not mutate React-owned or still-hydrating
boundaries. Persisted assistant state is restored after the matching initial
server/client render. The native-only activity arrow template was removed because
React cannot hydrate its inert template content as ordinary children.

## Validation

- Production build and `npx tsc --noEmit` pass.
- `scripts/verify-react-hydration.browser.js`: five locales without hydration
  errors, retained hero DOM, actual panel resizing, theme/locale switching,
  reduced motion, narrow-screen early click replay with React's bundle delayed,
  and complete static sections with JavaScript disabled.
- The complete stylesheet is present before hydration; Leaflet panes and tiles
  use absolute positioning so runtime map content cannot stretch the hero grid.
- Persisted dark theme and an open assistant restore without hydration errors.
- Three mobile-viewport localhost runs with 4x CPU throttling and stubbed APIs:
  FCP/LCP 272–376ms; CLS approximately 0.00028. Startup long tasks ranged from
  53–275ms. These are local observations, not production network measurements
  or evidence of unchanged performance against the previous native shell.

Full hydration loads and executes more JavaScript than the former native shell.
It restores the actual React experience; it does not guarantee identical TBT/INP
on slower devices. Compare deployed cold-cache metrics before claiming a
performance improvement or zero regression.
