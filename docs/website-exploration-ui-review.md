# Exploration guide interface review

> Historical record. The public checklist and its notifications have been retired. See the [current interaction guide](../UX-CONTRACT.md).

2026-10-23. Scope: the Explore entry, native dialog, activity groups, progress,
notifications, and Reset. The Vite portfolio shell and React routes share the
existing browser store, native dialog, scoped CSS, and five-language copy.
`DESIGN.md` and `website-exploration.md` supply the project conventions and behavior.
The underlying portfolio sections, article tools, and issue screens are outside
this visual review; their exploration signals remain covered by the journey check.

| Domain | Evidence inspected | Result |
| --- | --- | --- |
| Accessibility | `exploration-panel.ts`, native dialog, Escape/Tab, reset focus, live-region identity, automated 20-state matrix | Fixed focus and live-region issues; zero automated violations |
| Layout | Desktop and mobile rendering, German, 320px, short landscape, 200% text | Recovered list space and retained reachable controls |
| Writing | `exploration-copy.ts`, all five locales, next action, optional groups, Reset | Clarified automatic checks, optional progress, and reset scope |
| Typography | Computed/rendered panel text and counters in both themes | Readable activity labels, wrapping, tabular counts |
| Colors | Theme tokens and rendered contrast through automated WCAG checks in both themes | Clear within the checked states; retained palette |
| UI polish | Full-row actions, SVG icons, pressed/expanded states, notice hover/focus timing | Consistent affordances; no new motion |

| Severity | Domain | Location | Before | After | Why |
| --- | --- | --- | --- | --- | --- |
| MEDIUM | Accessibility | `src/lib/exploration-panel.ts:146` | Progress announcements recreated with the whole panel; Cancel returned focus to Close | Retain one mounted polite region; restore the Reset trigger | Reliable status updates and predictable keyboard position |
| MEDIUM | Layout | `src/lib/exploration-panel.ts:80`, `src/lib/exploration.css:60` | Every activity had equal visual weight; a long footer reduced list space | Next required activity, unfinished filter, compact footer, one main scroller | Make continuation easier and preserve browsing space |
| LOW | Writing | `src/lib/exploration-copy.ts:22` | Automatic check behavior and Reset consequences were implicit | Explain automatic checks, optional progress, and retained notification preference | Set accurate expectations |
| LOW | UI | `src/lib/exploration-panel.ts:121` | Small isolated diagonal arrows beside activity labels | Full-row actions and matching inline destination arrows | Make the action easier to recognize and select |
| LOW | Typography | `src/lib/exploration.css:87` | 12px activity labels and repeated 10px Optional captions | 13px activity labels and one optional heading per group | Improve scanning without changing the site's typography |

Verification passed:

- `npm run build`.
- `node scripts/verify-exploration-state.mjs`.
- `node scripts/run-browser-checks.mjs verify-exploration-guide.browser.js verify-exploration.browser.js verify-exploration-accessibility.browser.js verify-exploration-resilience.browser.js verify-exploration-performance.browser.js` against the current production preview at `127.0.0.1:4173`.
- Keyboard containment, Escape restoration, reset cancellation, retained locale and
  filter, real next-step completion, notification hover pause, and reachable final
  optional activities at narrow widths and enlarged text.
- Visual inspection of desktop/mobile, dark/light, and long German labels.
- Loading check: nine startup JS requests, 18,591 encoded bytes, CLS 0 before and
  after opening, panel deferred, React absent from the native guide's load path.

Not verified: physical phone behavior, manual NVDA/VoiceOver speech, RTL (the product
supports five left-to-right languages). Automated checks cover rendered states,
not live third-party availability. Repository-wide type/audit limitations documented
in `website-exploration.md` are unchanged; this refinement does not claim to fix them.

Approve for the inspected scope. No high-severity interface findings remain in the
checked states; physical-device and manual screen-reader verification remain open.
