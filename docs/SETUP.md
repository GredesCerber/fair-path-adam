# FairPathAdam Setup Guide

This guide covers the complete setup process for the FairPathAdam project from a fresh `git clone`.

## Prerequisites

- Node.js 20+ (LTS recommended)
- npm (comes with Node.js)
- PowerShell or compatible shell

## Quick Start (Development)

From the repository root run the bootstrap script that matches your shell. It enables Corepack, activates `pnpm@9.12.0`, installs dependencies, prepares `.env`, applies the Prisma schema, seeds demo data and (optionally) starts both servers.

### Windows (PowerShell)

```pwsh
pwsh -NoProfile -ExecutionPolicy Bypass ./scripts/bootstrap.ps1 --start
```

### macOS / Linux (bash/zsh)

```bash
chmod +x scripts/bootstrap.sh
./scripts/bootstrap.sh --start
```

Drop the `--start` flag if you prefer to launch the servers later with `pnpm run dev:all`.

What the bootstrap script does:

1. Build all shared packages (`@fairpath/shared`, `@fairpath/game-engine`, etc.)
2. Start the backend server on http://localhost:4200
3. Start the frontend server on http://localhost:3200
4. Enable TypeScript watch mode for hot reloading

## Verification Checklist (2025-11-07)

These commands were executed on 07.11.2025 to validate that a fresh workspace still builds and seeds correctly:

- `pnpm install` — lockfile already in sync; installation completes in ~4 s.
- `pnpm build` — succeeds via `turbo run build`; React hook dependency warnings remain for `GameFlowView`/`GameView` (tracked separately).
- `pnpm test` — all 27 Jest suites pass after aligning configs with jsdom and updating appeal tests; Turbo emits a benign "no output files" warning for cached tasks.
- `pnpm -w prisma db push` — reports schema already in sync against `sqlite` datasource.
- `pnpm db:seed` — reseeds 23 virtue cards and refreshes the two demo accounts.

> `pnpm dev:all` starts long-running dev services, so it is not part of this automated verification pass; use it manually when you need the servers.

## What Happens Under the Hood

### First-time Build

On the first run, `pnpm run dev:all` executes:

1. `build:packages` - Compiles all TypeScript packages in `packages/*` to emit `dist/` folders
2. `turbo run dev --parallel` - Starts all dev servers and watchers simultaneously

This ensures the backend doesn't fail with "Cannot find module" errors when importing shared packages.

### Subsequent Runs

Turbo caches the build outputs, so subsequent runs are much faster (typically < 100ms to restore from cache).

## Database Setup (Optional)

If you need database functionality:

```pwsh
# Create .env file with database connection
echo "DATABASE_URL=file:./dev.db" > .env

# Push schema to database
pnpm -w prisma db push

# Seed initial data
pnpm db:seed

The seed step now provisions two demo accounts:

- Email `admin@example.com`, password `admin123`
- Email `player@example.com`, password `player123`

To unlock admin-only routes (card manager, etc.), add `ADMIN_EMAILS=admin@example.com` to your local `.env`.
```

For production, update the provider in `prisma/schema.prisma` to PostgreSQL and provide the appropriate `DATABASE_URL`.

## Development Commands

### Run Individual Services

```pwsh
# Backend only (Express + Socket.IO on port 4200)
pnpm --filter backend dev

# Frontend only (Next.js on port 3200)
pnpm --filter frontend dev

# Both services (alternative to dev:all)
pnpm dev
```

## Production Deployment (PM2)

For Alma Linux (or any systemd-compatible Linux host) we provide a PM2-based production script.

1. Ensure `pnpm` and `pm2` are installed globally (`corepack enable pnpm`, `npm install -g pm2`).
2. Copy or configure the required environment variables in `.env` (database connection, secrets, etc.).
3. From the repository root run:

	```bash
	pnpm start:pm2
	```

