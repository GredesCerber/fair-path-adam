## Next Steps — краткий трекер

Этот файл — живой список следующих шагов для репозитория FairPathAdam. Пишите сюда короткие задачи, ответственных и статус; команда (GredesCerber, member-2, member-3, member-4) и агенты-ассистенты будут ориентироваться на этот трекер.

### Важное правило нейминга

- Файлы и одиночные текстовые артефакты используют underscore `_` в имени: `next_steps.md`, `readme.md`, `changelog.txt`.
- Папки (директории) используют дефис `-`: `apps-frontend`, `packages-game-engine`, `prisma-data`.
- Примеры:
  - Путь к файлу: `docs/next_steps.md` (папка `docs` — через дефис/как есть),
  - Компонент: `packages/ui/src/button.tsx` → файл `button.tsx` (underscore не требуется в camelCase файлах внутри пакетов),
  - Конфигурация: `config/.env.example` → файл через underscore если нужно, но папки остаются через дефис.

> Цель: унифицировать имена, чтобы автоматические скрипты и агенты легко находили файлы и могли различать сущности.

### Как пользоваться
- Оставляйте строку задачи, назначайте ответственного и устанавливайте статус: TODO / IN-PROGRESS / DONE.
- Для задач с несколькими подзадачами используйте вложенный список и обновляйте статусы по мере прогресса.

---

### Срочно (1–3 дня)

- [IN-PROGRESS] Подготовить `.github/copilot-instructions.md` с кратким обзором архитектуры, правил разработки и команд
  - Ответственный: GitHub Copilot

- [TODO] Расширить Prisma schema — добавить модели Game, Choice, Answer, Message, Achievement, Plugin, AuditLog; подготовить миграцию и проверить совместимость с SQLite/PG
  - Ответственный: GredesCerber

- [IN-PROGRESS] Реализовать backend: аутентификация (JWT + bcrypt), роуты для создания/присоединения к комнате, endpoints для карточек и снимков игры
  - Ответственный: member-2

- [TODO] RoomManager + Redis integration — персистентные снимки комнат и распределённые блокировки
  - Ответственный: member-3

- [TODO] Черновик API контракта для Socket.IO событий (room/game lifecycle, ошибки)
  - Ответственный: member-2

- [TODO] Согласовать с UX прототип экрана голосования (мобильный + desktop)
  - Ответственный: member-4

### Важные (1–2 недели)

- [TODO] Доделать GameEngine API: createGame, rollbackMove, детерминированное бросание кубика (seed), покрытие unit-тестами (Jest)
  - Ответственный: member-4

- [TODO] Frontend: страницы лобби и игрового раунда, Socket.IO клиент, авторизация, интеграция с UI-пакетом
  - Ответственный: GredesCerber

- [TODO] Seeds: добавить 15–20 карточек, demo users и demo room(s); обеспечить idempotent seeding
  - Ответственный: member-2

- [TODO] Настроить Storybook для `packages/ui` и задокументировать базовые компоненты
  - Ответственный: GredesCerber

- [TODO] Подготовить план нагрузочного тестирования (10/25/50 одновременных комнат)
  - Ответственный: команда

### Инфраструктура / DevOps

- [TODO] Docker Compose для локальной разработки (backend, frontend, redis, postgres/sqlite), makefile / npm scripts
  - Ответственный: member-3

- [TODO] CI: GitHub Actions workflow (install, lint, test, build, prisma migrate/check, seeds smoke test)
  - Ответственный: GredesCerber

- [TODO] Настроить мониторинг логов (pino + log aggregation strategy) и описать формат событий
  - Ответственный: member-2

- [TODO] Подготовить шаблон release notes и чек-лист выката
  - Ответственный: команда

### Неблокирующие / Полезные улучшения

- [TODO] Добавить линтер/форматтер (ESLint/Prettier) правила и проверить husky + lint-staged (pre-commit)
  - Ответственный: member-4

- [TODO] Плейграунды / тесты e2e (Playwright) для критичных сценариев: join room, start game, submit answer, vote flow
  - Ответственный: команда

- [TODO] Создать roadmap по локализации (en/kk) и определить приоритет экранов
  - Ответственный: member-3

- [TODO] Провести ревизию `packages/shared` на дублирующиеся типы и оформить guideline по структуре
  - Ответственный: GitHub Copilot

- [TODO] Собрать пользовательские истории (3–4 сценария) для проверки у фокус-группы
  - Ответственный: команда

### Документация и коммуникации

- [TODO] Обновить README с разделами «Быстрый старт» и «Архитектура» (добавить ссылки на backend/frontend)
  - Ответственный: GredesCerber

- [TODO] Создать `/docs/api_overview.md` с описанием REST + Socket каналов
  - Ответственный: GitHub Copilot

- [TODO] Подготовить onboarding чек-лист для новых разработчиков (инструменты, окружение, соглашения)
  - Ответственный: member-4

---

### Разработка — базовые правила (свод)

