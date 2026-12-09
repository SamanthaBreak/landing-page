#!/usr/bin/env bash
# Managed by SamanthaBreak/estandar: do not edit in the app; change it in estandar and run `estandar sync`.
# Puts node (and pnpm, if the app uses it) and cargo on the PATH for git hooks, even if the shell loads nvm lazily.
if ! command -v node >/dev/null 2>&1 || ! command -v pnpm >/dev/null 2>&1; then
  export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
  # shellcheck disable=SC1091
  [ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh" >/dev/null 2>&1
fi
[ -d "$HOME/.cargo/bin" ] && export PATH="$HOME/.cargo/bin:$PATH"
if ! command -v node >/dev/null 2>&1; then
  echo "hook: node not found. Load it (for example, 'node -v') or skip the hook with --no-verify." >&2
  exit 1
fi
if [ -f "$(git rev-parse --show-toplevel)/package.json" ] && ! command -v pnpm >/dev/null 2>&1; then
  echo "hook: pnpm not found. Load node (for example, 'node -v') or skip the hook with --no-verify." >&2
  exit 1
fi
