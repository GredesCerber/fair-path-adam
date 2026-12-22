#!/usr/bin/env bash
# The checks CI runs; works locally on Linux as well.
set -euo pipefail
cd "$(dirname "$0")/.."

export NEXT_TELEMETRY_DISABLED=1 COREPACK_ENABLE_DOWNLOAD_PROMPT=0

# The build tool calls `pnpm` itself; without one on PATH, use a temporary shim.
if ! command -v pnpm >/dev/null; then
  shims="$(mktemp -d)"
  corepack enable --install-directory "$shims" pnpm
  export PATH="$shims:$PATH"
fi

pnpm install --frozen-lockfile
pnpm exec prisma generate
pnpm build
pnpm typecheck
pnpm lint
pnpm test
