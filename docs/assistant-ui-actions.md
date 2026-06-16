# Assistant UI Action Protocol

Vini jr. can append machine-readable UI action tokens after normal markdown text. The frontend strips these tokens from the visible answer and renders them as buttons or links.

## Token Shape

```text
[UI_ACTION: action_type, label="Button Display Text"]
[UI_ACTION: scroll_to_project, target="Project Name", label="Button Display Text"]
```

The backend owns emission. The frontend owns parsing, hiding raw tokens, rendering controls, and dispatching page actions.

## Supported Actions

| Action | Optional field | Frontend behavior |
| --- | --- | --- |
| `scroll_to_project` | `target` | Scrolls to the projects section and opens the matching project card/modal. |
| `open_contact_modal` | none | Opens the quick contact modal. |
| `download_cv` | none | Renders a `/cv.pdf` download link. |
| `open_scheduler` | none | Renders a Cal.com booking link. |
| `scroll_to_feedback` | none | Scrolls to the feedback section in the footer. |

## Backend Trigger Rules

| User intent | Token |
| --- | --- |
| Project deep dive with a retrieved matching project | `[UI_ACTION: scroll_to_project, target="Project Name", label="🔍 Inspect Project Name Card"]` |
| Guardrail fallback, direct contact, hire, or message intent | `[UI_ACTION: open_contact_modal, label="✉️ Open Direct Contact Form"]` |
| CV or resume intent | `[UI_ACTION: download_cv, label="📥 Download Verified CV (PDF)"]` |
| Scheduler, meeting, interview, call, or chat intent | `[UI_ACTION: open_scheduler, label="📅 Book a 15-Min Chat"]` |
| Feedback, bug, glitch, or suggestion intent | `[UI_ACTION: scroll_to_feedback, label="💬 Go to Feedback Section"]` |

Keep labels stable unless the parser and visual regression expectations are updated together.
