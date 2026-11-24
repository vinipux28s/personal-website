# Portfolio feedback and exploration

Visual rules live in [DESIGN.md](DESIGN.md). This contract records observable
behavior for the shared Feedback surface and its navigation.

## Source of truth

- `LogicCommandCenter.Api/Controllers/CommentsController.cs` owns feedback data,
  authenticated creation/replies, and author/administrator management permissions.
- `LogicCommandCenter.Api/Controllers/AuthController.cs` and the client AuthProvider
  own identity. Moving the UI does not change authorization.
- `src/lib/portfolio-navigation.ts` owns section scrolling, anchor history,
  reduced motion, and heading focus in both client shells.
- `src/lib/exploration-registry.ts` owns stable activity IDs and destinations.

Client paths below are relative to `LogicCommandCenter.Client`.

## Canonical UI Map

| Capability | Canonical owner | Source of truth | Allowed variants | Verification |
| --- | --- | --- | --- | --- |
| Table Selection | FeedbackSection selectedIssues and shared Checkbox | Current filtered feedback dataset | Filtered rows and individual rows | Browser selection state and native mixed checkbox |
| Select/Listbox | Shared ActionMenu in primer-mock/react.tsx | Existing authored filter actions | Searchable filters and sort actions | Open popup bounds, Escape, selection, focus |
| Form | FeedbackSection create flow and MarkdownEditor | Comments API request/response | New discussion and reply | Intercepted authenticated submission and failure preservation |
| Scrollbar | styles/index.css | DESIGN.md | Document list and bounded dialog/menu bodies | Narrow viewport and overflow checks |
| Toast | Root ThemeToaster and Sonner | Existing application feedback scope | Operation feedback; list load failures stay inline | Browser live regions and inline Retry |
| CRUD | FeedbackSection and IssueDetailModal | CommentsController authorization and DTOs | Shared in-section discussion workflow | Canonical URLs, detail, creation, and local response merge |

## Navigation

The localized portfolio Contact section contains the only active feedback list.
Legacy `/issues` routes redirect there. Detail links retain `?issue=id`, searches
retain `?q=...`, and `/issues/new` carries a one-time composition intent. New
shares use the localized portfolio URL with the discussion ID and `#contact`.

Issues/community Explore actions scroll to Contact. Existing feature panels first
navigate to their owning section. Blog reading remains on its actual routes.
The guide closes before section navigation takes focus; closing a feature dialog
restores its connected trigger without scrolling the page. The native dialog
contains keyboard focus and isolates the background.

## List and request states

Initial feedback loading, service failure, an empty discussion list, and zero
search matches are distinct localized states. Failed loading has an inline Retry.
Search has a visible label through its accessible name and a clear action; status
and metadata filters retain their existing query syntax. The document owns the
list height and scrolling, so short lists do not reserve a viewport-sized frame.

Successful creation merges the returned server DTO into local state and deduplicates
any concurrent SignalR event. Hub availability is not required to show a confirmed
creation. A rejected submission keeps the form values and displays existing error
feedback. Visitors who are signed out receive the existing sign-in modal before
starting a new discussion. Legacy composition intents wait for session restoration
before choosing sign-in or the create form. This contract adds no permissions or
automatic submissions.

## Verification

The Achievement Ledger uses the maintained local dataset and five-language copy.
Its eight-row preview expands to all matching records while preserving category,
search and Featured state. Counts on filters and in the header describe the full
archive; footer telemetry reports displayed/matching rows. Search and filters
remain transient section state. Table title buttons and spotlight buttons share
the named native ShowcaseDetailModal, including Escape, background isolation,
scroll lock and focus restoration. Project detail links use the same viewer.

`node --experimental-strip-types scripts/verify-achievement-data.mjs` checks
placement/scope/year ordering, credential taxonomy and locale labels.
`scripts/verify-achievements.browser.js` runs through the existing
`scripts/run-browser-checks.mjs` runner against a production Vite preview. It covers
8/24-row expansion, 11 featured records, both Excel entries, Languages grouping,
scope/type headers, concise spotlight copy, Cambridge evidence, localized GitLab
profile links, no-results/clear,
keyboard detail opening and focus restoration, 1440/390/320px widths, both themes,
all five locales and reduced motion. API calls are intercepted for read-only
fixtures. `npm run build` also prerenders all five portfolio languages.

`verify-showcase-modal.browser.js` checks project and achievement details in both
themes at desktop/mobile widths: CSS-only panel entrance, static scrim, media
navigation/zoom, native modal focus, Escape/backdrop dismissal, scroll restoration
and reduced motion. `measure-showcase-modal.mjs before|after [preview-url]` records
three opens of each viewer at 390px and 1440px under 4× CPU slowdown, including
click-to-open/settled time, frame gaps and main-thread/style/layout work. Reports
go to ignored `artifacts/performance/showcase-modal`; desktop throttling is a
comparison tool, not a physical-device GPU measurement.

The public development snapshot is served from cache at
`GET /api/system-status/development` (also the existing controller-name route),
and sent through `ReceiveDevelopmentDashboard` on initial connection, reconnect,
scheduled sync and manual Refresh. GitHub's existing endpoint/event remain
compatible. The server combines period totals, recomputes the trend, and unions
active UTC dates for streaks. A failed provider preserves its saved snapshot;
unavailable, stale, partial and successful-zero states remain distinguishable.

Each worker has its own manual-trigger queue. A refresh remains in progress
until all requested sources report completion. Repeated snapshots do not create
client-side commit notifications; server events deduplicate provider/event IDs.
Private repository metadata and confidential issue titles never enter the public
snapshot. GitLab project and issue visibility are checked without the sync token.

GitLab configuration is server-only: `GitLab__Username`, `GitLab__Token` with
`read_user` and `read_api`, and indexed `GitLab__Repositories` entries. Deployment
uses the existing environment-file flow. No credentials belong in client code.
Missing credentials are an unavailable provider, not a successful zero count.

`verify-portfolio-polish.browser.js` covers affected themes/locales, arrows,
portrait, search surface and dialog focus. `verify-cv-print.mjs --write` verifies
five one-page PDFs and refreshes the downloadable English PDF. Backend
`--development-metrics` verification uses HTTP fixtures and no external tokens.

`scripts/verify-feedback-navigation.browser.js` covers responsive themes, keyboard
focus, open filter bounds, search/clear, loading/error/retry/empty states, five
locales, legacy routes, sharing, intercepted creation without the hub, and Explore
navigation within the portfolio and from Blog. Fixtures never write to live APIs.
