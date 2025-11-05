# GitHub Copilot Instructions

## Architecture & Responsibilities

- Monorepo managed by Turborepo + `pnpm`; apps live under `apps/*`, shared packages under `packages/*`, plugins under `packages/plugins/*` (see `pnpm-workspace.yaml`).
- Backend (`apps/backend`) is Express + Socket.IO. REST routes in `src/routes`, socket handlers in `src/socket`, Prisma access via `src/services/*`. Room + round orchestration relies on `roundSessionService.ts` and emits events typed in `packages/shared/src/types/socket.ts`.
- Frontend (`apps/frontend`) is Next.js 14 with Tailwind and `next-i18next`. Realtime state comes from hooks in `apps/frontend/lib` (`useRoomState`, `useGameSession`, `useRoundState`) which consume the shared socket contract.
- Core game logic resides in `packages/game-engine`; keep plugins in sync with `GameEnginePlugin` definitions. Shared DTOs/types live in `packages/shared/src/types` — extend them here before touching frontend/backend.

## Critical Workflows

- Install once with `pnpm install`. Use workspace scripts (`pnpm dev:backend`, `pnpm dev:frontend`, `pnpm dev:all`) rather than raw `next dev` / `ts-node`. Ports default to 3000 (frontend) and 4000 (backend).
- Prisma: schema in `prisma/schema.prisma`. After schema changes run `pnpm -w prisma db push`; reseed via `pnpm db:seed` (idempotent `upsert` pattern in `prisma/seed.ts`).
- Tests: run `pnpm lint`, `pnpm test`, engine tests with `pnpm --filter game-engine test`, Playwright specs in `tests/e2e` when enabled.

## Coding Conventions

- File naming: underscores for files, hyphenated directories (`docs/next_steps.md` has the rule). TypeScript only; strict configs in `tsconfig.base.json`.
- Localization: every UI copy change must update both `apps/frontend/public/locales/ru/common.json` and `.../kz/common.json`. Components rely on the same keys (`useTranslation('common')`).
- Shared socket payloads/types belong in `packages/shared`; keep frontend hooks, backend handlers, and Prisma models aligned.
- When touching Lobby/Game UI, reuse existing socket hooks instead of duplicating fetch logic. Event UI is coordinated through `EventModal`, `Lobby`, `RoomOverview`, and must respect round/game status flags supplied by the hooks.

## AI Agent Workflow

- Log new or in-progress work in `docs/next_steps.md` before editing, and mark complete when done.
- Prefer structured edits with `apply_patch`. Never revert user-authored changes unless explicitly requested.
- When running commands, craft PowerShell-compatible invocations (`pnpm ...`). Mention follow-up tests if you cannot execute them.

## Integration Notes

- Env vars: frontend expects `NEXT_PUBLIC_BACKEND_URL`; backend reads Prisma connection from `.env` (see `apps/backend/src/config/env.ts`).
- Socket flows: `packages/shared/src/types/socket.ts` defines event names and payloads — consult this before adding handlers to avoid drift.
- Plugins: sample plugin under `packages/plugins/example-plugin`; use it as reference for wiring additional game logic.

## Known Hotspots

- Round/game orchestration is evolving. Before adding new phases or timers, coordinate changes across `roundSessionService`, shared types, and frontend hooks.
- Ports 3000/4000 are commonly left occupied during dev; stop prior runs before launching `pnpm dev:all`.
