# How we work: tickets, branches, commits and publishing

Decisions: ADR-0001 (ticket branches) and ADR-0002 (no AI attribution). Tickets: `docs/backlog/PROCESS.md`.

## Step by step

1. **Pick a ticket** from `docs/backlog/README.md`. No ticket, no work: add it to `tickets.json` first and regenerate the view with `node scripts/create-tickets.mjs --view`.
2. **Branch** from an up-to-date `main`: `git switch -c type/T-NNN-short-description` (`feat`, `fix`, `docs`, `chore`, `ci`, `refactor`, `perf`, `style`; 2 to 5 words in English). Mark the ticket «in-progress».
3. **Keep English in step**: the Spanish page `es/index.html` is the source; after changing it, add any new or changed Spanish text with its English to `i18n/en.json` and run `node scripts/build-en.mjs`, which writes the English root `index.html` (ADR-0007). Never edit the root `index.html` by hand.
4. **Commit atomically**, in English conventional commits, with `Refs: T-NNN`. The ADR of a decision goes in the same commit as the change. The hooks check the message, refuse commits on `main` and run `scripts/check-site.mjs`.
5. **Check in a browser** what the ticket touches: desktop and phone width, `/` (English) and `/es/`, every moment with `?hora=amanecer|dia|atardecer|anochecer|noche`, and reduced motion.
6. **Close** the ticket in `tickets.json` (state `closed`), regenerate the view, add the visitor-facing line to `CHANGELOG.md`, in a last commit with `Closes: T-NNN`.
7. **Merge** with the maintainer's OK: `git switch main && git merge --no-ff -F <message-file> type/T-NNN-…`. The message starts with `Merge type/T-NNN-…: what it does`, lists the acceptance criteria met (`- [x] …`) and ends with `Closes: T-NNN`. Never squash. Then `git branch -d type/T-NNN-…`.
8. **Publish** only with the maintainer's OK: `git push origin main`. GitHub Pages serves `main` at samanthabreak.com within a few minutes; check it with `gh api repos/SamanthaBreak/landing-page/pages/builds/latest --jq '.status + " " + .commit[0:7]'`.

## One-time setup in a fresh clone

```sh
git config core.hooksPath .githooks
```

There is no `package.json`, so no `prepare` script does it (ADR-0003). The hooks need `node` on the PATH; `scripts/hook-env.sh` loads nvm if the shell has not.

## Files managed elsewhere

`scripts/adr-check.mjs`, `scripts/no-ai-attribution.sh`, `scripts/commit-format.sh`, `scripts/hook-env.sh` and `.githooks/commit-msg` come from the studio's `estandar` repo. Change them there, then run `~/Documents/personal/estandar/bin/estandar sync landing-page` under a ticket.
