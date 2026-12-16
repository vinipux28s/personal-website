# Work and education

[The shared data](../../../i18n/data/background.ts) defines two ordered lists, `roles` and `schools`. The first list starts with engineering work, followed by summer teaching. The second keeps the current school first. Dates are translated labels and carry no sorting logic.

1. Add a stable ID for the new role or school. Use a distinct ID for each position at the same employer.
2. Fill in the date, title, organization and details for all five languages. A role needs a short context label and two concrete engineering or teaching contributions. Keep expected dates explicit.
3. Review both the [web view](ExperienceEducation.tsx) and [résumé](../../../../scripts/cv.html). Update any role-specific résumé wording in `scripts/cv-copy.mjs`.
4. From the client folder, run `node scripts/verify-background-data.mjs`, `npm run typecheck`, `npm run cv:build` and `npm run build`. Update the expected order in the data check and any browser fixtures when adding a role.

The page starts on Work and shows each entry in full. Changing languages preserves the selected category. Following the experience link in the introduction returns to Work.