1. Ветки:
   - feature/* для новых фич, bugfix/* для багфиксов, release/* для релизных веток, hotfix/* для срочных исправлений.
   - Переименования контента и файлов — через отдельную ветку `chore/rename-files`.

2. Коммиты и PR:
   - Коммиты в формате: `<type>(<scope>): <short summary>` где type ∈ feat|fix|chore|docs|test|refactor, scope — опционально (например `backend`, `frontend`).
   - Перед созданием PR убедитесь, что тесты проходят локально и линтер/форматтер применены.
   - PR должен содержать короткое описание, список изменённых файлов и чек-лист (локальные шаги для проверки).

3. Миграции и база данных:
   - Сначала проектируем и правим `prisma/schema.prisma` в ветке feature, затем делаем `prisma migrate dev --name <short>` (для dev) и добавляем миграцию в PR.
   - Для простоты локальной разработки допускается `prisma db push` при изменениях, но в PR указывайте, были ли созданы миграции.

4. Neat rules:
   - Файлы документации и трекеры — в `docs/` с underscore для файлов: `docs/next_steps.md`.
   - PII и секреты не хранить в репозитории; используйте `.env` и `.env.example` с инструкциями.

5. Форматирование:
   - ESLint + Prettier — правило: `prettier` в end-of-line и минимальная конфигурация в `.eslintrc`.

---

### Короткие команды (локально, в корне репозитория)

Используйте pnpm (workspace):

```pwsh
pnpm install
pnpm -w prisma db push --preview-feature || pnpm -w run prisma:push
pnpm -w run db:seed
```

(Примечание: команды могут отличаться в зависимости от того, где находятся скрипты; смотрите `package.json` в корне и в `apps/backend`.)

---

Если хотите, могу добавить статусы задач в машинно-обрабатываемом виде (YAML/JSON) и подключить автоматическое обновление через husky-скрипт или CI comment — скажите, какой формат предпочитаете.

Последнее обновление: TODO — задача по переименованию и добавлению правил (см. todo-лист).

---

## Расширенный roadmap и подробный backlog (максимум задач)

Ниже — полный набор идей и задач, разбитых по областям. Используйте их как backlog и переносите приоритеты в карточки/PR.

### Milestones

- M1 — Local dev ready: pnpm workspace, prisma client + seed, backend + frontend dev servers, redis optional (local)
- M2 — Core gameplay: Room lifecycle, GameEngine integration, Socket.IO flows (answer/vote/apply), snapshot persistence
- M3 — Stability & infra: Redis RoomManager, worker queue, Docker Compose, Postgres production config
- M4 — Production-ready: CI/CD, e2e tests, monitoring, secrets management, deployment manifest

### Backend (apps/backend)

- Auth & Users:
  - [ ] Register / Login / Refresh token (JWT refresh + access), password hashing (bcrypt)
  - [ ] OAuth2 providers placeholder (Google, GitHub)
  - [ ] Roles & permissions (admin, moderator, player)

- Rooms & Game Flow:
  - [ ] Create room endpoint (with options: maxPlayers, rounds, private/public)
  - [ ] Join / Leave / Kick / Promote host
  - [ ] Snapshot endpoints: saveSnapshot, listSnapshots, restoreSnapshot
  - [ ] Room lifecycle events: startRound, endRound, pause, resume

- Socket handlers (Socket.IO):
  - [ ] Auth handshake for sockets (token-based)
  - [ ] Events: room:join, room:leave, game:start, move:submit, vote:submit, move:apply, move:rollback
  - [ ] Emit events with ack callbacks and error handling

- Persistence & Models:
  - [ ] Expand Prisma models (Game / Choice / Answer / Message / Achievement / Plugin / AuditLog)
  - [ ] Indexes for common queries (roomId, gameId, playerId)
  - [ ] Soft deletes (archiving) for audit

- Admin tooling & metrics:
  - [ ] Admin endpoints to list active rooms and metrics
  - [ ] Healthcheck endpoint, graceful shutdown

### Frontend (apps/frontend)

- Pages & UX:
  - [ ] Landing / Auth / Profile
  - [ ] Lobby: list rooms, create room modal
  - [ ] Room page: chat, players list, settings
  - [ ] Game view: current card, answer screen, vote results, scoreboard

- Socket client & state:
  - [ ] Socket manager (reconnect, backoff), typed events using shared types
  - [ ] Local state management (Zustand / Redux-toolkit) and snapshot replay

- Styling & components:
  - [ ] Tailwind setup, responsive layout
  - [ ] UI library usage from `packages/ui` with design tokens

### packages/game-engine

- Core features:
  - [ ] Implement createGame + rollbackMove
  - [ ] Deterministic RNG for dice (seeded PRNG)
  - [ ] Plugin lifecycle: load/unload, sandboxing, API surface
  - [ ] Persist/restore state snapshots
  - [ ] Unit tests (Jest) for major flows

### packages/shared & packages/ui

- Shared:
  - [ ] Types for all entities, versioned typings JSON
  - [ ] Validation schemas (zod) for runtime validation in both client and server

- UI:
  - [ ] Accessible components (Button, Modal, PlayerList, Card)
  - [ ] Storybook stories and visual tests

### Prisma & Seeds (prisma)

- Schema:
  - [ ] Add missing models: Game, Choice, Answer, Message, Achievement, Plugin, AuditLog
  - [ ] Migrations for Postgres compatibility (Json fields vs String for SQLite)

- Seeds:
  - [ ] Expand cards to 20+ with tags/locales
  - [ ] Demo users and demo rooms
  - [ ] Idempotent seeds and a `--reset` flag for dev

### Infra / DevOps

- Docker & Compose:
  - [ ] Dockerfiles for backend, frontend, worker
  - [ ] docker-compose.dev.yml with redis, postgres (or sqlite fallback)

- CI/CD:
  - [ ] GitHub Actions: 
    - install, lint, typecheck, test, build
    - prisma migrate:deploy or check
    - seed smoke test job for staging
  - [ ] Auto-release on tags, build artifacts

- Secrets & config:
  - [ ] Use GitHub Secrets, .env.example for local dev

### Queues & Workers

- [ ] BullMQ or similar for background tasks (achievement processing, snapshotting, push notifications)

### Monitoring & Observability

- [ ] Integrate Sentry for errors
- [ ] Prometheus metrics endpoint + Grafana dashboard (optional)

### Security

- [ ] Ensure CSP, secure cookies, rate-limiting (express-rate-limit)
- [ ] Penetration checklist: OWASP top 10 review

### Testing

- Unit tests (Jest) per package
- Integration tests for backend API (supertest)
- E2E tests (Playwright) simulating multi-user flows

### Documentation & Onboarding

- [ ] Contributor guide (CONTRIBUTING.md) with setup steps
- [ ] Architecture diagram (README or docs/architecture.md)
- [ ] API reference (OpenAPI / Swagger)

### Tasks для агентов / автоматизаций

- [ ] CI bot that posts PR summary and runs seeds on ephemeral DB
- [ ] Auto-update dependencies PRs (dependabot)

---

Если хотите, могу разбить эти задачи на отдельные файлы в `docs/backlog/*.md` с подробными шагами и чек-листами для каждой задачи и сразу создать базовые GitHub Issues (если подключён репозиторий). Скажите, нужно ли создать `docs/backlog/` и экспортировать туда все пункты.

---

### Машинно-читабельный снимок задач (snapshot)

Ниже быстрый JSON-подобный список основных задач (status: TODO | IN-PROGRESS | DONE). Можно копировать в CI/скрипт для автоматического создания Issue/Board.

```json
{
  "tasks": [
    { "id": "backend.auth", "title": "Backend: Auth & core routes", "status": "IN-PROGRESS", "owner": "member-2" },
    { "id": "backend.socket_contract", "title": "Socket API contract (Socket.IO events + types)", "status": "TODO", "owner": "member-2" },
    { "id": "backend.roommanager", "title": "RoomManager + Redis integration", "status": "TODO", "owner": "member-3" },
    { "id": "prisma.expand", "title": "Prisma schema expansion (Game/Choice/Answer/Message/Achievement/Plugin/AuditLog)", "status": "TODO", "owner": "GredesCerber" },
    { "id": "seeds.expand", "title": "Expand seeds: +30 cards, demo users, demo rooms", "status": "TODO", "owner": "member-2" },
    { "id": "frontend.lobby", "title": "Frontend: Lobby / Game UI + Socket client", "status": "TODO", "owner": "GredesCerber" },
    { "id": "ui.storybook", "title": "Storybook for packages/ui and core component stories", "status": "TODO", "owner": "GredesCerber" },
    { "id": "infra.docker", "title": "Docker Compose (dev) and Makefile tasks", "status": "TODO", "owner": "member-3" },
    { "id": "ci.workflows", "title": "CI: GitHub Actions workflows (install, lint, test, build, prisma)", "status": "TODO", "owner": "GredesCerber" },
    { "id": "tests.loadplan", "title": "Load testing plan (10/25/50 concurrent rooms)", "status": "TODO", "owner": "team" },
    { "id": "monitoring.logs", "title": "Monitoring & logging (pino + aggregation)", "status": "TODO", "owner": "member-2" },
    { "id": "tests.unit_e2e", "title": "Tests: unit (Jest) + e2e (Playwright)", "status": "TODO", "owner": "team" },
    { "id": "docs.api_onboarding", "title": "Docs: docs/api_overview.md & docs/onboarding.md", "status": "TODO", "owner": "GitHub Copilot / member-4" },
    { "id": "shared.audit", "title": "Shared types audit + zod schemas", "status": "TODO", "owner": "GitHub Copilot" },
    { "id": "project.issues_export", "title": "Create GitHub issues for top-priority tasks", "status": "TODO", "owner": "GredesCerber" }
  ]
}
```

Если нужно, могу сгенерировать файл `docs/next_steps.snapshot.json` с этим содержимым или автоматически создать GitHub Issues (потребуется токен и разрешения). Скажите, какой вариант предпочитаете.

