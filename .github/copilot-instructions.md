# GitHub Copilot Instructions

## Architecture & Responsibilities

- Turborepo + `pnpm` monorepo. Runtime apps live under `apps/*`; cross-cutting packages sit in `packages/*`; gameplay plugins nest in `packages/plugins/*` (`pnpm-workspace.yaml` is the index).
- Backend (`apps/backend`) is Express + Socket.IO. REST under `src/routes`, socket lifecycle in `src/socket`, and every long-lived action funnels through services in `src/services`. Round orchestration and persistence happen in `roundSessionService.ts` and `roomService.ts`, using types from `packages/shared/src/types`.
- Frontend (`apps/frontend`) is Next.js 14 with Tailwind + `next-i18next`. Live state flows through socket-powered hooks in `apps/frontend/lib` (`useRoomState`, `useGameSession`, `useRoundState`, `useGameFlow`). UI for the new flow sits in `components/game-flow/*`, orchestrated by `GameFlowView`.
- Core rules stay in `packages/game-engine`; when game mechanics change, update engine + shared DTOs first, then mirror into backend/ frontend. Plugins must implement `GameEnginePlugin` from `packages/game-engine/src`.

## Critical Workflows

- Install with `pnpm install`. Use workspace scripts (`pnpm dev:backend`, `pnpm dev:frontend`, `pnpm dev:all`) so Turbo builds shared packages before apps. Default ports: 3000 (Next) / 4000 (API/socket).
- Database: schema in `prisma/schema.prisma`. After edits run `pnpm -w prisma db push`; reseed with `pnpm db:seed` (seed uses upsert patterns in `prisma/seed.ts`).
- Tests: `pnpm lint`, `pnpm test` for app suites, `pnpm --filter game-engine test` for engine logic, Playwright specs in `tests/e2e` (disabled by default).
- Cleanup service (`apps/backend/src/services/roomCleanupService.ts`) auto-purges idle bot-only rooms; human players marked `ACTIVE`/`DISCONNECTED` block deletion, so keep disconnect handling in sync with `roomService.leaveRoom`.

## Conventions & Patterns

- Names: files use snake_case, directories use kebab-case (see `docs/next_steps.md`). Strict TypeScript; base config lives in `tsconfig.base.json`.
- Localization parity is mandatory. Any UI string belongs in both `apps/frontend/public/locales/ru/common.json` and `.../kz/common.json`; components read them via `useTranslation('common')`.
- Socket contracts originate in `packages/shared/src/types/socket.ts`. Update the shared payload before touching backend handlers (`apps/backend/src/socket`) or frontend hooks.
- Game flow UI is modular: stages live in `components/game-flow/{AnswerStage,ReviewStage,ResultsStage,...}`. Pass shared props from `GameFlowView` instead of branching inside a stage.
- Room creation/config always flows through shared helpers: `RoomCreateForm` (frontend) posts config, `roomService` hashes passwords and persists settings. Keep password/privacy rules aligned.

## Integration Notes

- Env vars: frontend needs `NEXT_PUBLIC_BACKEND_URL`; backend reads DB connection + cleanup toggles from `.env` (`apps/backend/src/config/env.ts`).
- Socket identity uses `apps/frontend/lib/socket.ts` (`syncSocketUserId`, `syncSocketAuthToken`). Reuse these helpers instead of rolling custom clients.
- Plugins reference implementation in `packages/plugins/example-plugin`; mirror its structure for new gameplay modules.

## AI Agent Workflow

- Record work-in-progress in `docs/next_steps.md` (log before editing, mark when done).
- Prefer `apply_patch` for edits; never roll back user edits unless explicitly asked.
- Commands should be PowerShell-ready (`pnpm ...`). If you skip a test/build, call it out and suggest the follow-up command.

## Known Hotspots

- Round/appeal handling is mid-refactor. Coordinate changes across `roundSessionService`, `useGameFlow`, and shared types before extending stages or timers.
- Scoreboard data may omit virtue totals; guard UI reads (see `components/game-flow/ScoreboardTable.tsx`).
- Ports 3000/4000 frequently collide with stale dev servers—stop old processes before running `pnpm dev:all`.
