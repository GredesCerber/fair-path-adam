# GitHub Copilot Instructions

## Repository Overview
- Monorepo managed with `pnpm@9` and Turborepo. Workspace packages live under `apps/*`, `packages/*`, and `packages/plugins/*` (see `pnpm-workspace.yaml`).
- Backend (`apps/backend`) is an Express + Socket.IO service that will authenticate users, manage rooms, and orchestrate gameplay using Prisma ORM (`prisma/schema.prisma`).
- Frontend (`apps/frontend`) is a Next.js 14 app with Tailwind, `next-i18next`, and shared UI/components. Most files reside in `apps/frontend/pages`, `components`, and `lib`.
- Shared libraries: `packages/shared` (types, config), `packages/game-engine` (core gameplay logic), `packages/ui` (design system), `packages/plugins` (extensible hooks).
- Database layer uses Prisma with SQLite for development (`prisma/prisma/dev.db`). Seed data for cards is stored in `prisma/data/cards.seed.json` and seeded via `pnpm db:seed`.

## Preferred Commands
- Install dependencies: `pnpm install`.
- Generate Prisma client / sync schema: `pnpm -w prisma db push` (or `pnpm prisma migrate dev` when migrations exist).
- Seed database: `pnpm db:seed`.
- Run dev servers: `pnpm dev:backend`, `pnpm dev:frontend`, or `pnpm dev:all`.
- Quality gates: `pnpm lint`, `pnpm test`, Playwright specs via `pnpm --filter frontend test` when configured.
- Always prefer `pnpm` scripts over raw binaries and `turbo` filters when targeting individual apps.

## Coding Conventions
- Filenames use underscore `_`; directory names use hyphen `-` (see `docs/next_steps.md` > "Важное правило нейминга"). Within TypeScript packages camelCase filenames are acceptable when idiomatic.
- Keep code in TypeScript, strict mode enabled (`tsconfig.base.json`). Prefer explicit types and avoid `any` unless justified.
- Align with existing formatting (Prettier) and linting (ESLint). Run formatters where appropriate.
- Follow commit message pattern `<type>(<scope>): <summary>` when suggesting commit text.
- Respect existing comments and documentation; add brief comments only where logic is non-obvious.

## AI Agent Workflow
- Before starting new work, update `docs/next_steps.md` with a `[TODO]` or `[IN-PROGRESS]` entry for the task if it is not already listed.
- Use `apply_patch` or other structured tools for edits. Do not rewrite entire files unless required.
- Never delete or revert user-authored changes without explicit instruction.
- When asked to run commands, craft them for PowerShell (`pwsh`) and prefer project scripts over manual invocations.
- Summaries should mention touched files and pending follow-up actions. Suggest running relevant tests or linters if you cannot execute them.

## Architectural Notes
- Backend routes and socket handlers sit under `apps/backend/src/routes` and `apps/backend/src/socket`. Prisma client access typically goes through service modules (to be expanded).
- Game engine exposes lifecycle hooks (`onMove`, `onAnswer`, `onVote`). Plugins live in `packages/plugins` and follow the `GameEnginePlugin` contract (`packages/game-engine/src/plugins/types.ts`).
- Shared types under `packages/shared/src/types` define entities (`User`, `Room`, `Player`, `Card`, etc.) and transport payloads for sockets and REST.
- Frontend relies on shared types and should stay in sync with backend contracts; place new shared definitions in `packages/shared` to avoid duplication.

## Data & Migrations
- Prisma schema is the single source of truth. When adding models or fields, regenerate the client (`pnpm -w prisma db push`) and consider migrations for production (`prisma migrate dev` + `prisma migrate deploy`).
- Seeds must remain idempotent. Use `upsert` patterns as in `prisma/seed.ts`. Keep large JSON data in `prisma/data/`.
- SQLite is the current dev database; ensure JSON fields are stored as strings (`TEXT`) for compatibility.

## Testing Expectations
- Unit tests will use Jest (configured at workspace level). Put backend tests under `apps/backend/tests` and engine tests under `packages/game-engine/__tests__`.
- End-to-end specs rely on Playwright in `tests/e2e`. Keep selectors stable via `data-testid` attributes.
- When adding features, provide or update tests; mention any gaps explicitly if coverage is pending.

## Documentation & Communication
- Keep `docs/next_steps.md` current: mark tasks `DONE` when finished and add context for new work.
- Prefer Markdown documentation under `docs/`. Follow existing structure and naming conventions (underscores for files).
- Surface API or architecture decisions in README or dedicated docs sections so teammates and agents stay aligned.

## Known Gaps / TODO Highlights
- Backend auth, room lifecycle routes, and Redis-based RoomManager are in progress (`docs/next_steps.md` lists owners).
- Game engine lacks `createGame`, `rollbackMove`, deterministic RNG, and dedicated tests.
- Frontend gameplay flows (lobby, room, voting UI) remain to be implemented.
- CI/CD, Docker Compose, and extended Prisma models are pending; coordinate with responsible owners before large changes.
