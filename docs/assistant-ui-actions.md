# Assistant UI Action Protocol

Vini jr. can append machine-readable UI action tokens after normal markdown text. The frontend strips these tokens from the visible answer and renders them as buttons or links.

## Token Shape

```text
[UI_ACTION: action_type, label="Button Display Text"]
[UI_ACTION: scroll_to_project, target="Project Name", label="Button Display Text"]
[UI_ACTION: open_metric_drawer, category="all", label="Button Display Text"]
[UI_ACTION: switch_language, locale="bg", label="Button Display Text"]
[UI_ACTION: set_theme, mode="dark", label="Button Display Text"]
```

The backend owns emission. The frontend owns parsing, hiding raw tokens, rendering controls, and dispatching page actions.

The backend holds the protocol suffix until generation finishes, including tokens split across streamed chunks. Blog-post actions must name a retrieved article supplied to the prompt, and the backend rechecks its current publication status and content revision before emitting a canonical slug and title. At most two unique article actions are allowed. The widget supplies localized reading labels; source article titles keep their published language. General blog actions require blog intent in the request.

## Multiplicity And Deduplication

The backend may append more than one `UI_ACTION` token to the same response when the user request triggers multiple distinct actions.

Each trailing token in a single response must be unique. Duplicate actions with the same action type and parameter payload are forbidden and must be suppressed before the stream completes.

When multiple unique tokens are appended, cluster them together at the absolute end of the response so the frontend can parse the full collection in one pass.

## Supported Actions

| Action | Optional field | Frontend behavior |
| --- | --- | --- |
| `scroll_to_project` | `target` | Scrolls to the projects section and opens the matching project card/modal. |
| `open_contact_modal` | none | Opens the quick contact modal. |
| `download_cv` | none | Renders a `/cv.pdf` download link. |
| `open_scheduler` | none | Renders a Cal.com booking link. |
| `open_blog` | none | Renders an ordinary same-tab link to `/blog`. |
| `open_blog_post` | `target` (canonical slug) | Renders an ordinary same-tab link to `/blog/{slug}`. |
| `scroll_to_feedback` | none | Scrolls to the feedback section in the footer. |
| `open_metric_drawer` | `category` | Opens the live metrics drawer for GitHub, Notion/GTD, and Hevy-backed activity streams. |
| `switch_language` | `locale` | Updates the document/layout locale to `bg`, `de`, `uk`, `ru`, or `en`. |
| `set_theme` | `mode` | Applies `light` or `dark` theme mode. |

## Backend Trigger Rules

| User intent | Token |
| --- | --- |
| Project deep dive with a retrieved matching project | `[UI_ACTION: scroll_to_project, target="Project Name", label="🔍 Inspect Project Name Card"]` |
| Guardrail fallback, direct contact, hire, or message intent | `[UI_ACTION: open_contact_modal, label="✉️ Open Direct Contact Form"]` |
| CV or resume intent | `[UI_ACTION: download_cv, label="📥 Download Verified CV (PDF)"]` |
| Scheduler, meeting, interview, call, or chat intent | `[UI_ACTION: open_scheduler, label="📅 Book a 15-Min Chat"]` |
| Feedback, bug, glitch, or suggestion intent | `[UI_ACTION: scroll_to_feedback, label="💬 Go to Feedback Section"]` |
| Live metrics, current activity, coding streaks, recent workouts, or real-time aggregation intent | `[UI_ACTION: open_metric_drawer, category="all", label="📊 Inspect Live Dev Metrics"]` |
| Non-English query or explicit language/site translation request | `[UI_ACTION: switch_language, locale="bg|de|uk|ru|en", label="🌐 Switch Website Layout to [Language]"]` |
| Dark mode, brightness complaint, dimming, or alternate theme request | `[UI_ACTION: set_theme, mode="dark", label="🌙 Engage Dark Mode"]` |
| Light mode or brighter theme request | `[UI_ACTION: set_theme, mode="light", label="☀️ Engage Light Mode"]` |

## Language Behavior

Explicit language or site translation commands should receive a short confirmation in the requested language before the `switch_language` token.

Detected non-English conversation should be answered naturally in that language first. After the answer, append a polite localized suggestion asking whether the user wants the full website layout switched too, followed by the `switch_language` token.

Example multi-action response tail:
`[UI_ACTION: scroll_to_background, label="⏳ View Professional Timeline"] [UI_ACTION: switch_language, locale="bg", label="🌐 Switch Website Layout to Bulgarian"]`

## Theme Behavior

Explicit theme commands, brightness complaints, alternate-style requests, and readability comments should append a `set_theme` token. Late-night reading, eye strain, long text, or excessive brightness should prefer dark mode. Daytime reading or requests for a brighter view should prefer light mode.

Keep labels stable unless the parser and visual regression expectations are updated together.
