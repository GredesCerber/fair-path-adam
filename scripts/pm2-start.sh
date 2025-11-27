#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "[pm2-start] workspace root: ${ROOT_DIR}"

if ! command -v pnpm >/dev/null 2>&1; then
  echo "Error: pnpm is not installed or not in PATH." >&2
  echo "Install pnpm (e.g. via corepack) before running this script." >&2
  exit 1
fi

if ! command -v pm2 >/dev/null 2>&1; then
  echo "Error: pm2 is not installed or not in PATH." >&2
  echo "Install pm2 globally: npm install -g pm2" >&2
  exit 1
fi

cd "${ROOT_DIR}"

echo "[pm2-start] Installing workspace dependencies via pnpm..."
pnpm install --frozen-lockfile

echo "[pm2-start] Building packages and apps (turbo run build)..."
pnpm run build

echo "[pm2-start] Generating Prisma client for the backend..."
pnpm --filter backend exec prisma generate

echo "[pm2-start] Removing stale pm2 processes if present..."
if pm2 describe fairpath-backend >/dev/null 2>&1; then
  pm2 delete fairpath-backend
fi
if pm2 describe fairpath-frontend >/dev/null 2>&1; then
  pm2 delete fairpath-frontend
fi

echo "[pm2-start] Starting pm2 processes from ecosystem.config.cjs..."
pm2 start ecosystem.config.cjs --env production

echo "[pm2-start] Saving pm2 process list..."
pm2 save

echo "[pm2-start] Current pm2 status:"
pm2 status

echo "[pm2-start] Done. Backend listening on ${BACKEND_PORT:-4000}, frontend on ${FRONTEND_PORT:-3000}."
