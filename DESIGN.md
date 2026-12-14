---
name: "Oleksandr Vinichenko portfolio"
description: "Supplied ice-accent timeline adapted to the multilingual portfolio"
colors:
  trajectory-ground: "oklch(0.145 0.008 255)"
  trajectory-ink: "oklch(0.965 0.004 240)"
  trajectory-card: "oklch(0.172 0.01 255)"
  trajectory-muted: "oklch(0.66 0.016 248)"
  trajectory-border: "oklch(0.9 0.02 240 / 9%)"
  trajectory-ice: "oklch(0.84 0.075 222)"
  light-ground: "#f7fafc"
  light-ink: "#0f172a"
  light-card: "#ffffff"
  light-muted: "#596577"
  light-border: "rgba(15, 23, 42, 0.12)"
  light-ice: "#006b85"
typography:
  headline:
    fontFamily: "Geist, Inter, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "36px"
    fontWeight: 500
    lineHeight: 1.2
  title:
    fontFamily: "Geist, Inter, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "18px"
    fontWeight: 500
    lineHeight: 1.4
  body:
    fontSize: "14px"
    lineHeight: 1.65
  utility:
    fontFamily: "Geist Mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "11px"
rounded:
  entry: "8px"
  filter: "6px"
  tag: "2px"
spacing:
  page-max: "1024px"
  vertical-mobile: "80px"
  vertical-desktop: "112px"
  header-gap-mobile: "48px"
  header-gap-desktop: "64px"
omitted:
  - section: components
    reason: "Runtime component CSS is canonical; sidecar previews mirror it."
---

# Design System: Oleksandr Vinichenko portfolio

## Achievement Ledger

Keep the `@ achievement.ledger` identity and monospace telemetry. Three
result-led spotlight buttons open the existing evidence viewer: Proggy-Buggy
international second place, AIBEST hackathon first place, and Cambridge C1 Advanced
with Grade A and CEFR C2 proficiency. Each header uses scope • type, titles name
only the event or exam, and descriptions add context without repeating placement.
Use the existing blue/ice accent, portfolio type, and theme surfaces;
the first card gets a quiet accent wash. Cards stack below 768px.

Ranked competition results lead unranked credentials. Within each group, order by
International, National, Regional, School, Academic, then placement and newest
year. Explicit numeric placement metadata owns sorting across all five locales.
Vendor credentials, including both Excel records, belong to Certifications;
Cambridge and Goethe CEFR credentials share the Languages category.
Filter and header counts always describe the complete dataset.

The archive starts with eight rows and Featured off. Expansion preserves the
current category, query and Featured choice, exposing every matching record.
The document owns vertical scrolling; below 768px semantic table rows stack into
labeled entries. Footer telemetry reports rendered rows and matching rows. Scope
pills pair labels with globe, flag or location icons. Theme-aware category colors
preserve text contrast. `portfolio-theme.css` owns these component rules and
consumes `portfolio-critical.css` accent/text tokens plus existing ledger tokens.

Spotlights and table title buttons share ShowcaseDetailModal, which uses a named
native modal dialog, background isolation, Escape and trigger focus restoration.
The shared viewer opens before the next paint with a static, unblurred scrim.
Only the panel enters over 160ms using CSS opacity and transform, moving 8px
from a 0.98 scale; closing is immediate. Images decode asynchronously and video
preloads metadata. Image zoom retains a short transform/opacity transition.
Reduced motion removes these transitions. Search has an explicit
localized clear action and returns focus to its field. Filter state remains local
to this portfolio section, consistent with its existing transient browsing model.

## Measured project results

The portfolio project card shows its dated mobile PageSpeed results as quiet
supporting text using the existing card text palette. Name each category, retain
the tested `/en/` scope, and keep the test date visible. The detail view owns the
external report link; do not nest a focusable report link inside the card's button.
These are recorded results, not live scores or claims about every site route.

## Active project preview

Featured Work pairs the existing carousel with a separate image stack and project
copy. On desktop the preview sits beside the carousel; below 1024px it follows
it in document flow. From 1024px, Featured Work uses a 1400px maximum container
and 390px carousel slides; the preview image stack reserves 48px of horizontal
space for its spread. The active project's first screenshot is frontmost, with the
next two projects' screenshots permanently spread behind it. Use existing project
media and localized descriptions, with no stock photography or text inside the
image cards. The preview image opens the existing project detail dialog.