The command installs dependencies, runs the Turbo build, regenerates the Prisma client, then launches two PM2 apps described in `ecosystem.config.cjs`:

- `fairpath-backend`: Express + Socket.IO server (`apps/backend/dist/index.js`, port 4200 by default).
- `fairpath-frontend`: Next.js production server (`next start`, port 3200 by default).

Deployment notes:

- Override ports by exporting `BACKEND_PORT` / `FRONTEND_PORT` before running the script.
- Set `NEXT_PUBLIC_BACKEND_URL` (e.g. your public API domain) so the frontend talks to the right backend.
- `pm2 save` is executed automatically; use `pm2 resurrect` after a reboot.
- To stop the stack run `pm2 delete fairpath-backend fairpath-frontend`.

## Troubleshooting

- **PowerShell execution policy blocks the script.** Run PowerShell as Administrator once and execute `Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser`, then rerun `bootstrap.ps1` with `-ExecutionPolicy Bypass`.
- **`corepack` not found.** Install Node.js 18.17+ (Corepack ships enabled by default). As a fallback `bootstrap` uses `npm install -g pnpm@9.12.0`.
- **Corporate proxy blocks `npm install -g`.** Manually download pnpm or use `npx --yes pnpm@9.12.0 <command>` to bootstrap, then rerun the script.
- **SQLite file locked between runs.** Delete `prisma/dev.db` and rerun `pnpm -w prisma db push && pnpm db:seed`.

### Build Commands

```pwsh
# Build everything (packages + apps)
pnpm run build

# Build only shared packages
pnpm run build:packages

# Build specific package
pnpm --filter @fairpath/shared build
```

### Quality Checks

```pwsh
# Run linters
pnpm run lint

# Run tests
pnpm run test

# Format code
pnpm run format
```

## Project Structure

```
FairPathAdam/
├── apps/
│   ├── backend/          # Express + Socket.IO server
│   └── frontend/         # Next.js 14 application
├── packages/
│   ├── shared/           # Shared types and utilities
│   ├── game-engine/      # Core game logic
│   ├── ui/               # Shared UI components
│   └── plugins/          # Game plugins
├── prisma/               # Database schema and migrations
└── docs/                 # Documentation
```

## Troubleshooting

### "Cannot find module" errors on backend start

This happens when shared packages haven't been built yet. Solution:

```pwsh
pnpm run build:packages
```

Then restart the backend. The `dev:all` command handles this automatically.

### Port already in use

If ports 3200 or 4200 are occupied:

```pwsh
# Find and kill processes using the ports (PowerShell)
Get-Process -Id (Get-NetTCPConnection -LocalPort 3200,4200).OwningProcess | Stop-Process

# Or change the ports in package.json scripts:
# frontend: "next dev -p 3201"
# backend: modify PORT in .env or src/config/env.ts
```

### HMR / hot-update 404s in Next.js

This is occasionally harmless. If it persists:

```pwsh
# Clear Next.js cache
Remove-Item -Recurse -Force apps/frontend/.next
pnpm --filter frontend dev
```

### Turbo cache issues

If builds seem stale:

```pwsh
# Clear Turbo cache
Remove-Item -Recurse -Force .turbo
pnpm run build
```

## Environment Variables

Create a `.env` file in the project root (see `.env.example` for reference):

```env
# Database
DATABASE_URL=file:./dev.db

# Backend
PORT=4200
NODE_ENV=development

# Frontend (prefix with NEXT_PUBLIC_ for browser access)
NEXT_PUBLIC_BACKEND_URL=http://localhost:4200
```

## Next Steps

- Review the [Architecture Documentation](./architecture/)
- Check the [API Documentation](./api/)
- Read [Next Steps](./next_steps.md) for current development priorities
- See [README.md](../README.md) for project overview

## PowerShell Compatibility

All commands in this guide are PowerShell-compatible. The project uses `pnpm` commands exclusively, which work identically across platforms.
