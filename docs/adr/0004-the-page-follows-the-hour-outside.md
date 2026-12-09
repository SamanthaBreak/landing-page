# ADR-0004: The page follows the hour outside, with Farola's five moments

- **Status:** Accepted
- **Date:** 2026-12-09
- **Applies to:** `img/rincon/**`
- **Enforced by:** ci, review

## Context

The page started as a night sky. The maintainer asked for a light version by day, warm rather than sky blue. Farola already divides the day into five moments (`hourAt` in its `rincon.ts`) and draws a pixel-art corner for each one.

## Decision

- The visitor's local hour picks the moment: amanecer 5:30–8, día 8–17:30, atardecer 17:30–19:30, anochecer 19:30–21, noche otherwise. Amanecer, día and atardecer set `data-light` on `<html>` and use the warm light palette; the rest use the night one.
- `img/rincon/<moment>.png` is Farola's corner for that moment, composed from its layers (sea, person in a lilac sweater, orange cat) at 520×536, scaled with nearest neighbour.
- The bio's emoji follows the same moment (🌅 ☀️ 🌇 🌆 🌙).
- The page re-checks the hour every 5 minutes. Without JS it shows the night. `?hora=<moment>` previews any moment.
- The hour is read only in the browser; nothing about it is sent anywhere.

## Consequences

`scripts/check-site.mjs` fails if a moment loses its scene or the page stops naming it. Changing the hours or the palette needs a new ADR.
