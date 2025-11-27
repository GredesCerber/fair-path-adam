#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")"/.. && pwd)"
PNPM_VERSION="9.12.0"
SKIP_DB=false
SKIP_SEED=false
START_DEV=false

while [[ $# -gt 0 ]]; do
  case "$1" in
    --skip-db)
      SKIP_DB=true
      shift
      ;;
    --skip-seed)
      SKIP_SEED=true
      shift
      ;;
    --start)
      START_DEV=true
      shift
      ;;
    *)
      echo "Unknown option: $1" >&2
      exit 1
      ;;
  esac
done

step() {
  printf '\n==> %s\n' "$1"
}

ensure_command() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "Error: $1 is not available. $2" >&2
    exit 1
  fi
}

if ! command -v node >/dev/null 2>&1; then
  echo "Error: Node.js is not installed. Install Node.js 18+ before running bootstrap." >&2
  exit 1
fi

NODE_VERSION="$(node -p "process.versions.node")"
NODE_MAJOR="${NODE_VERSION%%.*}"
if [[ "$NODE_MAJOR" -lt 18 ]]; then
  echo "Error: Detected Node.js $NODE_VERSION. Please upgrade to Node.js 18 or newer (20+ recommended)." >&2
  exit 1
fi

if command -v corepack >/dev/null 2>&1; then
  step "Enabling Corepack"
  if ! corepack enable >/dev/null 2>&1; then
    echo "Warning: failed to enable Corepack" >&2
  fi
  step "Activating pnpm@${PNPM_VERSION} via Corepack"
  if ! corepack prepare "pnpm@${PNPM_VERSION}" --activate; then
    echo "Warning: Corepack activation failed, falling back to npm install -g pnpm@${PNPM_VERSION}" >&2
    npm install -g "pnpm@${PNPM_VERSION}"
  fi
else
  echo "Warning: Corepack is not available. Installing pnpm globally via npm." >&2
  npm install -g "pnpm@${PNPM_VERSION}"
fi

ensure_command pnpm "Re-run bootstrap after installing pnpm@${PNPM_VERSION}."

ENV_GENERATOR="${REPO_ROOT}/scripts/generate-env.mjs"
if [[ -f "$ENV_GENERATOR" ]]; then
  step "Generating .env via scripts/generate-env.mjs"
  node "$ENV_GENERATOR"
else
  ENV_FILE="${REPO_ROOT}/.env"
  ENV_EXAMPLE="${REPO_ROOT}/.env.example"
  if [[ ! -f "$ENV_FILE" && -f "$ENV_EXAMPLE" ]]; then
    step "Copying .env.example to .env"
    cp "$ENV_EXAMPLE" "$ENV_FILE"
  fi
fi

cd "$REPO_ROOT"
step "Installing workspace dependencies"
pnpm install --frozen-lockfile

if [[ "$SKIP_DB" == false ]]; then
  step "Pushing Prisma schema"
  pnpm -w prisma db push
  if [[ "$SKIP_SEED" == false ]]; then
    step "Seeding database"
    pnpm db:seed
  fi
fi

if [[ "$START_DEV" == true ]]; then
  step "Starting backend and frontend"
  exec pnpm run dev:all
else
  printf '\nBootstrap complete. The repository is prepared (dependencies installed, schema pushed, seed applied).\n'
  printf 'To start locally run: ./scripts/bootstrap.sh --start  OR  pnpm run dev:all\n\n'
fi