The supplied 21st.dev StackedCardsInteraction is adapted in
`src/components/ui/stacked-cards-interaction.tsx` using the installed `motion/react`
package. Stable project IDs retarget the image transforms over 280ms; separate
copy fades and shifts over 240ms. Reduced motion makes changes immediate. The
project palette adapter in `portfolio-theme.css` owns image borders, surfaces,
and text, while `portfolio-critical.css` owns the reserved media geometry.

## Portfolio surfaces, sign-in, and source profiles

Keep the approved translucent About surfaces, typography, color roles, and original
bento arrangement. Project carousel controls use centered 20px chevrons inside
44px square hit areas. The viewport and track remain transparent. In light mode,
the existing project palette adapter owns the softer 8px/24px card shadow;
24px vertical track padding keeps it from becoming a clipped rectangular band.
Light project cards do not blur their backdrop.

The critical carousel styles own responsive slide widths and track padding.
Before hydration, the track uses the same first centered snap as Embla; Embla's
inline transform then takes ownership without moving the cards. Deferred CSS
must not override slide geometry or animate initialization from a left-aligned
layout. The initial next button reflects the rendered project's availability.
First clicks and arrow-key events replay after Embla's API becomes available.

Feedback's scoped stylesheet owns the search field surface, transparent frame
and toolbar, and subtle rules. Inputs inherit the wrapper's surface; legacy
GitHub-theme overrides must not add a second background inside the search field.
Menus retain their opaque surfaces and selected rows retain their state color.

AuthModal is the canonical Google/GitHub sign-in surface. It uses a native modal
dialog, a restrained 400px panel, 24px heading, 14px body, 46px provider rows,
44px close control, explicit Tab wrapping, Escape and trigger focus restoration.
Use the shared portfolio text tokens in both themes. The account-creation
explanation replaces the presentation-only login/signup toggle. Reduced motion
disables its short entrance. The portrait replaces the footer monogram.

GitLab is the primary personal source profile. Personal Website and Motion use
their same-name GitLab repositories; other project repositories retain their
existing GitHub destinations. Project source metadata owns provider icons and
labels. A localized Contact link invites visitors to explore code on GitLab.
OAuth providers and stable exploration completion IDs keep their established meanings.

The existing Live Status Development panel combines GitHub and GitLab; it does
not add a second sidebar. Provider availability and last-success timestamps stay
visible even without metrics. Activity and build rows identify their provider.
Counts represent recorded platform activity, including possible mirrored commits.

The CV keeps its two-column identity and every role, date, credential and award.
Its HTML, five-language copy and downloadable English PDF must stay aligned.
Use concise combined bullets and one skills inventory rather than repeated tag
rows. Each locale must print as exactly one A4 page at scale 1 with 9mm margins.

## Overview

The shadcn-style `timeline-01` component is the authority for Background's entries. The established Trajectory header, counters, segmented TimelineFilter, localized dataset, and disclosure state remain the surrounding feature contract. The rest of the portfolio keeps its existing identity and tokens.

Preserve the Trajectory heading with ordinal 02, work/education counters, animated segmented filter, wrapping horizontal rails, ringed nodes, company/category icons, plus controls, expandable details, and visible technology badges.

## Colors

Background's scoped stylesheet owns the frontmatter palette through --background-ground, --background-ink, --background-surface, --background-muted, --background-rule, and --background-ice. The root html[data-theme='light'] preference supplies the light adaptation immediately, before hydration. All connected sections follow the document theme. These are local variables, not replacements for the global theme.css palette.

The header uses the supplied subtle radial ice wash. Selected filters use an ice tint and border. Timeline entries use the maintained shadcn semantic background, border, muted, accent, primary, and ring tokens in both themes.

## Typography

Use Geist with existing Inter/system fallbacks. Filter counts use the supplied mono role with installed fallbacks; no new font dependency is required. Entry titles are 20px at weight 500, organizations are 16px, and summary/detail copy is 14px with summaries increasing to 16px from 640px.

Background's headline scales with `clamp(30px, 3vw, 36px)`; the metadata records
its 36px maximum because the design linter accepts a single dimension.

## Layout

Use the supplied standalone section: maximum 1024px, 20px mobile/32px larger horizontal padding, and 80px mobile/112px desktop vertical padding. The App wrapper contributes no duplicate padding. The header stacks below 768px and becomes a row above it; the filter fills the available mobile width.

