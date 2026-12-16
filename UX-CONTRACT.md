# Portfolio interaction guide

## Public navigation

The floating wordmark shows the full name on wide screens in About and contracts to OV. in other sections. The space between the wordmark and navigation stays clickable. The navigation pill contains About, Background, Projects, Awards, Contact, Blog, theme, language and chat. Below 1100px, the section links move into a dismissible menu. Native links preserve modifier-click behavior. Ordinary section navigation updates the fragment and moves keyboard focus to the heading. The fixed header and safe area determine the scroll offset.

All five sections share one scrolling document. The top progress line tracks the current document height. Switching language retains the current section and Work or Education selection, including during history navigation. Reduced motion skips smooth scrolling and animated transitions.

## Reading and actions

- The hero identifies Oleksandr, names his employers and co-founded startup and links directly to the localized PDF, experience, GitLab, LinkedIn and email. The speaker button plays his name in Ukrainian on request. Hovering shows the text guide silently. A small Blog link shares the Tech Stack heading row. Quick Contact opens the same form as the footer. The address stays usable without clipboard access.
- All five Work entries display their dates, context and two bullet points. Education is a separate choice. The introduction’s experience links return to Work.
- The five project cards expose available sources and demos directly. The gallery prepares adjacent images and accepts horizontal swipes. Arrow keys move between stills while zoomed. The AUTOCAR clip waits for user input. The private Synthi project links to evidence in a gallery. The details explain former ownership and the external company domain.
- Awards begin with three spotlights and five selected entries. Expanding the archive reveals search, subject filtering and all 24 records. Closing the archive clears filters.
- Contact offers direct email, a résumé link, scheduling, and a secondary form. Failed submissions preserve the message and offer a direct email link. Old `/issues/*` URLs lead to Contact.

## Overlays and shortcuts

Project and award details use a named native dialog. Arrow keys move through evidence. Escape closes an enlarged image before its parent dialog. The scrim and close button return focus to the opener and restore scrolling. Project links use `?project=` and support browser Back and Forward.

Chat is optional and starts closed. Opening the mobile menu or following a header link dismisses chat and preserves the draft. Links inside a conversation keep that conversation available when browsing articles. A request to show a portfolio section clears the panel so the destination is visible. Escape dismisses the active overlay. A keyboard user can reach every page section by Tab without interacting with the assistant.

The chat panel follows the visible viewport above the phone keyboard. On short screens the input, attachment and send controls share a row. A compact header portrait replaces the floating mascot below 768 pixels wide or 760 pixels high.

## Blog

The index highlights one published article. The compact public list omits view counts and shows search and tags at 15 posts. A filtered URL keeps a clear action even when the regular filter bar is hidden. Admin editing, private drafts, media ordering, publication controls and metrics have separate checks.

## Cached activity API

`GET /api/system-status/development` serves the latest provider snapshots. The endpoint and SignalR channel remain available without a public status drawer. Combined metrics union active UTC dates and track the age of each provider independently. Refresh failures preserve the previous snapshot. Successful zero activity, partial data, unavailable providers and stale snapshots are distinct.

GitLab event requests and the public project list use the server token. Both the project and its repository must allow public access before a push can appear. Anonymous queries verify shared repositories, issues, merge requests and pipelines. The service batches lookups and respects provider retry windows. GitLab imports can generate bulk events without enough metadata for individual commit counts.

## Verification

The [client guide](LogicCommandCenter.Client/README.md) lists the server-rendering, responsive, keyboard, dialog, scrolling and blog checks. [Backend verification](README.md#running-locally) covers integration failures, rate limits, privacy, pagination, duplicate events, recruiter answers and article publication.
