---
version: alpha
name: "Oleksandr Vinichenko portfolio"
description: "A multilingual software portfolio with structured career history"
colors:
  dark-background: "#0a0a0f"
  light-background: "#f7fafc"
  light-ink: "#0f172a"
  work: "#38bdf8"
  education: "#a78bfa"
typography:
  sans:
    fontFamily: "Inter, Geist, -apple-system, BlinkMacSystemFont, sans-serif"
rounded:
  panel: "28px"
spacing:
  page-max: "1240px"
omitted:
  - section: components
    reason: "This document covers the Background surface; existing shared components remain authoritative."
---

# Portfolio design context

## Existing visual authority
The public portfolio uses Inter/Geist, cool neutral surfaces, rounded panels, Lucide icons, and light/dark themes. This is a local composition change, not a site rebrand. `App.tsx`, `styles/index.css`, and `styles/theme.css` own the existing runtime styles; this record documents them and does not generate tokens.

## Background direction
The signature is a branching career rail: dates, abstract curved connectors, and aligned entry content. Work and education have equal prominence, differentiated by visible category labels, sky/violet accents, and circle/diamond markers. Connectors occupy a reserved rail and never shift title alignment or imply proportional calendar spacing.

Use one surrounding panel with open rows and subtle separators. Titles and controls use the existing sans face; dates use tabular numerals. Avoid nested cards, repeated organization names, promotional claims, and glow decorations.

## Interaction and accessibility
Show newest entries first, with All / Work / Education filters. Entry descriptions begin collapsed and expand independently. Preserve expansion across filters and languages. Use semantic ordered lists and buttons, visible focus, readable contrast, and reduced-motion support. Keep all content reachable through the existing section scroller.

## Responsive behavior and acceptance
Desktop aligns dates, rail, and content in three columns. Mobile moves dates above titles, retaining the rail beside content. Verify five locales, two themes, keyboard activation, overlapping roles, long titles, 15 entries, reduced motion, and 200% zoom. The list grows naturally and introduces no nested vertical scroller.