Entries fill the section in a newest-first horizontal timeline, reading left to right
then right to left on alternating rows. A measured SVG path with 48px rounded turns connects each row
to the next, preserving one continuous path and chronological DOM/focus order. The timeline container owns the breakpoints:
two columns from 36rem and three from 54rem, with 32px column gaps and 56px
row gaps and 40px side clearance for the turns. Full localized dates sit directly
above centered ringed dots; short stems link each dot to its card. The rail stops
at the final entry. Below 36rem, the dots and continuous rail move to the left,
with 32px content indentation and gaps; dates remain beside their dots. The document scroller owns the growing history.

## Elevation & Depth

There is no outer panel border. Each entry has a quiet token-based surface, a
1px border, 12px radius, and 20px padding. Accent icon circles, ringed rail nodes,
restrained disclosure focus rings, and secondary badges provide hierarchy. Keep
the rest of the site's depth treatments unchanged.

## Shapes

All entries use a round ringed rail node. Building and graduation-cap icons distinguish work from education. The filter has an inset sliding rectangle; active plus controls rotate 45 degrees into a close glyph.

## Components

Cards initially wait at opacity 0 with a 20px downward offset, then fade and
settle over 480ms using the existing strong ease-out. Each card reveals exactly
when the drawn accent reaches its dot. The measured SVG path supplies cumulative
length thresholds for the dots; the same path-progress value drives line drawing and
card reveals. Pausing between dots leaves the next card hidden, even if the whole
row is in view. There is no separate viewport observer or timed reveal queue. On
each first reveal, its details open and the previous entry closes, with an ice border
indicating the active card. This does not move keyboard focus. Seen IDs survive
filters, language changes, and resizing; scrolling back does not reopen them.
Keyboard focus exposes a waiting card, and the no-JavaScript fallback exposes
all cards. Reduced motion shows all content immediately without automatic
reveal expansion. Dates and dots always remain visible. The 2.5px muted SVG
rail receives a 3px ice accent at 90% opacity, drawn in response to document
scroll through the initial viewport-following walkthrough described below, with
no spring or time-based trailing movement.
Each entry reserves its fully expanded height outside the card so accordion
changes cannot alter the row positions, total path length, or scroll range.
Equal scroll distances therefore draw equal line lengths, including on turns.
ResizeObserver recomputes
the path after resizing, filtering, translation, or disclosure changes, keeping
its curves outside the cards. A localized mouse/chevron cue introduces scrolling.
Reduced motion skips entrances and displays the complete accent without motion.

The first chronologically sorted entry starts open. A single open ID implements one-open-at-a-time accordion behavior; it can be collapsed to leave none open. Filters and locale/theme changes preserve that ID. Reloading resets it to the first entry. This expressly replaces the prior independent-disclosure behavior.

The title, organization, and always-visible summary form one semantic button. Dates and tags sit outside that button as supplied. Details are a labelled region with aria-expanded/controls, aria-hidden, and inert collapsed content. Native Enter/Space activation and visible keyboard focus remain. Filter counts reflect the complete dataset; the list announces filter changes politely.

Waiting entries fade in once; filter movement and disclosure transitions take 300ms. Reduced motion disables the section's animations and transitions. Focus and selected state retain forced-colors equivalents.

Actual data supplies all copy, counts, details, and tags across five languages. Existing details remain available as an expanded bullet list. Localized period labels are shown verbatim; no date, duration, location, technology, or current-employment claim is invented. Expected/graduated date labels remain explicit. Sorting still uses locale-independent end/completion keys, newest first.

## Do's and Don'ts

- Do use `timeline-01` for entry rendering and preserve the filter and accordion behavior.
- Do keep the palette scoped, labels localized, and facts grounded in the existing dataset.
- Do keep long entries reachable through document scrolling.
- Don't import Next.js infrastructure, global shadcn resets, or new dependencies for this Vite adaptation.
- Don't fabricate dates, duration, location, technologies, or achievements to fill sample fields.

## Static portfolio motion

The portfolio and blog articles share a fixed 3px top-edge scroll progress line.
`portfolio-critical.css` owns its blue-to-ice tokens and light/forced-colors variants.
The portfolio and articles track document scrolling; section wrappers stay
connected in normal document flow. The shared document-navigation controller drives
the native shell and React route, with progress updated on content/viewport resizing.
Keep this cue decorative, pointer-transparent, and tied to scrolling with a short 160ms ease-out transition, without a spring or
autonomous motion. Reduced motion tracks the scroll position immediately.

