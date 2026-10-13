# Website design context

Preserve the established technical portfolio and blog identity when extending UI. Runtime styles and shared components remain the source of truth for tokens.

The assistant uses `ViniJrWidget` for both the React application and the static portfolio shell. Its compact panel, light/dark treatment, typography, and blue action controls should remain consistent across both entry points. Reuse its action rendering and the existing locale provider; do not add a separate blog-specific chatbot.

Blog navigation actions are native same-tab links with visible keyboard focus and wrapped text. Localized action labels belong to the existing assistant section copy for English, Bulgarian, German, Ukrainian, and Russian. Source article titles remain in their published language.

Toolbar expansion and the assistant's open/closed state persist for the current browser tab across all same-origin navigation, reloads, and back/forward restoration. Both the static portfolio shell and React routes share that state. The conversation, draft, and conversation ID also persist in tab storage independently of which link triggered navigation. Closing the assistant keeps it closed on subsequent pages while retaining the conversation for reopening. Theme and language retain their existing preference storage. Modified clicks retain the browser's normal new-tab behavior.

Administrative access belongs to the existing authentication context and server-side AdminOnly authorization. This feature adds a protected sync-status API without a new admin screen or editing workflow.
