# GitHub Copilot Instructions

## Architecture & Responsibilities

- Turborepo + `pnpm` monorepo. Runtime apps live under `apps/*`; shared UX/game logic under `packages/*`; gameplay plugins under `packages/plugins/*` (indexed by `pnpm-workspace.yaml`).
- Backend (`apps/backend`) is Express + Socket.IO. HTTP entries in `src/routes`, socket lifecycle in `src/socket/server.ts`, and domain logic under `src/services`. `roomService.ts` + `roundSessionService.ts` coordinate Prisma persistence (`prisma/schema.prisma`) and in-memory state via `roomManager`.
- Frontend (`apps/frontend`) is Next.js 14 + Tailwind + `next-i18next`. Socket-based hooks in `apps/frontend/lib` (`useRoomState`, `useGameSession`, `useGameFlow`, etc.) drive the UI. The new gameplay UI composes `components/game-flow/*` via `GameFlowView`.
- DTOs, socket payloads, and virtue rules come from `packages/shared`. Core mechanics live in `packages/game-engine`; update these first, then mirror in backend/frontend. Plugins must implement `GameEnginePlugin` (`packages/game-engine/src`).

## Critical Workflows

- Install once with `pnpm install`. Dev servers: `pnpm dev:backend` (`tsx watch src/index.ts` on 4200) and `pnpm dev:frontend` (Next dev on 3200). `pnpm dev:all` runs `pnpm run build:packages` first so shared packages emit before Turbo spawns app dev servers.
- DB changes: edit `prisma/schema.prisma`, then `pnpm -w prisma db push`. Seed with `pnpm db:seed` (upsert logic in `prisma/seed.ts`).
- Testing: `pnpm test` (Turbo fan-out; Jest config at repo root), `pnpm --filter game-engine test` for engine logic, Playwright specs under `tests/e2e` (disabled unless you flip their env flags). `pnpm lint` uses Next/ESLint presets.
- Room cleanup: defaults now every 60s with 5‑minute idle window (`ROOM_AUTOCLEAN_*` / `ROOM_IDLE_TIMEOUT_MS` via `apps/backend/src/config/roomCleanup.ts`). Disconnect handling in `apps/backend/src/socket/server.ts` must keep player `status` / `lastActiveAt` accurate so `purgeStaleRooms` can safely delete bot-only or stale rooms.

## Conventions & Patterns

- Naming: directories kebab-case, files snake_case (see `docs/next_steps.md`). TypeScript everywhere; base compiler options in `tsconfig.base.json`.
- Localization parity required: any text rendered in React must exist in both `apps/frontend/public/locales/ru/common.json` and `.../kz/common.json`, consumed through `useTranslation('common')`.
- Socket contracts originate in `packages/shared/src/types/socket.ts`. Update shared types before backend handlers (`apps/backend/src/socket`) or frontend hooks. Socket identity helpers live in `apps/frontend/lib/socket.ts` (`syncSocketUserId`, `syncSocketAuthToken`).
- UI stages are composable components (`components/game-flow/{AnswerStage,ReviewStage,ResultsStage,...}`). Pass data via `GameFlowView` rather than branching inside stages; keep scoreboard reads defensive (virtue totals can be missing).
- Room lifecycle flows through shared helpers: `RoomCreateForm` on the frontend posts to backend services where `roomService` enforces password/privacy rules and `roomManager` snapshots state. Do not bypass these helpers.

## Integration Notes

- Env files: copy `.env.example`. Key vars include `NEXT_PUBLIC_BACKEND_URL`, DB credentials, JWT secrets, and the new cleanup knobs (`ROOM_AUTOCLEAN_INTERVAL_MS`, `ROOM_AUTOCLEAN_IDLE_MINUTES`, `ROOM_IDLE_TIMEOUT_MS`, `ROOM_AUTOCLEAN_BATCH_LIMIT`). Backend env parsing lives in `apps/backend/src/config/env.ts` + `config/roomCleanup.ts`.
- Game plugins mirror `packages/plugins/example-plugin`; expose them via `packages/plugins/index` and wire through backend services consuming `@fairpath/plugins`.

## AI Agent Workflow

- Log WIP in `docs/next_steps.md` before editing and mark items done when finished.
- Prefer `apply_patch` for edits; never revert user changes unless explicitly asked.
- All shell snippets must be PowerShell-ready (use `;` to chain, no `&&`). If you skip a build/test, mention the exact command the user should run.

## Known Hotspots

- Round/appeal handling is mid-refactor. Coordinate changes across `roundSessionService`, `useGameFlow`, shared socket types, and `packages/game-engine` before touching timers or stages.
- Room cleanup + disconnects are tightly coupled; mismatched logic can delete active rooms or leak bots.
- Ports 3200/4200 often collide with stale dev servers—stop old processes before `pnpm dev:all`.
