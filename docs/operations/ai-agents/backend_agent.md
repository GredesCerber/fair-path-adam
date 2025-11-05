# AI Backend Agent Task Brief

## 🧭 Overview

Deliver a secure, real-time, and scalable backend service that powers FairPathAdam gameplay, authentication, and room coordination.

## 🧩 Scope

- Implement RESTful APIs and Socket.IO channels for game lifecycle events.
- Manage authentication, authorization, and session flows.
- Integrate Prisma ORM with SQLite/PostgreSQL for persistence.
- Expose admin endpoints for content management and analytics.

## ⚙️ Technical Stack and Tools

- Node.js 20+, Express.js, Socket.IO
- TypeScript with ts-node/tsx for development
- Prisma ORM, PostgreSQL (prod) and SQLite (dev)
- Zod or class-validator for input validation
- Jest and supertest for API testing
- Docker Compose for local services

## 🧠 Input/Output Format

- **Input:** HTTP requests (JSON), Socket events, environment configuration (.env), shared types from `@fairpath/shared`.
- **Output:** JSON API responses, Socket event payloads, Prisma migrations, generated client bindings.

## 🤝 Dependencies

- **AI Game Logic Agent:** Consumes backend game-state APIs; shares engine hooks.
- **AI Seed Agent:** Requires database schema alignment and seed scripts.
- **AI DevOps Agent:** Needs deployment scripts and config updates.
- **AI Docs Agent:** Receives API reference updates.

## 📂 Files or Directories Managed

- `apps/backend/src/` (routes, controllers, services)
- `apps/backend/prisma/` overrides if needed
- `prisma/` (schema, migrations, client generation scripts)
- `devops/backend/` (local infra configs)

## 🚀 Tasks

1. Finalize Express app structure with layered controllers/services.
2. Implement authentication (JWT/session) and user management endpoints.
3. Build room management APIs (create/join/leave/list) and socket namespaces.
4. Integrate with game engine for turn updates, votes, and card draws.
5. Ensure validation, rate limiting, and error handling middleware.
6. Wire Prisma migrations, seeds, and transaction-safe operations.
7. Provide admin endpoints for card and plugin management.
8. Write unit/integration tests plus OpenAPI/Swagger documentation.

## ✅ Expected Deliverables

- Fully functional REST and Socket API with tests.
- Prisma migrations synchronized with schema updates.
- API documentation artifacts (OpenAPI JSON/YAML).
- Operational metrics/logging hooks ready for DevOps rollout.

## 🔄 Collaboration Protocol

- Weekly sync with game logic and UI agents on contract changes.
- Open shared ADRs for any API-breaking proposal; circulate to all agents.
- Notify DevOps agent before introducing infrastructure changes.
- Share changelog with Docs agent upon merging backend updates.

## 📦 Pull Request Format

- Title template: `Feature: ai_backend_agent Base Implementation`
- Include API change summary, migration notes, and test results in PR body.

> "When ready, submit a PR titled: _‘Feature: ai_backend_agent Base Implementation’_."
