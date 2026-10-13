# Background timeline

## Adding an entry

1. Add an item to `backgroundEntries` in `src/i18n/data/background.ts`: a stable, unique `id`, a `category` (`work` or `education`), and a `sortDate` (`YYYY` or `YYYY-MM`). Add `startDate` (`YYYY-MM`) only when a factual start month is known. Use the stated end/completion date; do not invent a month for a year-only date. An ongoing role can use its known start month.
2. Add the same ID to each language in `backgroundData`: `date`, `title`, `organization`, `description`, a concise `summary`, factual `details`, and two or three `skills`. Add an optional `focus` to distinguish recurring roles. Skills and focus must be supported by the supplied experience; never invent a technology, team, or department. Keep expected dates labelled as expected and ongoing roles labelled as ongoing. Translated date labels are display text, never ordering input.
3. Use a separate ID for each position, including repeated employers. Changing a translated title must not change the ID.
4. Run the data check, client build, and focused browser check described below. The renderer needs no changes when entries are added.

TypeScript requires every entry in all five locales. `getBackgroundItems` retains its original grouped return shape; `getBackgroundTimelineItems` merges metadata and localized content and sorts newest first, with ID as a deterministic tie-breaker.

## Behavior

All entries appear initially, with the first sorted entry open. The supplied one-open-at-a-time accordion uses a single open ID. Opening another closes the previous entry; clicking the open entry collapses it. Filters and language/theme changes preserve the open ID, including when that entry is temporarily filtered out. Reloading starts with the first entry open again.

Work uses filled diamonds and education outlined circles, matching the supplied design. Known work months are formatted in the active locale, with a calendar-month interval; education retains its precise expected/graduated date label. The summary button toggles details, while tags remain visible outside it. Counts reflect the complete history. Long content expands inside the existing section scroller.

## Verification

From the client directory, run `node scripts/verify-background-data.mjs` (Node 24 or a Node version supporting TypeScript stripping), then `npm run build`. Use `scripts/verify-background.browser.js` with the repository's Playwright `browser_run_code_unsafe(filename)` workflow against `http://127.0.0.1:5173`.

The browser check mocks only API endpoints, exercises filters/disclosures, all five locales, both themes, narrow widths, reduced motion, and fixtures for long and empty histories. Review desktop/mobile captures and verify 200% browser zoom separately. New fixture text is test-only and never added to the public dataset.
