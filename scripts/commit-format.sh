#!/usr/bin/env bash
# Managed by SamanthaBreak/estandar: do not edit in the app; change it in estandar and run `estandar sync`.
# Requires conventional commits: "type(optional scope)!: description" (see the commits skill).
# Usage: scripts/commit-format.sh <message-file>  or  echo "message" | scripts/commit-format.sh
set -euo pipefail

message=$(if [ $# -gt 0 ]; then cat "$1"; else cat; fi)
# First line that is not a git comment. awk reads the whole message: an early exit (head) breaks
# the pipe under pipefail on long bodies, such as Dependabot's (Farola T-325).
subject=$(printf '%s\n' "$message" | awk '!/^#/ && NF && !done { print; done = 1 }')

# Git's automatic merges, reverts and fixup/squash commits pass.
if printf '%s' "$subject" | grep -qE '^(Merge |Revert "|fixup! |squash! |amend! )'; then
  exit 0
fi

TYPES='feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert'
if ! printf '%s' "$subject" | grep -qE "^($TYPES)(\([a-z0-9._/-]+\))?!?: [^ ].*"; then
  cat >&2 <<MSG
✖ The commit subject is not a conventional commit:
    $subject
  Format: type(scope): description in English
  Types: ${TYPES//|/, }
  Example: fix(editor): keep the routine when the name is left empty
MSG
  exit 1
fi

if [ "${#subject}" -gt 100 ]; then
  echo "✖ The subject has ${#subject} characters; the maximum is 100." >&2
  exit 1
fi
