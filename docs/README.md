# FairPathAdam Documentation

Use this index to navigate the living documentation for the project. Each section is intentionally concise and links back to the shared type definitions in `packages/shared`.

## Architecture

- [`architecture/rooms_and_rounds.md`](architecture/rooms_and_rounds.md) — single source for room lifecycle, round phases, timers, and storage strategy.
- [`architecture/ui_guidelines.md`](architecture/ui_guidelines.md) — дружественный UX-каркас для Landing, Lobby и Room без перегруза.

## API Surface

- [`api/rest.md`](api/rest.md) — REST endpoints grouped by domain (auth, profile, rooms, rounds, cards). Includes payload examples and error codes.
- [`api/socket.md`](api/socket.md) — Socket.IO contract, handshake rules, event catalog, and ack/error formats.

## Process & Tracking

- [`next_steps.md`](next_steps.md) — current task tracker with status tags.
- [`next_steps.snapshot.json`](next_steps.snapshot.json) — machine-readable snapshot of the tracker.
- [`changelog-session-2025-10-30.md`](changelog-session-2025-10-30.md) — latest audit session summary.
- Historical notes: [`repo_audit_2025-10-27.md`](repo_audit_2025-10-27.md).
- Concept parking lot: [`concept/`](concept/) — черновики идей и сценариев, когда появятся новые гипотезы.

## Backlog & Auxiliary Docs

- Domain backlog lives under [`backlog/`](backlog/).
- AI agent instructions remain under [`ai_tasks/`](ai_tasks/).

> When adding new documentation, prefer extending these folders instead of creating new root-level files. Keep docs aligned with types exported from `@fairpath/shared` and update this index when structure changes.
