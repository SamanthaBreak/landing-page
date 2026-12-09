#!/usr/bin/env bash
# Managed by SamanthaBreak/estandar: do not edit in the app; change it in estandar and run `estandar sync`.
# Fails if a commit message carries attribution to Claude or another AI.
# Usage: no-ai-attribution.sh <message-file>   (or the message on stdin)
set -euo pipefail

PATTERN='(co-authored-by:.*(claude|anthropic|copilot|openai|chatgpt|gpt-|gemini))|noreply@anthropic\.com|generated with \[?claude|claude\.ai/code|claude-session:'

message="$(if [ $# -gt 0 ]; then grep -v '^#' "$1" || true; else cat; fi)"

if printf '%s\n' "$message" | grep -qiE "$PATTERN"; then
  echo "✗ Commit blocked: the message has AI attribution (a Claude Co-Authored-By or similar)." >&2
  echo "  Lines found:" >&2
  printf '%s\n' "$message" | grep -iE "$PATTERN" | sed 's/^/    /' >&2
  echo "  Remove them from the message and commit again (see .claude/skills/commits/SKILL.md)." >&2
  exit 1
fi
