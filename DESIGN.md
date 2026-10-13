---
name: "Oleksandr Vinichenko portfolio"
description: "A multilingual software portfolio with structured career history"
colors:
  dark-background: "#0a0a0f"
  light-background: "#f7fafc"
  dark-surface: "#101017"
  light-surface: "#ffffff"
  dark-ink: "#f4f4f5"
  light-ink: "#0f172a"
  dark-muted: "#a1a1aa"
  light-muted: "#596577"
  dark-rule: "rgba(255, 255, 255, 0.12)"
  light-rule: "#dce2e8"
  work: "#38bdf8"
  work-light: "#0369a1"
  education: "#a78bfa"
  education-light: "#6d28d9"
typography:
  headline:
    fontFamily: "Inter, Geist, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "clamp(26px, 3vw, 36px)"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Inter, Geist, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "clamp(18px, 1.4vw, 20px)"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Inter, Geist, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "15px"
    lineHeight: 1.7
  label:
    fontFamily: "Inter, Geist, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "13px"
    fontWeight: 500
rounded:
  panel: "28px"
  pill: "999px"
spacing:
  panel-desktop: "32px"
  panel-mobile: "20px"
  row: "24px"
  header: "24px"
components:
  background-panel:
    backgroundColor: "{colors.dark-surface}"
    textColor: "{colors.dark-ink}"
    rounded: "{rounded.panel}"
    padding: "{spacing.panel-desktop}"
  background-panel-light:
    backgroundColor: "{colors.light-surface}"
    textColor: "{colors.light-ink}"
    rounded: "{rounded.panel}"
    padding: "{spacing.panel-desktop}"
  background-filter:
    backgroundColor: "transparent"
    textColor: "{colors.dark-muted}"
    rounded: "{rounded.pill}"
    padding: "8px 14px"
    typography: "{typography.label}"
  background-filter-selected:
    backgroundColor: "{colors.dark-rule}"
    textColor: "{colors.dark-ink}"
    rounded: "{rounded.pill}"
    padding: "8px 14px"
    typography: "{typography.label}"
  background-disclosure:
    backgroundColor: "transparent"
    textColor: "{colors.dark-ink}"
    padding: "24px 12px 24px 0"
    typography: "{typography.title}"
---

# Design System: Oleksandr Vinichenko portfolio

## Overview

**Creative North Star: "Incumbent portfolio identity"**

The existing portfolio identity uses Inter/Geist, cool neutral surfaces, rounded panels, Lucide icons, and light/dark themes. This record merges the approved Background extension into that identity; it does not establish a new global visual world.

The local signature is a continuous career spine: right-aligned desktop dates, short lateral offsets, and aligned content. The supplied editorial résumé reference informs lighter entry typography, dotted dividers, and a desktop column of concise skill badges; the existing cool themes remain in place. Work and education receive equal weight. These rules describe the implemented Background surface; existing shared components remain authoritative elsewhere. No raster assets are required.

**Key Characteristics:**

- Cool light/dark surfaces with restrained borders.
- Equal work and education prominence in open timeline rows.
- Aligned text, reserved connectors, and independent disclosures.
- Localized controls, semantic markup, and reduced motion.

## Colors

### Primary

Sky accents identify work through its circular marker; the darker light-theme variant preserves legibility.

### Secondary

Violet accents identify education through its diamond marker, with a darker light-theme variant. The primary/secondary palette roles communicate category rather than seniority or importance; both categories receive equal visual weight.

### Neutral

Page backgrounds come from the public wrapper in `LogicCommandCenter.Client/src/App.tsx`. Background surfaces, ink, muted copy, and separators come from `--background-*` properties in `LogicCommandCenter.Client/src/components/features/background/background.css`. Frontmatter suffix `-light` selects the light accent; neutral prefixes select the theme. `data-theme='light'` switches the component properties. These scoped values take precedence over the generic UI-library theme tokens.

**The Equal Weight Rule.** Use visible category text and circle/diamond geometry alongside color; neither category receives a larger title, row, or control.

## Typography

