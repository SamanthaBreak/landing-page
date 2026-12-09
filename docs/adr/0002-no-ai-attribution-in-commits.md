# ADR-0002: No AI attribution in commits or pull requests

- **Status:** Accepted
- **Date:** 2026-12-09
- **Applies to:** nothing (process)
- **Enforced by:** ci

## Context

The studio's standard forbids AI attribution in the history and keeps the maintainer's personal mail out of it. The landing had no hook or CI checking it; its history was clean when this was written.

## Decision

- No `Co-Authored-By` and no «Generated with» in commits or pull requests.
- `.claude/settings.json` leaves the attribution empty; the `commit-msg` hook runs `scripts/no-ai-attribution.sh`, and CI checks every commit in the history.
- Author and committer are always the GitHub noreply address.

## Consequences

A commit with attribution is refused locally and fails CI. The scripts are managed by the studio's `estandar` repo and are not edited here.
