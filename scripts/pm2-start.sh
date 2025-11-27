#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "[pm2-start] workspace root: ${ROOT_DIR}"

# Capture any pre-set overrides before we load .env defaults
ORIG_NEXT_PUBLIC_BACKEND_URL="${NEXT_PUBLIC_BACKEND_URL-__UNSET__}"
ORIG_NEXTAUTH_SECRET="${NEXTAUTH_SECRET-__UNSET__}"
ORIG_PORT="${PORT-__UNSET__}"
ORIG_FRONTEND_PORT="${FRONTEND_PORT-__UNSET__}"
ORIG_BACKEND_PORT="${BACKEND_PORT-__UNSET__}"

if [ -f "${ROOT_DIR}/.env" ]; then
  echo "[pm2-start] Loading defaults from .env"
  set -a
  # shellcheck disable=SC1090
  . "${ROOT_DIR}/.env"
  set +a
fi

# Restore explicit overrides supplied by the caller (if any)
if [ "${ORIG_NEXT_PUBLIC_BACKEND_URL}" != "__UNSET__" ]; then
  NEXT_PUBLIC_BACKEND_URL="${ORIG_NEXT_PUBLIC_BACKEND_URL}"
fi
if [ "${ORIG_NEXTAUTH_SECRET}" != "__UNSET__" ]; then
  NEXTAUTH_SECRET="${ORIG_NEXTAUTH_SECRET}"
fi
if [ "${ORIG_PORT}" != "__UNSET__" ]; then
  PORT="${ORIG_PORT}"
fi
if [ "${ORIG_FRONTEND_PORT}" != "__UNSET__" ]; then
  FRONTEND_PORT="${ORIG_FRONTEND_PORT}"
fi
if [ "${ORIG_BACKEND_PORT}" != "__UNSET__" ]; then
  BACKEND_PORT="${ORIG_BACKEND_PORT}"
fi

BACKEND_PORT="${BACKEND_PORT:-${PORT:-4200}}"
FRONTEND_PORT="${FRONTEND_PORT:-3200}"

if [ -z "${NEXT_PUBLIC_BACKEND_URL:-}" ]; then
  NEXT_PUBLIC_BACKEND_URL="http://localhost:${BACKEND_PORT}"
fi

if [ -z "${NEXTAUTH_SECRET:-}" ]; then
  if command -v openssl >/dev/null 2>&1; then
    NEXTAUTH_SECRET="$(openssl rand -base64 32)"
  else
    NEXTAUTH_SECRET="$(head -c 32 /dev/urandom | base64 2>/dev/null | tr -d '\n' | cut -c1-44)"
  fi
  echo "[pm2-start] Generated temporary NEXTAUTH_SECRET" >&2
fi

if [ -z "${NEXTAUTH_SECRET:-}" ]; then
  NEXTAUTH_SECRET="autogen-$(date +%s)"
fi

export BACKEND_PORT FRONTEND_PORT NEXT_PUBLIC_BACKEND_URL NEXTAUTH_SECRET

FRONTEND_ENV_PATH="${ROOT_DIR}/apps/frontend/.env.production"
cat >"${FRONTEND_ENV_PATH}" <<EOF
NEXT_PUBLIC_BACKEND_URL="${NEXT_PUBLIC_BACKEND_URL}"
NEXTAUTH_SECRET="${NEXTAUTH_SECRET}"
EOF

echo "[pm2-start] Wrote ${FRONTEND_ENV_PATH}"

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
PRISMA_SCHEMA_PATH="${PRISMA_SCHEMA_PATH:-${ROOT_DIR}/prisma/schema.prisma}"
if [ ! -f "${PRISMA_SCHEMA_PATH}" ]; then
  echo "[pm2-start] Error: Prisma schema not found at ${PRISMA_SCHEMA_PATH}" >&2
  echo "[pm2-start] Set PRISMA_SCHEMA_PATH to the schema location or ensure prisma/schema.prisma exists." >&2
  exit 1
fi
pnpm exec prisma generate --schema "${PRISMA_SCHEMA_PATH}"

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

echo "[pm2-start] Done. Backend listening on ${BACKEND_PORT:-4200}, frontend on ${FRONTEND_PORT:-3200}."
