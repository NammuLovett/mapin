---
name: Mapin · Tinta de Estrecho
description: Visual system for Mapin v2 (landing + app). Read before touching UI or copy.
---

# Mapin design system: "Tinta de Estrecho"

Structure follows the awesome-design-md template (theme, colour, type, components, layout, depth, motion, do/don't). The content is Mapin's own.

## 1. Visual theme

Mapin looks like a **two-ink risograph city map that you stamp**. The page is white paper printed in one blue ink (the Strait), with red rubber stamps on top and a yellow highlighter for what you should do next. Hand-written notes in the margins are the local friend talking.

- **Thesis:** the product is a map you collect, so the interface is printed paper plus stamps. It refuses the travel-app default (photo hero, star ratings, glassy cards) and our own first draft (cream ground, black outlines, hard offset shadows).
- **Scene:** used outdoors on a phone, in strong Mediterranean light. So: light ground, saturated ink, big type, no thin grey.
- **Signature:** the stamp. It is the only expressive element and appears where the game happens (landing demo, check-in, celebration, cartilla).

## 2. Colour (3 inks + paper)

| Token | Hex | Role |
|---|---|---|
| `papel` | `#FFFFFF` | Ground of every page. Not cream. |
| `tinta` | `#142C86` | All text and line work on paper (12.1:1 on white). Stands in for black: there is no black. |
| `estrecho` | `#1D3FBF` | The blue ink as a field: hero, bands, primary buttons, map lines (8.3:1 with white). |
| `marea` | `#E3E9FF` | Blue at ~12 %: sea in illustrations, secondary surfaces, inputs. |
| `sello` | `#E4223C` | Stamps and game moments only. Large text or graphics; for small red text use `sello-texto`. |
| `sello-texto` | `#C0142C` | Small red text (6.2:1). |
| `subrayado` | `#FFE14A` | Highlighter: the one primary action per screen, "you are here", the next step. Yellow on `estrecho` is 6.4:1. |
| `niebla` | `#4A5A9C` | Secondary text on paper (6.5:1). Never a neutral grey. |

Strategy: **committed**. Blue fields own whole regions (hero, closing band, app header on scroll), not scattered accents. Red is never used for UI chrome or errors-as-decoration; errors use `sello-texto` with an icon and words.

## 3. Typography

- **Display and UI:** Bricolage Grotesque (variable). Headlines 800 weight, `wdth` 75 (condensed), `opsz` 96, tracking −0.02em, line-height 0.95. Body 400–500 at 17 px / 1.5, measure ≤ 68ch.
- **Margin notes:** Gochi Hand, only for short annotations (≤ 12 words), never for instructions the user needs to act on, never in buttons.
- Scale (mobile → desktop): 52/88 hero, 34/48 h2, 22/26 h3, 17 body, 14 small. Numbers in stamps use tabular figures.
- Sentence case everywhere. No all-caps labels, no eyebrows above headings.

## 4. Components

- **Buttons (one pair):** primary = `subrayado` fill + `tinta` text on blue fields, `estrecho` fill + white text on paper. Secondary = 2 px `estrecho` outline, transparent. Pill shape, min-height 48 px. Press: `scale(.97)` 120 ms. Hover only under `(hover:hover)`.
- **Paper sheet:** white, 2 px `tinta` border at 12 % opacity is NOT used; sheets on paper are separated by space or by a `marea` fill. Sheets on blue are plain white with radius 18 px. One radius scale: 999 (pills), 18 (sheets), 10 (inputs, small tiles).
- **Stamp:** circle with double ring (outer 3 px, inner 1.5 px), text on a circular path, red at 90 % with `mix-blend-mode: multiply`, slight rotation from the place slug (−12°…12°), 1 px ink misregistration. Empty slot: dashed `tinta` ring at 35 % with the place name hand-written.
- **Route line:** dashed 3 px `estrecho` path with round caps, used to connect steps and in the map legend.
- **Map markers:** white disc with 3 px `estrecho` ring; visited = small red stamp; selected = yellow halo.
- **Icons:** authored SVG, 2 px stroke, round caps, `currentColor`. No emoji, no unicode glyphs as icons.

## 5. Layout

- Mobile first at 375 px, single column, 20 px side margins; landing widens to a 12-column grid at ≥ 900 px with the stamp sheet beside the headline.
- Left-aligned text. Generous space above headings, tight below.
- Sections alternate paper and blue fields; never two cards side by side as page structure.
- App: max-width 28rem, sticky bottom nav, map edge-to-edge with a sheet that rises over it.

## 6. Depth

Paper is flat. Only things that float over the map (bottom sheet, nav) get a real shadow: `0 -8px 24px rgb(20 44 134 / .12)`. No hard offset shadows, no glass, no gradients.

## 7. Motion

- Easing: `--ease-out: cubic-bezier(.23,1,.32,1)`; UI 150–250 ms; exits faster than entries.
- Expressive motion only for game events: stamp lands (scale 1.35 → 1, rotate settles, 320 ms, a small ink "splash" ring), neighbourhood completed, level up. One stamp moment on the landing, triggered by the visitor.
- `prefers-reduced-motion`: every animation becomes an opacity fade; nothing is hidden behind an animation.

## 8. Do / Don't

- Do let blue carry whole regions; do keep one yellow action per screen; do write like a local.
- Don't use black, cream, grey neutrals, offset shadows, gradient text, glass, star ratings, numbered 01/02/03 badges (the "how it works" stops are a real sequence and may carry numbers), emoji icons, or an all-caps eyebrow.
- Don't design or imply a logo; the `BrandLogo` slot stays until the user's file arrives.
