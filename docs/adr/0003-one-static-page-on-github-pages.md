# ADR-0003: One static page on GitHub Pages, with no build and nothing from other servers

- **Status:** Accepted
- **Date:** 2026-12-09
- **Applies to:** `CNAME`, `.nojekyll`, `scripts/check-site.mjs`
- **Enforced by:** ci
- **Amended by:** ADR-0006

## Context

samanthabreak.com is the studio's page: it presents Farola, Segmenta, Follow Me and QiuAR Scan. It is one `index.html` with inline CSS and JS, images in `img/`, served by GitHub Pages from `main` with the `CNAME`. The studio promises no telemetry. The shared standard is written for apps with a `package.json`, a domain core, tests and e2e.

## Decision

- The page stays static: plain HTML, CSS and JS, no framework, no bundler, no `package.json`. GitHub Pages serves the repo root from `main`; `.nojekyll` makes it serve the files as they are.
- Nothing is loaded from another server: no analytics, no fonts, scripts or images from a CDN. Fonts become outlines or local files.
- `scripts/check-site.mjs` (pre-commit and CI) checks that: every local file the page references exists, every image has alt text, the page has `lang` and a title, and nothing loads from another server.
- From the shared standard, these do not apply while there is no `package.json`: `packages/core` and its layer rules, ESLint/Prettier/lint-staged, typecheck, Vitest, Playwright e2e, knip, the dependency audit and Dependabot. `core.hooksPath` is set by hand (`git config core.hooksPath .githooks`), since there is no `prepare` script.
- What does apply: the managed scripts and `commit-msg` hook, the ADR guard in CI, the backlog, CLAUDE.md, CHANGELOG.md, `docs/adr/` and `docs/process/WORKFLOW.md`.

## Consequences

- Anyone can read the whole site in one file and publish it by merging to `main`; visitors are not tracked by anything the page loads.
- Browser checks (desktop and phone, day and night with `?hora=`, reduced motion) are done by hand, as `docs/backlog/PROCESS.md` asks. If the page grows a build step or a second language with shared parts (T-008), a new ADR decides the tooling and these exceptions are revisited.
