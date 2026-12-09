# Architecture decision records

Each decision that shapes the page or how we work on it, one file per decision (`template.md`). An accepted ADR is never rewritten: a new one supersedes or amends it (`scripts/adr-check.mjs`, managed by the studio's `estandar` repo).

| ADR | Decision | Status |
| --- | --- | --- |
| [ADR-0001](0001-every-change-comes-from-a-ticket-branch.md) | Every change comes from a ticket branch merged with --no-ff | Accepted |
| [ADR-0002](0002-no-ai-attribution-in-commits.md) | No AI attribution in commits or pull requests | Accepted |
| [ADR-0003](0003-one-static-page-on-github-pages.md) | One static page on GitHub Pages, with no build and nothing from other servers | Accepted |
| [ADR-0004](0004-the-page-follows-the-hour-outside.md) | The page follows the hour outside, with Farola's five moments | Accepted |
| [ADR-0005](0005-brand-assets-wordmark-and-white-poncho.md) | The name in calligraphy in the menu, and the white poncho as the small icon for now | Accepted |
| [ADR-0006](0006-english-page-built-from-the-spanish-one.md) | The English page is built from the Spanish one | Superseded by ADR-0007 |
| [ADR-0007](0007-english-by-default-spanish-at-es.md) | samanthabreak.com opens in English; Spanish lives at /es/ | Accepted |
