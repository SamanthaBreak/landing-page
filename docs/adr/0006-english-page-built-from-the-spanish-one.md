# ADR-0006: The English page is built from the Spanish one

- **Status:** Superseded by ADR-0007
- **Date:** 2026-12-09
- **Applies to:** `en/**`, `i18n/**`, `scripts/build-en.mjs`
- **Enforced by:** ci
- **Amends:** ADR-0003

## Context

The maintainer asked for the page in English too (T-008). ADR-0003 keeps the site as one static file with no build, and asked for a new ADR if a second language came. Copying the page by hand would leave two copies of the same CSS and JS drifting apart; translating in the browser would hide the English text from anyone without JavaScript and from search engines.

## Decision

- `index.html` stays the source, in Spanish. `i18n/en.json` lists each Spanish text next to its English one.
- `scripts/build-en.mjs` writes `en/index.html`: it replaces every text, points local files one folder up and swaps the «English» link for «Español». It fails if a Spanish text is no longer in `index.html`, or if the result still has Spanish letters outside comments.
- The generated `en/index.html` is committed, so GitHub Pages still serves plain files and nothing is built on the server. `scripts/check-site.mjs` (pre-commit and CI) fails if it is out of date.
- Both pages name each other with `<link rel="alternate" hreflang>`; the menu has a link to the other language. The language is the visitor's choice: the page never guesses it nor redirects.
- The app screenshots stay in Spanish; the English page says so.

## Consequences

- Any change to the Spanish copy needs its English line in `i18n/en.json` and `node scripts/build-en.mjs` before committing; the hook refuses it otherwise.
- This amends ADR-0003 only in that one script now generates a page; there is still no build on the server and nothing loaded from other servers.
