# Background validation

Validated on 2026-10-13 from branch point `6d7509c` on `feat/background-timeline`.

## Baseline and build

- The starting `dev` checkout was clean. The metadata migration preserved all 100 original localized content fields before the approved copy edits.
- `npm ci --legacy-peer-deps --no-audit --no-fund` installed the existing lockfile. Ordinary `npm ci` encountered the pre-existing `react-popper` / React 19 peer conflict; package manifests and the lockfile were unchanged.
- `npm run build` passed. Existing SignalR annotation and large-chunk warnings remain.
- TypeScript 5.9.3 full-project checking reports 88 diagnostics. Comparing compiler diagnostics against the branch-point versions of every changed TypeScript source found the same 88 diagnostics and zero regressions. No diagnostic references the changed Background, i18n, or App sources. This is a regression check, not a passing full-project typecheck.

## Focused checks

- `node scripts/verify-background-data.mjs` passed: all five locales, deterministic order, expected-date labels, unique identities, complete content, repeated work positions, grouped getter compatibility, and independent returned timeline records.
- `scripts/verify-background.browser.js` passed through Playwright: All / Work / Education membership; collapsed initial state; independent disclosures; Enter/Space activation; focus styling; inert collapsed text; preserved state across filters, languages, themes, and section navigation; standard and reduced motion.
- The browser suite checked 40 locale/theme/viewport combinations: five locales, two themes, and widths of 1440, 768, 390, and 320 CSS pixels. Titles remained aligned, controls retained 44px minimum height, and the panel had no horizontal overflow.
- Test-only intercepted data supplied 15 entries, long titles including unbroken identifiers, long descriptions, and an empty history. The last entry remained reachable through the existing section scroller. Fixtures were removed afterward; no new positions were published.
- Measured text contrast was at least 6.96:1 in dark mode and 5.91:1 in light mode for the checked date, category, organization, description, and filter text against the panel surface.
- The Impeccable mechanical detector ran once on the changed UI and returned no findings. A fresh independent review of all four settled desktop/mobile/light/dark captures returned `ship` with no material fixes.

## Boundaries

Browser checks mocked API endpoints; they do not establish backend or production integration behavior. The 200% check used a corresponding reduced CSS viewport and doubled pixel density. Native browser zoom shortcuts did not change zoom in this automated Chromium session, so native browser-chrome zoom remains unverified.

No backend files, dependencies, credentials, or deployment configuration changed. New positions remain a future content update.

## Editorial refinement

The supplied résumé reference informed lighter titles, dotted dividers, quiet inline categories, and a desktop skill column while retaining the site themes. Desktop dates now align right to a continuous list-length spine with short lateral node offsets. Two or three skill labels per entry and localized internship focus come from existing descriptions; no technologies or departments were invented. Each collapsed row is one disclosure button, and expanded rows share a subtle background tint.

The production build and five-locale data checks passed again. The browser suite covers clicking the date, organization, and a skill badge to toggle the same disclosure, right-aligned dates, one button per row, visible skills, and a spine whose height equals the expanded list. It also retains the 40 language/theme/width combinations and long/empty-history cases. The full TypeScript check still reports the same 88 diagnostics with none in the changed sources. A fresh review found no visual fixes; its documentation finding was corrected and scored resolved.

## Supplied-code replacement (current)

The latest supplied ExperienceSection, TimelineEntry, TimelineFilter, and stylesheet replace the preceding editorial layout. Background now uses the numbered Trajectory header, work/education legend, zero-padded counts, sliding segmented filter, scoped ice palette, geometric nodes, plus controls, summaries, numbered detail lists, and visible tags. The first entry starts open and only one entry can be open at a time. Existing descriptions are retained as factual detail bullets. Known work months are formatted in the active locale with calendar-month intervals; no education start date/duration or unknown work location is invented.

The updated browser suite passed first-open/single-open behavior, selected counts, keyboard, filtering and state preservation, standard/reduced motion, all 40 language/theme/viewport combinations, long and empty histories, and a 200% equivalent viewport. Data checks passed summary/details completeness, original description retention, copy isolation, and month formatting/duration precision. Production build passed again; TypeScript remains at 88 existing diagnostics with none in the changed files.

All four current desktop/mobile/light/dark confirmation captures were reviewed. A fresh supplied-code fidelity review returned `ship` with no material fixes. The detector's only warning was Geist being a common font; it is expressly specified by the supplied code and intentionally retained. The final design preview mirrors current runtime markup and CSS. API and native browser-zoom validation boundaries above still apply.

## Page integration

Removed the standalone radial backdrop and component width/padding. Background now uses App's shared section container, spacing and inherited page typography. Node cutouts match the page canvas. The production build and existing 40-case browser suite passed; desktop/mobile checks in both themes confirmed no backdrop pseudo-element, no component outer padding, matching page fonts and no horizontal overflow. Timeline content and single-open behavior remain as supplied.
