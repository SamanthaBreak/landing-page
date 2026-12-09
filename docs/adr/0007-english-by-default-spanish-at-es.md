# ADR-0007: samanthabreak.com opens in English; Spanish lives at /es/

- **Status:** Accepted
- **Date:** 2026-12-09
- **Applies to:** `index.html`, `en/**`, `i18n/**`, `scripts/build-en.mjs`
- **Enforced by:** ci
- **Supersedes:** ADR-0006

## Context

ADR-0006 made the Spanish page the root and generated English at `/en/`. The same day the maintainer asked for the profile to be in English by default.

## Decision

- `es/index.html` is the source, in Rioplatense Spanish, served at samanthabreak.com/es/. Its local files are one folder up (`../img/…`).
- `scripts/build-en.mjs` writes the English page at the root, `index.html`, from `es/index.html` and the pairs in `i18n/en.json`. It moves local paths up to the root and swaps the «English» link for «Español». It fails if a Spanish text in `i18n/en.json` is no longer in the source, or if the result keeps Spanish letters outside comments. `scripts/check-site.mjs` (pre-commit and CI) fails if `index.html` is out of date.
- Both pages name each other with `<link rel="alternate" hreflang>`, with `x-default` pointing at the English root. The menu links to the other language. The language is the visitor's choice: the page never guesses it nor redirects by browser language.
- `en/index.html` only sends old links to the root.
- English screenshots are used where the app speaks English (Farola, QiuAR Scan); the English page says Segmenta and Follow Me speak only Spanish for now.

## Consequences

- Shared links to samanthabreak.com now open in English; Spanish speakers get there with one tap, or by sharing /es/.
- Editing copy is unchanged: change `es/index.html`, add the pair to `i18n/en.json`, run `node scripts/build-en.mjs`. Never edit the root `index.html` by hand.
