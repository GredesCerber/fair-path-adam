#!/usr/bin/env bash
# The checks CI runs; works locally on Linux as well.
set -euo pipefail
cd "$(dirname "$0")/.."

export NEXT_TELEMETRY_DISABLED=1

pnpm install --frozen-lockfile
pnpm exec prisma generate
pnpm build
pnpm typecheck
pnpm lint
pnpm test
