# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Visitors to Ceuta** (ferry day-trippers from Algeciras, weekenders, school and cruise groups). They are standing in the street with a phone, often in sun or wind, one hand busy. Their job: decide what to see next and feel they "did" the city.
- **Locals** ("caballas") who want to show their city and earn status by completing it.
- **Secondary, later:** destination managers (Ciudad Autónoma de Ceuta, tourism boards) who want aggregated, anonymised flows. They read the landing, not the app.

## Product Purpose

An illustrated city map made by locals that fills in as you visit. Each place gives a stamp by GPS within a radius (honour only for customs like té moruno). QR stamping was dropped on 13 Dec 2026: a shared photo of the sign let people stamp from home. Stamps complete neighbourhoods and collections, neighbourhoods raise your level (Turista → Explorador → Vecino → Caballa de honor). Success for the pilot: people complete at least one neighbourhood and come back for a second.

## Positioning

USE-IT-style local maps (opinionated, by people from there, no ads) plus a collecting game that only counts real visits. Competitors either list everything with star ratings (Google, Tripadvisor) or are static PDFs. Mapin is neither: it recommends only, and it is completable.

## Operating Context

Pilot city Ceuta (then Jerez). Wind matters (levante / poniente decide the beach), weather from AEMET with visible credit. No domain yet; deployed on Vercel.

## Capabilities and Constraints

- Works without an account (anonymous session or demo mode). A real account (magic link) is offered when you complete a neighbourhood.
- Languages: Spanish (reference) and English. Every visible string lives in the dictionaries.
- Usage data is a possible business model: profiling only with explicit, separate, revocable consent, never pre-checked.
- Location is read only when the user presses the check-in button.
- Undecided: logo (user is generating it; keep the slot), illustrated map artwork (to be generated), AI crawler policy, owner legal data (the site says it is a project in development until then).

## Brand Commitments

- Name: Mapin. The logo slot stays until the user's file arrives. Do not design a logo.
- Voice: a local friend talking. Short, warm, a bit cheeky, never salesy. Ceuta words are welcome (caballa, levante, poniente, campero, té moruno).
- Reference the user likes: USE-IT maps (hand-made, playful, local). Take the spirit, never copy their artwork or layout.

## Evidence on Hand

- Sample catalogue for Ceuta in `src/data/ceuta.ts` (coordinates and texts approximate; beach-per-wind is a guess).
- No photographs, testimonials, user numbers or partners. Do not invent any. Missing legal data shows `[PENDIENTE: …]`.

## Product Principles

1. Only real visits count. The game never rewards cheating or spam check-ins.
2. Recommend, never rate. If locals do not like a place, it is not on the map.
3. Nobody pays to appear on the map.
4. Works with no account and no tracking; everything extra is opt-in.
5. Push people towards less-visited neighbourhoods, not only the postcard spots.

## Accessibility & Inclusion

WCAG 2.2 AA. Readable in bright sun (high contrast, no thin grey text). Targets ≥44 px. `prefers-reduced-motion` turns every animation into a fade.
