# Background timeline

## Adding an entry

1. Add an item to `backgroundEntries` in `src/i18n/data/background.ts`: a stable, unique `id`, a `category` (`work` or `education`), and a `sortDate` (`YYYY` or `YYYY-MM`). Use the stated end/completion date; do not invent a month for a year-only date. An ongoing role can use its known start month.
2. Add the same ID to each language in `backgroundData`: `date`, `title`, `organization`, `description`, and two or three `skills`. Add an optional `focus` to distinguish recurring roles. Skills and focus must be supported by the supplied experience; never invent a technology, team, or department. Keep expected dates labelled as expected and ongoing roles labelled as ongoing. Translated date labels are display text, never ordering input.
3. Use a separate ID for each position, including repeated employers. Changing a translated title must not change the ID.
4. Run the data check, client build, and focused browser check described below. The renderer needs no changes when entries are added.

TypeScript requires every entry in all five locales. `getBackgroundItems` retains its original grouped return shape; `getBackgroundTimelineItems` merges metadata and localized content and sorts newest first, with ID as a deterministic tie-breaker.

## Behavior

All entries appear initially, with descriptions collapsed. Filters and expanded IDs live in the mounted Background component. Multiple descriptions may remain open; filters and locale/theme changes preserve that state. Leaving and returning through section navigation also preserves state. A full reload starts fresh.

Work uses circles and sky accents; education uses diamonds and violet accents. Visible category labels provide the same distinction without color. A continuous faint spine and short offsets are decorative, not a proportional time chart. Dates align right on desktop. A single button covers each collapsed row, including its skills and focus; expanded text remains independently selectable. Long content expands inside the existing section scroller.

## Verification

From the client directory, run `node scripts/verify-background-data.mjs` (Node 24 or a Node version supporting TypeScript stripping), then `npm run build`. Use `scripts/verify-background.browser.js` with the repository's Playwright `browser_run_code_unsafe(filename)` workflow against `http://127.0.0.1:5173`.

The browser check mocks only API endpoints, exercises filters/disclosures, all five locales, both themes, narrow widths, reduced motion, and fixtures for long and empty histories. Review desktop/mobile captures and verify 200% browser zoom separately. New fixture text is test-only and never added to the public dataset.
