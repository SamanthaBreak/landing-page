# CLAUDE.md

samanthabreak.com: the page of the Samantha Break studio, which makes Farola, Segmenta, Follow Me and QiuAR Scan. Samantha Break is the studio, never an app's name.

## The site

- A static page (inline CSS and JS), images in `img/`, served by GitHub Pages from `main` with `CNAME` and `.nojekyll`. No build, no `package.json`, nothing loaded from other servers (ADR-0003).
- It follows the visitor's hour with Farola's five moments; preview with `?hora=dia` and the rest (ADR-0004).
- Brand: the name in Great Vibes outlines inline in the menu; the white poncho as the small icon, for now (ADR-0005, T-006).
- Languages: the site opens in English. The source is the Spanish page, `es/index.html` (served at /es/); `node scripts/build-en.mjs` writes the English root `index.html` from it and `i18n/en.json`. Never edit the root `index.html` by hand; a change to Spanish copy needs its pair in `i18n/en.json` (ADR-0007). `en/index.html` only redirects old links.
- All motion lives inside `@media (prefers-reduced-motion: no-preference)`; the SVG waves are paused with `pauseAnimations()`.

## Conventions

- The repo is in English. Text visitors read is Rioplatense Spanish, with voseo and without assuming gender.
- Every change comes from a ticket (`docs/backlog/`), on a branch `type/T-NNN-…`, merged with `--no-ff` (ADR-0001, `docs/process/WORKFLOW.md`).
- No AI attribution in commits or PRs (ADR-0002). Author: `Nahuel Quiroga <22972889+matiasz8@users.noreply.github.com>`.
- Commit, merge and push only with the maintainer's OK. **Pushing `main` publishes the site.**
- No telemetry, no counters, no likes. Do not name outside brands as examples in the repo.

## Commands

```sh
node scripts/build-en.mjs                   # regenerate the English index.html after changing es/index.html
node scripts/check-site.mjs                 # both pages hold together and English is up to date (also pre-commit and CI)
node scripts/adr-check.mjs lint             # ADRs well formed (strict: docs/adr/.strict)
node scripts/create-tickets.mjs --view      # regenerate docs/backlog/README.md
~/Documents/personal/estandar/bin/estandar check landing-page
```

## Quirks of this machine

- `node` may need `unset -f node npm npx pnpm nvm _load_nvm; export PATH=$HOME/.nvm/versions/node/v26.13.0/bin:$PATH`.
- `ls` is aliased to eza and can hang in tools; use `/bin/ls`.
- Headless Chrome with `--virtual-time-budget` never ends on this page (its animations are infinite); take screenshots with Playwright.
