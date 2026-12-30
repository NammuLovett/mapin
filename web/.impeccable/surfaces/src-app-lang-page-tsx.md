---
version: 1
slug: "src-app-lang-page-tsx"
primary_target: "src/app/[lang]/page.tsx"
related_targets: ["src/components/map-screen.tsx","src/components/cartilla.tsx"]
---

Scope: public landing (/es, /en) and the app screens (mapa, cartilla, ficha, celebración). Mode: persuade (landing), operate (app).
Audience: 18-30 visitors and locals in Ceuta (Erasmus, newcomers, young tourists), on a phone outdoors.
Job: understand "a map you complete with stamps" in one screen and open the map.
Proof: the live app window in the hero (stamp loop) and the tappable stamp demo; no invented numbers.
Constraints: logo slot stays; es/en dictionaries; WCAG 2.2 AA; reduced motion = fades; expressive motion only at game moments.

## Direction contract

THESIS: Mapin follows Nammu's own Figma style guide (file ZiYvcG46mOt17m8QPPaK1r, page "Guía de estilo") as the floor, raised with motion from React Bits. The verbena and "Tinta de Estrecho" directions were rejected and must not return.
OWN-WORLD: white and mint (#E1F9F4) grounds, Mapin green #00AC8D (text #007A64, button #00866E), night navy #293241, Lato 400-900, 6px-radius buttons, the MAP!N logo with the green pin, free Storyset illustrations, round ink stamps in green for the game moments.
STORY: the visitor reads "Explora tu ciudad" with the rotating last word, sees a stamp land on the explorer illustration, scrolls through popular places (3D tilt cards), how it works, the four levels stacking, and opens the map.
FIRST VIEWPORT: left-aligned hero over living contour lines (Waves), green/navy headline with RotatingText word, lead, "¡Exploremos!" magnetic button plus outline button, three counters; explorer illustration on the right with stamp and progress chips.
APP: desktop = left side menu (as in the Figma "Menú" frames) + full-bleed map + floating 410px panel; mobile = header, map, sheet, bottom tabs.
FINISH: every pass (critique, audit, harden, polish) leaves its output in .impeccable/review/; Lighthouse mobile >= 90 and axe 0 errors before calling it done.
