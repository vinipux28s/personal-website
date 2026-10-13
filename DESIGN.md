# Website design context

Preserve the established technical portfolio and blog identity when extending UI. Runtime styles and shared components remain the source of truth for tokens.

The assistant uses `ViniJrWidget` for both the React application and the static portfolio shell. Its compact panel, light/dark treatment, typography, and blue action controls should remain consistent across both entry points. Reuse its action rendering and the existing locale provider; do not add a separate blog-specific chatbot.

Blog navigation actions are native same-tab links with visible keyboard focus and wrapped text. Localized action labels belong to the existing assistant section copy for English, Bulgarian, German, Ukrainian, and Russian. Source article titles remain in their published language.

Administrative access belongs to the existing authentication context and server-side AdminOnly authorization. This feature adds a protected sync-status API without a new admin screen or editing workflow.