The supplied portrait is stored as `public/oleksandr-vinichenko-portrait.jpg`.
Generate the existing 144/288/432px WebP hero variants from that source; blog bylines
and owner avatars reference the named public portrait. Preserve reserved image dimensions.

Prerendered links support native document navigation before hydration. React then
owns navigation, social links, actions, and tech-chip interactions. Keep hero text immediately visible and all
sections ready when selected. Availability pulses run only while their sections and the page are visible.
Reduced motion removes decorative movement. The canvas mesh preserves relative
particle positions through resizing and pauses outside the viewport.
These effects do not change the compact bento dimensions or reserve activity height.

The React navigation retains its moving shared highlight, animated descriptions,
pressed feedback and bottom-right controls dock. The theme, language, and assistant actions remain permanently visible as square 44px targets without a separate opener. Fine pointers let each square grow in both axes beyond the panel height with restrained spring magnification and neighboring-item response; keyboard focus reveals the same localized labels, and reduced motion keeps fixed target sizes. Hydration activates the same Motion implementation used in development. Content stays visible throughout scrolling. The initial theme follows the operating system; after an explicit choice, the dock alternates only between light and dark. Theme colors retain their CSS transitions.
Main-section navigation uses browser-native document scrolling without snapping,
wheel/touch interception, or viewport transforms. Native and React use the same
controller. Section and heading scroll margins follow the measured fixed header's
bottom edge plus 8px of focus-ring clearance through `--portfolio-nav-offset`;
reduced motion navigates instantly. The highlight follows the last section top to
pass 35% of the viewport, with Contact selected at the document bottom. Explicit
navigation updates the anchor; passive scrolling adds no browser-history entries.
Passive wheel/touch listeners cancel a pending navigation destination without
preventing the browser's normal input handling. Achievement tags fade within
stable row space so hover changes cannot move a navigation destination or
restore an old scroll position.
Immediate jumps allow two browser frames for a cancelled native smooth scroll to
settle, then move without animation; new input cancels that pending jump.

Non-hero wrappers use `content-visibility:auto` and `contain-intrinsic-size:1px 800px`.
`contain-intrinsic-block-size:auto 800px` remembers rendered heights on return.
Navigation measures the wrappers, never skipped descendants. Document geometry
remains authoritative for progress, including when estimated heights resolve.
Progress reads the exact document range in ResizeObserver after layout and caches
it between dimension changes. Initial responsive header clearance matches the
prerendered dock; skip identical inherited-property writes to avoid a second
startup style/layout pass.

Production prerenders the complete React tree in all five locales. Preserve its
SVGs, Suspense boundaries and identifier namespace: the first client render must
hydrate that DOM, never recreate it or replace it with native approximations.
Critical CSS and the high-priority responsive portrait remain in the document.
React starts after the first contentful paint, or immediately on pointer/keyboard
intent. Early control clicks are captured and replayed once child handlers are
installed, retaining their order and avoiding duplicate actions.

The React shell owns navigation, the Motion dock, locale changes and section
interactions in development and deployment. Non-hero content retains the existing
content-visibility containment. Heavy map engines and assistant/contact/status
panels stay dynamically imported. Do not run the legacy native portfolio controller
or DOM packing on these documents; its template/mask rewrites and transform-only
dock animation cannot preserve React hydration or interaction parity.
The project gallery retains its separate carousel. TOC labels stay above the shared
highlight, including while pressed, and descriptions animate independently.
Widget presence boundaries suppress the first prerendered entrance, then animate
new carousel words, filtered achievement rows and hover details after interaction.
Inactive or reduced-motion word carousels render a static word and stop their timer.
The particle mesh paints a static initial frame and starts motion on pointer
interaction. It preserves its painted frame during scroll/wheel/touch gestures
and resumes after 1000ms without input, while actually visible. Resize redraws the
static frame; reduced motion never starts playback. Offscreen cleanup cancels
both animation frames and pending resumption.
The live-status dot uses a static halo animated with transform and opacity;
avoid animating box-shadow inside the navigation's backdrop filter. Reduced
motion keeps the halo static.

## Portfolio keyboard and contrast contract

