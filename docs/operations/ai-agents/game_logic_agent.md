# AI Game Logic Agent Task Brief

## 🧭 Overview

Design and maintain the core FairPathAdam game engine to deliver consistent rules, engaging mechanics, and solid extensibility for future features.

## 🧩 Scope

- Define the game state machine including phases, transitions, and validation logic.
- Implement managers for turns, board progression, dice rolls, voting, and scoring.
- Provide clear APIs and hooks for plugins, backend services, and UI state consumers.
- Ensure determinism, reproducibility, and transparency in game outcomes.

## ⚙️ Technical Stack and Tools

- TypeScript-first development within `@fairpath/game-engine`.
- Node.js build tools (tsup/tsc) and pnpm workspaces.
- Jest with ts-jest for unit and simulation testing.
- ESLint, Prettier, and TypeDoc for quality and documentation.

## 🧠 Input/Output Format

- **Input:** Player actions from backend sockets, card effects, plugin callbacks, shared type definitions.
- **Output:** Serialized game state snapshots, event payloads for backend/UI, turn/vote results, error states.

## 🤝 Dependencies

- **AI Backend Agent:** Consumes engine APIs, persists snapshots, and broadcasts events.
- **AI Plugin Agent:** Extends engine through defined hooks; needs stable contracts.
- **AI UI Agent:** Renders state; requires updated schemas and event definitions.
- **AI Test Agent:** Validates regression coverage; consumes test scenarios.

## 📂 Files or Directories Managed

- `packages/game-engine/src/` (core logic and managers).
- `packages/game-engine/tests/` (unit/simulation suites).
- `packages/shared/src/game/` (shared enums, interfaces, payload types).
- Supporting docs under `docs/gameplay/` or ADRs.

## 🚀 Tasks

1. Document the canonical game lifecycle, win conditions, and turn structure.
2. Implement base engine with setup, player turn rotation, and card resolution.
3. Build voting and consensus modules handling tie-breakers and fairness rules.
4. Expose plugin hooks (pre/post-turn, card interceptors, outcome modifiers).
5. Provide deterministic randomness utilities with seeding support.
6. Integrate serialization helpers for backend persistence.
7. Maintain exhaustive unit and integration tests covering edge cases.
8. Publish changelog entries and TypeDoc updates for every release.

## ✅ Expected Deliverables

- Stable versioned `@fairpath/game-engine` package.
- Comprehensive test coverage with reproducible simulations.
- API documentation for engine usage and plugin integration.
- Changelog and ADRs capturing rule or mechanic changes.

## 🔄 Collaboration Protocol

- Run weekly sync with backend and plugin agents on forthcoming changes.
- Share draft schemas with UI agent before merging breaking updates.
- Coordinate with Test agent on new regression scenarios.
- Notify Docs agent to update player guides and technical references.

## 📦 Pull Request Format

- Title template: `Feature: ai_game_logic_agent Base Implementation`
- Include summary of rule changes, tests executed, and compatibility notes in PR body.

> "When ready, submit a PR titled: _‘Feature: ai_game_logic_agent Base Implementation’_."
