# ADR-0001: Every change comes from a ticket branch merged with --no-ff

- **Status:** Accepted
- **Date:** 2026-12-09
- **Applies to:** nothing (process)
- **Enforced by:** ci, review

## Context

Until 2026-12-08 every change to the landing went straight to `main`, and pushing `main` publishes samanthabreak.com at once. The studio's apps already work from tickets (`docs/backlog/`), with one branch per ticket and `--no-ff` merges, as the shared standard asks.

## Decision

- Every change starts from a ticket in `docs/backlog/tickets.json` and lives on a branch `type/T-NNN-short-description`.
- Commits are conventional, in English, with `Refs: T-NNN`; the last one says `Closes: T-NNN`.
- The branch goes back to `main` with `git merge --no-ff`, never squashed. Linear history is never required.
- `scripts/protect-main.sh`, run by the `pre-commit` hook, refuses commits made directly on `main`. Merge commits do not run `pre-commit`, so `--no-ff` merges pass.
- Commit, merge and push only with the maintainer's OK, given in the session that does it. Pushing `main` publishes the site.

## Consequences

- The site only changes through a reviewed merge, and the history says which ticket each change belongs to.
- The local hook is the first barrier; GitHub's protection of `main` (no force push, no deletion, CI required) is set up separately with the maintainer's OK.