About retains the compact portrait/map/stack composition and the shared blue/ice
palette. Its role eyebrow and restrained heading lead the introduction; technology
names are a wrapping semantic list of static chips with 16px icons and 14px labels.
Preserve the original bento layout: a 12-column desktop grid with the introduction
spanning eight columns, the opportunity panel spanning four columns and both rows,
and equal four-column map/stack cards beneath the introduction. Map and stack keep
their original 220px minimum height. Mobile order is introduction, opportunities,
map, then technologies. Keep the refined typography, ice/blue colors, and translucent
surfaces. The opportunity panel uses a
neutral surface, an explicit availability label, 32px social targets with 14px icons,
44px contact action targets, and a
filled blue Quick Contact action. CV and scheduling are secondary; latest activity
shows at most two published posts, precedes the bottom-aligned actions, and grows
naturally; social links form a vertical
column beside availability. `portfolio-critical.css` owns these scoped
`about-*` styles and consumes the existing portfolio ink, muted, and accent tokens.
All copy comes from the existing five-locale sources. No extra fonts are loaded.

Signed-in owner avatars use the local named portrait for the owner's username or
full name. Shared `ProfileAvatar` reserves square dimensions, requests provider
photos without a referrer, and shows local initials on missing/failed photos.
Avatar failures never depend on another external image service.
The account disclosure fits narrow viewports and closes with Escape. Quick
Contact uses a native modal dialog for background isolation, focus containment,
Escape, and focus restoration; its visible labels are bound to their fields.

Section headings have stable IDs and `tabindex=-1`. Explicit navigation focuses
the heading with `preventScroll`; passive scrolling never steals keyboard focus.
Heading focus uses a visible underline with `:focus-visible` instead of a box outline.
Hover descriptions never focus the toolbar: header layout changes can emit
pointer-entry events while the pointer stays still.
The localized skip link bypasses the navigation. Forward and reverse Tab entry
across deferred sections attaches their content before transferring focus.
Focused content clears the fixed header, including after resizing.

Gallery controls have translated accessible names and at least 44px hit areas.
Left/right arrows work within the gallery, and autoplay pauses during hover,
focus within, offscreen visibility, hidden documents, and reduced motion.
Adjacent project cards retain full text opacity; scale supplies the hierarchy.
Decorative SVGs are hidden from assistive technology. Accessible control names
include their visible label text, and status/map pins without actions are not buttons.

