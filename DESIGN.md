---
name: "Oleksandr Vinichenko portfolio"
description: "A multilingual engineering portfolio with immediate access to work, evidence and contact details"
colors:
  dark-ground: "#0a0a0f"
  dark-ink: "#ffffff"
  dark-muted: "#9ca3af"
  dark-accent: "#83c3ff"
  light-ground: "#f7fafc"
  light-ink: "#0f172a"
  light-card: "#ffffff"
  light-muted: "#596577"
  light-accent: "#0060cc"
  primary-button: "#0864db"
typography:
  headline:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "clamp(34px, 4.1vw, 56px)"
    fontWeight: 680
    lineHeight: 1.07
  title:
    fontSize: "clamp(28px, 3vw, 38px)"
    fontWeight: 650
    lineHeight: 1.18
  body:
    fontSize: "16px"
    lineHeight: 1.55
  utility:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "12px"
rounded:
  card: "20px"
  button: "11px"
  navigation: "10px"
spacing:
  page-max: "1160px"
  grid-gap: "16px"
  header-height: "70px"
  mobile-header-height: "60px"
---

# Portfolio design

The first screen pairs a portrait with an introduction, availability, résumé, professional profiles and contact details. Burgas, a labeled stack and career highlights complete the grid. A quiet blue grid and particles sit behind opaque surfaces. The portrait uses one responsive source and a stable crop.

## Layout and typography

Use the shared page width and a continuous vertical document. Short, readable lines describe the work. Blue marks primary actions, focus and selected controls. The main résumé button is the only filled primary action in its group. Text and icons identify technologies without relying on hover or color. Reserve diagonal arrows for external destinations opening a separate tab.

The narrow layout prioritizes the portrait, introduction and career highlights. Buttons wrap without clipping translated text. Headings remain below the full-width header. There is no floating toolbar over contact controls. [Portfolio CSS](LogicCommandCenter.Client/src/styles/portfolio-critical.css) and the component styles define actual layout values.

## Work and evidence

Work and Education use a segmented choice above a visible list. Keep the date and context beside the description on wide screens and before it on narrow ones. Let content set the height. Reading does not require scrolling within a widget or expanding a role.

Projects use a two-column grid with recognizable screenshots and real media. Only the visitor starts a video. Direct source and demo links sit beside the details action. The final card adapts to the full available width. Project names, descriptions and role ownership should stay understandable without the gallery.

The three lead awards show result, competition and context. Additional selected awards use compact rows. Search and categories belong to the full archive. Project and award detail panels share a native dialog, evidence viewer, image zoom, keyboard navigation and focus return.

## Controls and accessibility

The fixed header has an opaque backdrop and a compact mobile menu. Language uses a native select with visible locale letters. Theme preference applies before first paint. The map begins with a labeled local image. Remote tiles load on request. The clock reserves enough width for the fallback time zone.

Keep interactive controls clear of the header, preserve visible focus and support keyboard, touch, high contrast and reduced motion. Avoid automatic changes to content while it is being read. The [interaction guide](UX-CONTRACT.md) documents history and dismissal behavior.

## Blog editing and social previews

Image order in the editor drives previews, saved galleries and social media. Keep move-earlier, move-later and remove controls available to keyboard and touch users. Disable movement at boundaries.

Render Markdown in both themes with consistent headings, lists, tables and code blocks. Horizontal scrolling is local to long code and tables. Keep copy controls accessible by keyboard and touch.

The social preview uses plain text, normalized line endings and the canonical article URL when requested. Include the URL in character counts. Empty copy skips a platform. Preserve draft privacy and require a saved slug before presenting a final article URL. Already-sent and newly prepared publications remain distinguishable.

## Vini jr.

The [mascot](LogicCommandCenter.Client/src/components/mascot/README.md) uses one high-density canvas with a cobalt ceramic silhouette, indigo visor, cyan eyes and small thrusters. The public page loads it with the chat. Seat it across the top edge of the drawer, clear of the title, reset and close controls. Resize using the final frame geometry. With reduced motion, show the static seated pose and expression changes.

The force, timing and edge-preview tools are available in the development playground. Keep automatic roaming confined to that playground.
