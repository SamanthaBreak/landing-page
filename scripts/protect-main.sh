#!/usr/bin/env bash
# Rejects commits made directly on main (ADR-0001). Merge commits do not run pre-commit, so --no-ff merges pass.
set -euo pipefail
branch=$(git symbolic-ref --short -q HEAD || true)
if [ "$branch" = "main" ]; then
  echo "✖ Direct commits on main are not allowed. Start a ticket branch: git switch -c type/T-NNN-description" >&2
  exit 1
fi