`portfolio-critical.css` owns `--portfolio-muted-text` (#9ca3af dark / #596577 light)
and `--portfolio-accent-text` (#83c3ff dark / #0060cc light). Portfolio palette adapters
consume those tokens. Light green statuses, selected filters, amber badges, and
primary cyan actions use darker shades to meet text contrast without changing hue.

## Assistant knowledge and toolbar state

Maintain the shared ViniJrWidget across the static portfolio and React routes. Blog actions use canonical same-tab links, localized reading labels, wrapped titles, and visible keyboard focus. Source article titles retain their published language. Preserve the existing five-language copy and light/dark controls.

The assistant uses the shared 24px-radius AI chat card for its header, scrollable conversation, and composer. Existing streamed Markdown and validated action buttons remain the conversation contract. The composer may attach up to three files by picker, drag and drop, or pasting clipboard files: non-empty UTF-8 `.txt` or `.md` files of 100 KB each, selectable-text PDFs up to 30 pages, plus JPEG, PNG, or WebP images. PDFs and images total at most 14 MB. Oleksandr's portfolio portrait is sent for questions about his photo or appearance and counts toward Qwen's three-image request limit. Files are removable before send, displayed on the submitted message, transmitted only with that request, treated as untrusted model context, and never persisted or allowed to authorize UI actions. Keep chips/errors directly under the auto-growing draft field and the attach/send row 4px below it. The API indexes the current public CV PDF and curated Markdown career, education, awards, project, and preference facts; refresh the copied `Knowledge/cv-current-*.pdf` when the public CV changes.

Toolbar expansion, chat visibility, messages, the unsent draft, and conversation ID persist for the current browser tab across portfolio, blog, and article navigation, reloads, and browser history. Closing the assistant preserves its closed state while retaining the conversation for reopening. Both shells use the shared tab-state owner; theme and language keep their existing preference storage.

Changing language updates the current page and its URL without restarting the document or replaying page entrances. Retain the active section, document reading position, filters, disclosures, open panels, and drafts. Direct visits still use prerendered language pages; React locale state updates the retained component tree. Keep the current content visible while translations load, commit only the latest language request, and let failed requests be retried. Back/Forward restores the language without remounting widgets or scrolling a retained section back to its heading. Rebind cold map preview activation after translating its markup while retaining its quiet-period behavior.

Manually maintained assistant knowledge lives in versioned Markdown files. Published blog content is synchronized from the running API's database, with separate managed namespaces for each environment. Drafts and stale or deleted revisions cannot enter a managed-index answer. Sync status uses the existing authenticated admin policy and adds no separate editing screen.

## Blog editing and social previews

The blog editor offers always-visible move-earlier, move-later, and remove
buttons on each image. Native buttons provide keyboard and touch access; boundary
moves are disabled. The array order drives previews, saved galleries, and Buffer
media. Reordering is available before the first save and when editing drafts.

BlogMarkdown owns article, comment, and blog editor Markdown rendering. The editor
uses the article prose typography in both themes; feedback retains IssueMarkdown.
Tailwind Typography supplies prose spacing, lists, and tables. Dark code panels
preserve whitespace with or without a language label; only the code/table region
scrolls horizontally. Keep code-copy controls visible to touch and keyboard users.

Social previews show plain text, normalized line endings, and the canonical article
URL returned by the API. Counts include that URL when the Include article link checkbox is checked, using
the existing character limits. Cleared social fields count as zero and skip that
platform when publishing. Unsaved drafts or changed slugs require saving before the link is final.
The checkbox defaults to checked and controls automatic link appending to both
LinkedIn/X posts; manually entered links remain editable copy. Each social preview
labels whether the automatic link is included, switched off, or awaiting a save. Copy comment supplies an English
`Read more @ <articleUrl>` for manual posting; it does not publish a comment.

## Website exploration

Feedback is the canonical discussion surface in the Contact section. Retired
`/issues`, `/issues/new`, and `/issues/:id` pages redirect to the localized
portfolio with `#contact`, retaining searches, composition, and discussion IDs.
New shares use `?issue=id#contact`. Feedback data and authorization remain owned
by the existing comments API, auth provider, and shared issue/detail components.

`feedback-section.css` owns scoped layout tokens, derived from the portfolio and
feedback theme variables. Use a compact heading/account row, a labelled search
field with an explicit clear action, a blue create action, wrapped filters, and
natural-height discussion rows. The document owns scrolling; a sparse list does
not become an empty viewport-sized table. Loading, no discussions, no matches,
and service failure have distinct localized states; failures offer Retry.
Creation and detail dialogs use native modal focus isolation and Escape behavior.
The shared ActionMenu owns popup collision handling with the existing Floating UI
dependency, its open state, Escape/focus restoration, and reduced motion.

Explore's issues/community activities target `section:contact`. Closing the guide
settles before navigation takes focus. Panel/control activities first navigate to
their owning section, including when entered from a blog route. Progress IDs stay
stable; visiting the visible Feedback surface records the existing issues visit.

Keep OV's About shortcut and expanding name. A separate Explore button beside it
opens thirteen grouped challenges, shared with blog and portfolio headers. Use the
existing blue/ice accent, Inter/Geist typography, visible focus, and both document
themes. The panel uses the native dialog pattern already used by article galleries:
an anchored desktop surface and a bottom sheet below 640px. Its CSS and complete
five-language descriptions load with the panel; recording never imports React.

The registry and browser store own stable completion IDs. Required local steps
alone determine progress; service/content/account features and all submissions
remain optional. Record explicit applied interactions, rendered dialogs, and two
seconds in an active visible section. Initialization, restored settings, automatic
carousel movement, and OS theme changes never earn control checks. An assistant
answer requires a nonempty response, a done event, and no error or abort.

Exploration progress and notification preference persist in this browser across
routes, tabs, languages, reloads, and return visits, independently of tab-scoped
chat state. Storage failure falls back to memory. Outbound checks acknowledge
clicks, never successful downloads, sharing, or meeting bookings.

Combine new checks over 750ms into one six-second notice, no more than once per
ten seconds, with no backlog. Suppress notices on initial rendering, in the guide,
under blocking overlays, when hidden, or when muted. Notice activation opens the
relevant group. Show required completion quietly; keep optional features available.
Reset requires inline confirmation and preserves the notification preference.

The guide leads with the first unfinished required activity, followed by a
session-local Show unfinished filter. It filters completed required steps and
extras without changing recorded progress; opening a group from a notification
reveals it even if the filter previously hid it. Activity names are full-width
buttons with destination arrows, and completed activities remain available to
revisit. Optional activities share one heading and explanation within their group.

Keep the title, required progress, next activity, and compact notification/reset
footer outside the main checklist scroller. Allow overflow recovery in short
landscape viewports and with enlarged text. Reset explains that checks are cleared
and notifications retained; focus Cancel initially and return to Reset on cancel.
Keep one polite live region mounted through progress and locale updates. Notices
pause their expiry while hovered or focused. Hover colors apply only to devices
with hover and a fine pointer; pressed and expanded states remain independently
visible, without introducing motion.

`src/lib/exploration.css` remains the scoped runtime token owner. Its text and
accent roles consume `--portfolio-muted-text` and `--portfolio-accent-text` when
available, with theme-specific fallbacks for React routes. Only confirmed Reset
uses the scoped danger text token; routine exploration keeps the blue/ice accent.

## Initial timeline viewport following

On the first pass, downward wheel or touch movement reaches the first dot at
40% of the viewport height. The entry event only positions the viewport and does not advance the line.
Further input advances one pixel of SVG arc length per input pixel; wheel events
are capped at 80px consistently across all rows to limit inherited momentum. The page stays still on horizontal sections and follows the
curve vertically, keeping its tip at that same height. Cards reveal once at their
dots. Finishing the final dot releases scrolling permanently for this mount.
Arrow/Page/Space keys advance the same walkthrough; Tab, Escape, Home, and End
bypass it and expose all entries. Navigation outside the timeline, resizing
during the walkthrough, filtering, and reduced motion also release the follow
behavior. Reserved expanded entry heights keep path geometry stable. This is
the explicit exception to the portfolio's normal native document scrolling.

After the initial pass, native document scrolling continues to drive the bold
accent in both directions, from the first dot to the last dot crossing the 40%
viewport line. Revisits never pin the viewport, hide cards, or reopen details.
Reduced motion retains the complete accent.

The final reveal holds the viewport for 650ms so its 480ms fade can finish
before wheel, touch, or scroll keys resume document scrolling. The hold is
one-time; Escape/navigation and reduced motion still bypass it.

Prepare the rail and reserved row heights within 200px of the viewport, then
observe resizes. Batch row reads before height writes. Keep keyboard bypass
handlers active before the rail is prepared, including Escape from the hero.

## Vini jr. robo-bear

Vini jr. is a fluid, hand-drawn-feeling cartoon mechanical bear rendered on a
single Retina-scaled canvas (`mascotPose.ts` + `mascotRenderer.ts`). A unified
cobalt-blue ceramic silhouette with deep-indigo outer contours, porcelain
acoustic ear dishes, a glossy midnight-indigo bear-mask OLED visor, luminous
ice-cyan eyes and expressions, coral-pink LED blushes, a live telemetry chest
core, subtle twin aero-pack pods, and integrated palm/boot repulsor thrusters
make powered flight, hovering, thinking telemetry, and power-cut free-fall
visually cohesive. The achievement portrait (`art/vini-celebrate.webp`) exports
the matching celebratory pose from the same renderer.

The torso sits at y=70 and boots extend to y=88 in the 96px rig. A fixed portal above the chat
places that seat 1px over the drawer edge, clear of its badge and controls. Chat
events interrupt desktop roaming immediately. Successful answer completion shows
the bulb for 2.8s; direct activation plays a brief reaction without toggling chat.
Mobile has no roaming. Reduced motion uses static seating and expression swaps.
Idle loading, viewport clipping and transform/opacity movement preserve layout.
The five locales own the accessible activation label through `i18n/sections.ts`.

Mascot movement stays spatially continuous: target the fixed chat frame before
its entrance scale finishes, preserve current position and velocity on
interruptions, and brake along a single arc before a small landing settle.
Never reset position on flight-to-perch handoff. Drawer resizing retargets springs;
the canvas plays complete poses for the landing, seated idle and reactions.
Reduced motion retains immediate static seating.

The achievement highlights use the celebratory pose and reserve space in the
prerendered page. Opening chat from the dock launches the bear from offscreen
or interrupts its current scene. The bear banks and brakes before seating.
Plumes grow on ignition and fade on approach.

For edge peeks, draw the reaching paws and the body in perspective for the
selected edge. Plant the paws while the head rises, looks and sinks. The paw
paint crosses the card edge, while the card occludes the body.
