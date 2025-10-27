# Repository Audit — 27 Oct 2025

This document captures the current gaps and quick wins identified during the first-pass review of the FairPathAdam monorepo. The focus spans backend robustness, shared libraries, frontend integration, and developer experience.

## 1. Backend (apps/backend)

- **Input validation missing**: REST endpoints accept arbitrary payloads without schema validation (`auth`, `rooms`, `cards`). Introduce shared Zod schemas in `@fairpath/shared` and reuse across Express controllers and frontend forms.
- **Error handling**: The Express app presently bubbles errors to the default handler. Add centralized middleware that maps known service errors to HTTP codes and redacts sensitive messages before logging.
- **Room service coupling**: `roomService` handles persistence, domain logic, and snapshot timeline management in one module (~750 LOC). Split responsibilities into dedicated services (e.g. `RoomRepository`, `RoomDomain`, `RoomTimeline`) to simplify testing.
- **Redis integration**: `roomManager` depends on Redis, yet there is no feature flag or graceful fallback. Provide a no-op in-memory implementation for local development when `REDIS_URL` is absent.
- **Async timeline writes**: `recordRoomTimelineEvent` swallows persistence errors silently in production. Emit structured logs and surface failures via metrics so incidents are traceable.
- **Tests**: There are no automated smoke tests for critical flows (register, login, create room). Add integration tests with an ephemeral SQLite database and `supertest` in `apps/backend/tests`.
- **Prisma schema hygiene**: Several JSON-like fields (`Room.cardPackIds`, `Room.modifiers`, `Room.virtueWeights`) remain as `String`. Consider switching to `Json` when migrating to PostgreSQL and introduce helper mappers meanwhile to avoid ad-hoc parsing.

## 2. Frontend (apps/frontend)

- **Socket client**: `lib/socket.ts` connects but lacks backoff/retry strategy and typed event emitters. Align with the new Socket.IO contract and share types from `@fairpath/shared`.
- **State management**: Room/game state is handled via React context + hooks; no global store is in place. Introduce Zustand or Redux Toolkit to manage socket snapshots, as noted in next steps.
- **UX debt**: Components such as `VotingPanel.tsx` and `TimelinePanel.tsx` are stubs. Coordinate with UX to flesh out interaction flows, leveraging the contract defined above.
- **Testing**: There are no Playwright or React Testing Library specs for lobby flows. Expand `tests/e2e/basic-flow.spec.ts` to cover create room → join → start game when APIs stabilize.

## 3. Shared Packages

- **Types drift**: `@fairpath/shared` mirrors Prisma models manually. Automate type generation (e.g. `prisma generate --datasource-postgres` + `@prisma/client` types) or document sync steps to avoid divergence.
- **Validation utilities**: No common validation helpers exist yet. Introduce `packages/shared/src/validation` containing reusable Zod schemas for `User`, `Room`, `Game`, etc.
- **Game engine**: `packages/game-engine` lacks implementations for `createSession`, deterministic RNG, and rollback logic. Prioritize these before integrating with sockets to ensure consistent gameplay results.

## 4. Developer Experience

- **Environment management**: Provide `.env.example` with placeholders for `DATABASE_URL`, `JWT_SECRET`, `REDIS_URL`, and frontend URLs. Mention `pnpm db:seed` in README quick start.
- **Scripts & tooling**: Add workspace-level scripts for linting (`pnpm lint`) and type checking (`pnpm typecheck`). Configure `lint-staged` + `husky` once ESLint config is stabilized.
- **Docs**: Centralize API references (`docs/api_overview.md`, `docs/socket_api_contract.md`) and ensure next steps tracker links to relevant specs for quick onboarding.
- **CI**: Set up GitHub Actions to run `pnpm install`, lint, typecheck, and execute backend smoke tests once added.

## 5. Immediate Recommendations

1. Land backend smoke tests alongside the bugfix for cookie/JWT extraction to confirm register/login/create room flows.
2. Extract socket payload types into `@fairpath/shared/src/socket` and consume them on both ends.
3. Draft UX-approved voting UI and align the frontend backlog with the socket contract deliverables.

These items should unblock the urgent MVP milestones and provide clearer guidance for subsequent sprints.
