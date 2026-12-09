# ADR-0005: The name in calligraphy in the menu, and the white poncho as the small icon for now

- **Status:** Accepted
- **Date:** 2026-12-09
- **Applies to:** `img/samantha-break.svg`, `img/samantha-break-wordmark.svg`, `favicon.png`, `apple-touch-icon.png`
- **Enforced by:** review

## Context

Samantha Break is the studio, never an app. «Samantha» is the family's big, warm blanket that brings everyone together; «Break» is the pause. On 2026-12-08 the maintainer tried blanket and poncho icons, and an «SB» monogram, which was turned down.

## Decision

- The menu shows the name «Samantha Break» in Great Vibes (SIL Open Font License), converted to outlines, inline in the page so it takes the text colour by day and by night. `img/samantha-break-wordmark.svg` keeps the same outlines as a file.
- The small icon (favicon, post avatar, iPhone icon) is the white poncho with a rose, lilac and lamp-yellow hem on the night background, «for now». `favicon.png` (64 px) and `apple-touch-icon.png` (180 px) are rendered from `img/samantha-break.svg`.
- The definitive small icon is still open (T-006); its ADR will supersede the second point.

## Consequences

No font is loaded from another server. A new icon means rendering the three files again from the SVG.
