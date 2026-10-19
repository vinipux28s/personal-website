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
    fontSize: "clamp(30px, 3vw, 36px)"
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

## Overview

The latest user-supplied ExperienceSection, TimelineFilter, stylesheet, and attached TimelineEntry are the authority for Background. This replaces the earlier editorial timeline composition within this section. The rest of the portfolio keeps its existing identity and tokens.

Preserve the supplied Trajectory heading with ordinal 02, work/education counters, animated segmented filter, ice accent, compact entry typography, ringed nodes, subtle entry cards, plus controls, numbered details, and visible tags. The user explicitly supplied Geist and these visual details; generic skill warnings about familiar fonts, section labels, or glow effects do not override the request.

## Colors

Background's scoped stylesheet owns the frontmatter palette through --background-ground, --background-ink, --background-surface, --background-muted, --background-rule, and --background-ice. The root html[data-theme='light'] preference supplies the light adaptation immediately, before hydration. Inactive portfolio panes retain their data-palette until selected. These are local variables, not replacements for the global theme.css palette; React does not own the panel's theme attribute.

The header uses the supplied subtle radial ice wash. Active cards blend the card surface at 70%, with a thin ice highlight. Selected filters use an ice tint and border. Small text retains readable contrast in both themes.

## Typography

Use Geist with existing Inter/system fallbacks. Utility dates, counts, categories, detail numbering, and tags use the supplied mono role with installed fallbacks; no new font dependency is required. Entry titles are 16px mobile and 18px from 640px, weight 500. Body/summary copy uses 14px. Categories are compact uppercase labels; Edu is localized independently from the full Education filter label.

## Layout

Use the supplied standalone section: maximum 1024px, 20px mobile/32px larger horizontal padding, and 80px mobile/112px desktop vertical padding. The App wrapper contributes no duplicate padding. The header stacks below 768px and becomes a row above it; the filter fills the available mobile width.

Entries use rail/content columns on mobile and 160px date / 24px rail / remaining content from 768px, with 24px gaps. Desktop dates align right and split known start/end months into two lines. Mobile shows the original localized date label above the title. Rail segments join through row heights and the last ends at its node. The existing section scroller owns the growing history.

## Elevation & Depth

There is no outer panel border or nested surrounding card. Each entry has the supplied subtle active/hover card treatment, ringed node, thin highlight, and tag outlines. Keep the rest of the site's depth treatments unchanged.

## Shapes

Work is a filled diamond and education an outlined circle, matching the supplied code. Active nodes and plus controls use the ice accent. The filter has an inset sliding rectangle; active plus controls rotate 45 degrees into a close glyph.

## Components

Timeline rows appear fully visible as soon as their pane opens. Hover, filter,
and disclosure transitions remain; entering the section does not fade in its text.

The first chronologically sorted entry starts open. A single open ID implements one-open-at-a-time accordion behavior; it can be collapsed to leave none open. Filters and locale/theme changes preserve that ID. Reloading resets it to the first entry. This expressly replaces the prior independent-disclosure behavior.

The title, organization, and always-visible summary form one semantic button. Dates and tags sit outside that button as supplied. Details are a labelled region with aria-expanded/controls, aria-hidden, and inert collapsed content. Native Enter/Space activation and visible keyboard focus remain. Filter counts reflect the complete dataset; the list announces filter changes politely.

Entries are immediately visible; filter movement and disclosure transitions take 300ms. Reduced motion disables the section's animations and transitions. Focus and selected state retain forced-colors equivalents.

Actual data supplies all copy, counts, and tags across five languages. Existing descriptions are retained as numbered details. Known work start/end months produce a calendar-month interval; no education start date, duration, work location, or current-employment claim is invented. Expected/graduated date labels remain explicit. Sorting still uses locale-independent end/completion keys, newest first.

## Do's and Don'ts

- Do reproduce the supplied section and accordion behavior rather than restoring the old layout.
- Do keep the palette scoped, labels localized, and facts grounded in the existing dataset.
- Do keep long entries reachable through the existing scroller.
- Don't import Next.js infrastructure, global shadcn resets, or new dependencies for this Vite adaptation.
- Don't fabricate dates, duration, location, technologies, or achievements to fill sample fields.

## Static portfolio motion

The native portfolio shell owns section transitions. Server-rendered social links,
actions, and tech chips use CSS hover/tap feedback through `data-portfolio-hover`;
they must not require React hydration. Keep hero text immediately visible and all
sections ready when selected. Availability pulses run only in the active pane
while the page is visible. Reduced motion removes decorative movement. The canvas
mesh preserves relative particle positions through resizing and hidden panes.
These effects do not change the compact bento dimensions or reserve activity height.

The native navigation retains its moving shared highlight, animated descriptions,
pressed feedback and rotating controls trigger. Entrance movement uses transforms
with fully visible text and cards. Theme colors retain their CSS transitions.
Section navigation slides only the outgoing and incoming viewport surfaces for
420ms, including distant destinations; it never crosses hidden template panes.
Keep both surfaces connected until their animations finish, then activate the
destination's widgets. Wheel packets during motion cannot skip sections; rapid
clicks retain the latest destination. TOC labels stay above the shared highlight,
including while pressed, and description changes animate independently.
Widget presence boundaries suppress the first prerendered entrance, then animate
new carousel words, filtered achievement rows and hover details after interaction.
Inactive or reduced-motion word carousels render a static word and stop their timer.

## Assistant knowledge and toolbar state

Maintain the shared ViniJrWidget across the static portfolio and React routes. Blog actions use canonical same-tab links, localized reading labels, wrapped titles, and visible keyboard focus. Source article titles retain their published language. Preserve the existing five-language copy and light/dark controls.

Toolbar expansion, chat visibility, messages, the unsent draft, and conversation ID persist for the current browser tab across portfolio, blog, and article navigation, reloads, and browser history. Closing the assistant preserves its closed state while retaining the conversation for reopening. Both shells use the shared tab-state owner; theme and language keep their existing preference storage.

Changing language updates the current page and its URL without restarting the document or replaying page entrances. Retain the active pane, scroll, filters, disclosures, open panels, and drafts. Direct visits still use prerendered language pages; cold widgets remain deferred. Keep the current content visible while translations load, commit only the latest language request, and let failed requests be retried. Back/Forward restores the language without remounting widgets.

Manually maintained assistant knowledge lives in versioned Markdown files. Published blog content is synchronized from the running API's database, with separate managed namespaces for each environment. Drafts and stale or deleted revisions cannot enter a managed-index answer. Sync status uses the existing authenticated admin policy and adds no separate editing screen.