Use the inherited Inter/Geist sans stack. The frontmatter headline, title, body, and label roles map respectively to the Background section heading, entry heading, expanded description, and filter controls. Supporting organization/subtitle copy uses a quieter size (14px, line-height 1.6). Category labels use muted inline text (11px, weight 400); skill badges use the same modest weight and size. Dates use tabular numerals (13px desktop, 12px mobile); descriptions stop at a comfortable measure (70ch). Long localized text wraps rather than truncates.

## Layout

The existing section container stays centered (maximum 1240px) with responsive page padding. Background uses one surrounding panel and grows through the existing section scroller without creating a nested vertical scroller. Header controls wrap naturally.

Desktop row buttons reserve dates, rail, and content in three columns (170px / 48px / remaining width). Dates align right toward the continuous spine. Between 640px and 900px the date column narrows to 135px. Below 640px the grid becomes rail/content (36px / remaining width): dates align left above titles. Desktop skills sit beside the summary; below 1000px they move underneath it. Panel padding uses the frontmatter desktop/mobile tokens; row buttons use the row token for vertical padding and dotted separators.

**The Reserved Rail Rule.** Keep connectors in their own column, preserve title alignment, and do not imply proportional calendar spacing.

## Elevation & Depth

The Background panel uses a solid tonal surface and a subtle border, without a panel shadow. Open rows share that surface. This is local guidance: existing site cards retain their translucent dark gradients and diffuse light-theme shadows. Do not export Background's flat treatment as a site-wide replacement.

## Shapes

Keep the surrounding panel's established radius and pill-shaped filters. Work markers are outlined circles; education markers are softly cornered squares rotated into diamonds. Short horizontal offsets connect the markers to one faint line spanning the complete list, including expanded descriptions.

## Components

### Background filters

All / Work / Education form a semantic button group. Each button exposes `aria-pressed` and controls the ordered timeline. Default controls use muted ink on a transparent surface; selected and hovered controls use the separator tone with primary ink. Buttons have minimum touch height (44px), and visible keyboard focus (2px sky outline, 3px offset). Filtering does not reset expansion state.

### Entry disclosures

Each collapsed row is one full-width semantic button containing its date, title, organization, optional focus, skill badges, and chevron. The entire summary toggles the disclosure; expanded descriptive text remains separate and selectable. Descriptions begin collapsed and expand independently, keyed by stable entry IDs. State persists across filters, locales, themes, and section navigation while the app remains mounted. It is not persisted across reloads. Buttons expose localized `aria-label`, `aria-expanded`, and `aria-controls`; hidden details use `aria-hidden` and `inert`. `aria-describedby` exposes dates, metadata, and skills alongside the disclosure name. Expanded rows have a subtle theme-specific background tint. An inline Lucide chevron rotates for the expanded state. Hover uses the category accent; focus uses that accent (2px outline, 5px offset).

### Timeline and panel

Entries form an ordered list sorted newest first by the localized-data layer. The rail is decorative and hidden from assistive technology. Organization names appear once per row. Empty filtered content uses a localized status message. Selected filters, rail geometry, and focus remain distinguishable in forced-colors mode.

All visible skill and focus labels derive from existing factual descriptions. New skills or departments require supplied evidence. Ordering consistently uses stated end/completion dates, with expected dates explicitly labelled.

Panel entry movement takes 250ms; filter feedback takes 160ms; disclosure height/opacity and chevrons take 180ms. Reduced-motion mode disables component CSS transitions and animations and skips initial panel movement. These interactions belong to Background and do not redefine motion elsewhere.

## Do's and Don'ts

### Do:

- Do preserve the incumbent font stack, cool themes, rounded surfaces, and existing section navigation.
- Do give work and education equal prominence through category text, shape, and color.
- Do reserve the rail column and keep dates above aligned titles on mobile.
- Do keep independent disclosures and localized controls usable with keyboard, touch, and reduced motion.

### Don't:

- Don't nest entry cards or glow decorations inside the Background panel.
- Don't repeat organization names or invent career claims, dates, or credentials.
- Don't make connector spacing proportional to elapsed calendar time.
- Don't turn these local timeline patterns into a global site rebrand.
