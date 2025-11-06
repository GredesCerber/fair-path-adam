# AI Seed Agent Task Brief

## 🧭 Overview

Curate and sustain rich, localized seed data that accelerates development, testing, and demos of FairPathAdam.

## 🧩 Scope

- Author and maintain Prisma seed scripts and content datasets.
- Synchronize seeds with evolving schema, plugins, and gameplay rules.
- Provide multilingual card content and scenario templates.
- Enable automated refresh of local and CI environments.

## ⚙️ Technical Stack and Tools

- Prisma Client with TypeScript (`prisma/seed.ts`).
- pnpm, Turbo tasks, and tsx runner.
- JSON/YAML data files stored under `prisma/data/`.
- Faker or custom utilities for dynamic sample data (optional).

## 🧠 Input/Output Format

- **Input:** Prisma schema, plugin config, gameplay specifications, localization guidelines.
- **Output:** Executable seed scripts, structured data files, validation reports/logs.

## 🤝 Dependencies

- **AI Backend Agent:** Requires fresh datasets for API development.
- **AI Game Logic Agent:** Supplies card effect schemas and rule constraints.
- **AI Plugin Agent:** Provides plugin-specific seeding needs.
- **AI Test Agent:** Consumes deterministic datasets for automated suites.

## 📂 Files or Directories Managed

- `prisma/seed.ts` and supporting modules.
- `prisma/data/` (card, user, room JSON files).
- Seed-related documentation under `docs/data/`.
- Optional automation scripts within `devops/database/`.

## 🚀 Tasks

1. Review schema to map required entities and relations for seeds.
2. Implement modular seed functions (cards, users, rooms, plugins).
3. Ensure idempotency with `createMany` and conflict handling.
4. Provide localization variants for primary card sets.
5. Integrate seed command into CI (`pnpm db:seed`).
6. Validate seed success and log output for troubleshooting.
7. Document update procedures and data ownership guidelines.

## ✅ Expected Deliverables

- Reliable seed command with clear console output.
- Comprehensive baseline card library and demo accounts.
- Seeds compatible with SQLite (dev) and PostgreSQL (prod).
- Documentation detailing datasets and extension steps.

## 🔄 Collaboration Protocol

- Align on schema changes with backend and game-logic agents before modifying seeds.
- Notify plugin agent when new plugin data hooks are introduced.
- Share change logs with Docs and Test agents post-update.
- Participate in release readiness reviews to confirm data freshness.

## 📦 Pull Request Format

- Title template: `Feature: ai_seed_agent Base Implementation`
- Include dataset summary, affected migrations, and sample command output in PR body.

> "When ready, submit a PR titled: _‘Feature: ai_seed_agent Base Implementation’_."
