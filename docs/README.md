# FairPathAdam Documentation

This index helps developers and AI agents quickly find relevant information.

## Quick Start

- [**SETUP.md**](SETUP.md) - Complete local setup guide (environment, migrations, seeding)
- [**next_steps.md**](next_steps.md) - Central task tracker with `[TODO]/[IN-PROGRESS]/[DONE]` status
- [**next_steps.snapshot.json**](next_steps.snapshot.json) - Machine-readable task tracker for automation

## Gameplay & Mechanics

- [**gameplay/**](gameplay/) - Game mechanics and card management
  - [game_mechanics.md](gameplay/game_mechanics.md) - Core "Путь Адал Азамата" game mechanics
  - [card_manager.md](gameplay/card_manager.md) - Card manager documentation
  - [card_manager_summary.md](gameplay/card_manager_summary.md) - Quick reference
  - [card_manager_ui.md](gameplay/card_manager_ui.md) - UI specifications

## Architecture & Design

- [**architecture/**](architecture/) - System architecture and design patterns
  - [rooms_and_rounds.md](architecture/rooms_and_rounds.md) - Room lifecycle, rounds, timers, card distribution
  - [ui_guidelines.md](architecture/ui_guidelines.md) - UI framework for landing, lobby, and game screens
  - [game_room_ui_plan.md](architecture/game_room_ui_plan.md) - Game room UI implementation plan

## API Contracts

- [**api/**](api/) - API documentation and contracts
  - [rest.md](api/rest.md) - REST API endpoints with payload examples and error codes
  - [socket.md](api/socket.md) - Socket.IO events, acknowledgment protocol, and data structures

> Shared types are defined in `packages/shared` (exported as `@fairpath/shared`)

## Operations & Development

- [**operations/**](operations/) - Development operations, AI agents, and task management
  - [ai-agents/](operations/ai-agents/) - Specialized AI agent instructions
  - [game_implementation_tasks.md](operations/game_implementation_tasks.md) - Implementation checklist
  - [contributors.md](operations/contributors.md) - Contributor guidelines
  - [backend_auth_backlog.md](operations/backend_auth_backlog.md) - Auth feature backlog
  - [frontend_lobby_backlog.md](operations/frontend_lobby_backlog.md) - Lobby improvements backlog

## Concept & Ideas

- [**concept/**](concept/) - Draft ideas and scenarios for future exploration

## Changelog & Archive

- [**changelog/**](changelog/) - Historical documentation and audit reports
  - [2025_11_04_audit.md](changelog/2025_11_04_audit.md) - Repository health audit
  - [2025_10_30_session.md](changelog/2025_10_30_session.md) - Development session log
- [**CHANGELOG.md**](CHANGELOG.md) - Documentation structure change history

---

## Documentation Guidelines

When adding new documentation:

- Place it in the appropriate section (architecture → `architecture/`, API → `api/`, gameplay → `gameplay/`)
- Use `snake_case.md` for filenames, `kebab-case` for directories
- Update section README.md files when adding new documents
- If a document becomes outdated, move it to `changelog/` or replace with a brief note to avoid broken links
- Keep internal links relative and up-to-date
