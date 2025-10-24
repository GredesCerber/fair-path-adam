## Next Steps — unified task tracker

Файл содержит единый, упрощённый стандарт трекинга задач для репозитория FairPathAdam.

Правила:
- Формат задачи: `- [STATUS] Краткое описание` где STATUS ∈ TODO | IN-PROGRESS | DONE
- Ответственный указывается в следующей вложенной строке: `  - Ответственный: <name>`
- Для подзадач используйте вложенные списки.
- Файл предназначен для людей и автоматизации (команды / CI могут парсить этот файл).

---

### Срочные (1–3 дня)

- [IN-PROGRESS] Подготовить `.github/copilot-instructions.md` с кратким обзором архитектуры, правил разработки и команд
  - Ответственный: GitHub Copilot

- [IN-PROGRESS] Провести аудит репозитория и сформировать предложения по первым улучшениям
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
  ## Next Steps — unified tracker (single standard)

  Этот файл — единый трекер задач для репозитория FairPathAdam. Он использует простой, парсируемый формат, пригодный как для людей, так и для CI/скриптов.

  Формат и правила
  - Каждая основная задача — отдельная строка в формате: `- [STATUS] Краткое описание` где STATUS ∈ TODO | IN-PROGRESS | DONE
  - Ответственный указывается в следующей строке как вложенная запись: `  - Ответственный: <name>`
  - Для подзадач используйте вложенные списки (`  - [STATUS] Подзадача`).
  - При изменении статусов редактируйте только соответствующую строку.

  ---

  ## Срочно (1–3 дня)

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

  ## Важные (1–2 недели)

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

  ## Инфраструктура / DevOps

  - [TODO] Docker Compose для локальной разработки (backend, frontend, redis, postgres/sqlite), makefile / npm scripts
    - Ответственный: member-3

  - [TODO] CI: GitHub Actions workflow (install, lint, test, build, prisma migrate/check, seeds smoke test)
    - Ответственный: GredesCerber

  - [TODO] Настроить мониторинг логов (pino + log aggregation strategy) и описать формат событий
    - Ответственный: member-2

  - [TODO] Подготовить шаблон release notes и чек-лист выката
    - Ответственный: команда

  ## Неблокирующие / Полезные улучшения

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

  ## Документация и коммуникации

  - [TODO] Обновить README с разделами «Быстрый старт» и «Архитектура» (добавить ссылки на backend/frontend)
    - Ответственный: GredesCerber

  - [TODO] Создать `/docs/api_overview.md` с описанием REST + Socket каналов
    - Ответственный: GitHub Copilot

  - [TODO] Подготовить onboarding чек-лист для новых разработчиков (инструменты, окружение, соглашения)
    - Ответственный: member-4

  ---

  ## Разработка — базовые правила

  1. Ветки
     - feature/* для новых фич, bugfix/* для багфиксов, release/* для релизных веток, hotfix/* для срочных исправлений.
     - Переименования контента и файлов — через отдельную ветку `chore/rename-files`.

  2. Коммиты и PR
     - Коммиты в формате: `<type>(<scope>): <short summary>` где type ∈ feat|fix|chore|docs|test|refactor, scope — опционально (например `backend`, `frontend`).
     - Перед созданием PR убедитесь, что тесты проходят локально и линтер/форматтер применены.
     - PR должен содержать короткое описание, список изменённых файлов и чек-лист (локальные шаги для проверки).

  3. Миграции и база данных
     - Сначала проектируем и правим `prisma/schema.prisma` в ветке feature, затем делаем `prisma migrate dev --name <short>` (для dev) и добавляем миграцию в PR.
     - Для простоты локальной разработки допускается `prisma db push` при изменениях, но в PR указывайте, были ли созданы миграции.

  4. Документы и нейминги
     - Файлы документации и трекеры — в `docs/` с underscore для файлов: `docs/next_steps.md`.
     - PII и секреты не хранить в репозитории; используйте `.env` и `.env.example` с инструкциями.

  5. Форматирование
     - Использовать ESLint + Prettier. Пока ESLint/Prettier не приведены в порядок, помечать PR описанием о несовместимости.

  ---

  ## Короткие команды (локально, в корне репозитория)

  Примеры (PowerShell):

  ```pwsh
  pnpm install
  pnpm -w prisma db push || pnpm -w run prisma:push
  pnpm -w run db:seed
  ```

  (Примечание: команды могут отличаться; смотрите `package.json` в корне и в `apps/backend`.)

  ---

  ## Расширенный roadmap и подробный backlog

  ### Milestones

  - M1 — Local dev ready: pnpm workspace, prisma client + seed, backend + frontend dev servers, redis optional (local)
  - M2 — Core gameplay: Room lifecycle, GameEngine integration, Socket.IO flows (answer/vote/apply), snapshot persistence
  - M3 — Stability & infra: Redis RoomManager, worker queue, Docker Compose, Postgres production config
  - M4 — Production-ready: CI/CD, e2e tests, monitoring, secrets management, deployment manifest

  ### Backend (apps/backend)

  - Auth & Users:
    - [TODO] Register / Login / Refresh token (JWT refresh + access), password hashing (bcrypt)
    - [TODO] OAuth2 providers placeholder (Google, GitHub)
    - [TODO] Roles & permissions (admin, moderator, player)

  - Rooms & Game Flow:
    - [TODO] Create room endpoint (options: maxPlayers, rounds, private/public)
    - [TODO] Join / Leave / Kick / Promote host
    - [TODO] Snapshot endpoints: saveSnapshot, listSnapshots, restoreSnapshot
    - [TODO] Room lifecycle events: startRound, endRound, pause, resume

  - Socket handlers (Socket.IO):
    - [TODO] Auth handshake for sockets (token-based)
    - [TODO] Events: room:join, room:leave, game:start, move:submit, vote:submit, move:apply, move:rollback
    - [TODO] Emit events with ack callbacks and error handling

  - Persistence & Models:
    - [TODO] Expand Prisma models (Game / Choice / Answer / Message / Achievement / Plugin / AuditLog)
    - [TODO] Indexes for common queries (roomId, gameId, playerId)
    - [TODO] Soft deletes (archiving) for audit

  - Admin tooling & metrics:
    - [TODO] Admin endpoints to list active rooms and metrics
    - [TODO] Healthcheck endpoint, graceful shutdown

  ### Frontend (apps/frontend)

  - Pages & UX:
    - [TODO] Landing / Auth / Profile
    - [TODO] Lobby: list rooms, create room modal
    - [TODO] Room page: chat, players list, settings
    - [TODO] Game view: current card, answer screen, vote results, scoreboard

  - Socket client & state:
    - [TODO] Socket manager (reconnect, backoff), typed events using shared types
    - [TODO] Local state management (Zustand / Redux-toolkit) and snapshot replay

  - Styling & components:
    - [TODO] Tailwind setup, responsive layout
    - [TODO] UI library usage from `packages/ui` with design tokens

  ### packages/game-engine

  - Core features:
    - [TODO] Implement createGame + rollbackMove
    - [TODO] Deterministic RNG for dice (seeded PRNG)
    - [TODO] Plugin lifecycle: load/unload, sandboxing, API surface
    - [TODO] Persist/restore state snapshots
    - [TODO] Unit tests (Jest) for major flows

  ### packages/shared & packages/ui

  - Shared:
    - [TODO] Types for all entities, versioned typings JSON
    - [TODO] Validation schemas (zod) for runtime validation in both client and server

  - UI:
    - [TODO] Accessible components (Button, Modal, PlayerList, Card)
    - [TODO] Storybook stories and visual tests

  ### Prisma & Seeds (prisma)

  - Schema:
    - [TODO] Add missing models: Game, Choice, Answer, Message, Achievement, Plugin, AuditLog
    - [TODO] Migrations for Postgres compatibility (Json fields vs String for SQLite)

  - Seeds:
    - [TODO] Expand cards to 20+ with tags/locales
    - [TODO] Demo users and demo rooms
    - [TODO] Idempotent seeds and a `--reset` flag for dev

  ### Infra / DevOps

  - Docker & Compose:
    - [TODO] Dockerfiles for backend, frontend, worker
    - [TODO] docker-compose.dev.yml with redis, postgres (or sqlite fallback)

  - CI/CD:
    - [TODO] GitHub Actions: install, lint, typecheck, test, build, prisma migrate:deploy/check, seed smoke test
    - [TODO] Auto-release on tags, build artifacts

  - Secrets & config:
    - [TODO] Use GitHub Secrets, .env.example for local dev

  ### Queues & Workers
    - [TODO] BullMQ or similar for background tasks (achievement processing, snapshotting, push notifications)

  ### Monitoring & Observability
    - [TODO] Integrate Sentry for errors
    - [TODO] Prometheus metrics endpoint + Grafana dashboard (optional)

  ### Security
    - [TODO] Ensure CSP, secure cookies, rate-limiting (express-rate-limit)
    - [TODO] Penetration checklist: OWASP top 10 review

  ### Testing
    - Unit tests (Jest) per package
    - Integration tests for backend API (supertest)
    - E2E tests (Playwright) simulating multi-user flows

  ### Documentation & Onboarding
    - [TODO] Contributor guide (CONTRIBUTING.md) with setup steps
    - [TODO] Architecture diagram (README or docs/architecture.md)
    - [TODO] API reference (OpenAPI / Swagger)

  ### Tasks для агентов / автоматизаций
    - [TODO] CI bot that posts PR summary and runs seeds on ephemeral DB
    - [TODO] Auto-update dependencies PRs (dependabot)

  ---

  ## Машинно-читабельный снимок задач (snapshot)

  Ниже JSON-объект с кратким снимком текущих приоритетов (можно использовать для автоматического создания Issues/Board):

  ```json
  {
    "tasks": [
      { "id": "backend.auth.register", "title": "POST /api/auth/register (bcrypt)", "status": "TODO", "owner": "member-2" },
      { "id": "backend.auth.login", "title": "POST /api/auth/login (JWT)", "status": "TODO", "owner": "member-2" },
      { "id": "backend.auth.refresh", "title": "POST /api/auth/refresh", "status": "TODO", "owner": "member-2" },
      { "id": "backend.rooms.list", "title": "GET /api/rooms (paged)", "status": "TODO", "owner": "GredesCerber" },
      { "id": "backend.rooms.create", "title": "POST /api/rooms (create room)", "status": "TODO", "owner": "GredesCerber" },
      { "id": "frontend.lobby", "title": "Frontend: Lobby page + RoomList", "status": "TODO", "owner": "GredesCerber" },
      { "id": "frontend.room", "title": "Frontend: Room page (players + chat)", "status": "TODO", "owner": "GredesCerber" },
      { "id": "gameengine.create", "title": "GameEngine: createGame API", "status": "TODO", "owner": "member-4" },
      { "id": "gameengine.rollback", "title": "GameEngine: rollbackMove", "status": "TODO", "owner": "member-4" },
      { "id": "prisma.expand", "title": "Prisma: Add Game/Choice/Answer/Message/AuditLog", "status": "TODO", "owner": "GredesCerber" }
    ]
  }
  ```

  ---

  Если хотите, могу автоматически:
  - записать этот JSON в `docs/next_steps.snapshot.json`,
  - разбить задачи в `docs/backlog/` по файлам (по разделам),
  - или создать GitHub Issues для top-20 задач (потребуется токен и права на репо).

  Последнее обновление: автоматически обновлённо (GredesCerber) — если нужно вернуть старую версию, скажите.

35. Docker: create Dockerfile for frontend (next build + start) — owner: member-3
36. Docker Compose: create `docker-compose.dev.yml` with backend, frontend, redis, db — owner: member-3
37. Infra: add Prometheus metrics endpoint `/metrics` on backend — owner: member-3
38. Logging: integrate `pino` and structure logs as JSON — owner: member-2
39. Security: add CSP headers middleware and secure cookie flags — owner: member-4
40. Docs: write `docs/api_overview.md` with REST endpoints and Socket events — owner: GitHub Copilot
41. Docs: write `docs/onboarding.md` with quick-start and dev setup — owner: member-4
42. Docs: create `docs/backlog/` and split large items into per-feature MD files — owner: GredesCerber
43. Automation: script to export `docs/next_steps.snapshot.json` to GitHub Issues — owner: GredesCerber
44. Quality: configure `lint-staged` to run prettier only until ESLint config stabilized — owner: member-4
45. Housekeeping: run `git gc` and `git prune` locally and document steps — owner: DevOps
46. Backfill: add CODEOWNERS for `apps/backend` and `apps/frontend` — owner: GredesCerber
47. Release: create `RELEASE.md` with checklist and versioning policy — owner: team
48. Accessibility: run axe-core checks on Storybook components — owner: GredesCerber
49. Performance: measure TTFB / bundle sizes and add budget alerts — owner: DevOps
50. Nice-to-have: add Sentry DSN wiring and environment toggle — owner: member-3

---

Хочешь, я автоматически:
- добавлю все эти пункты в `docs/backlog/` как отдельные файлы (например `docs/backlog/backend_auth.md`),
- или сгенерирую GitHub Issues для top-20 задач (требуется токен).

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



Added the current audit task to next_steps.md. Here's what I spotted:

Blocking Gaps

Board.tsx and the game/rooms pages import ./PlayerToken and ../lib/socket, but neither module exists; Socket.IO flows and even basic board rendering will fail until you add them.
index.ts re-exports Modal, yet the component is missing; EventModal.tsx will throw as soon as it tries to render.
Shared types and persisted data disagree: @fairpath/shared cards expect choices[], while schema.prisma stores cards without any choices and the seed JSON mirrors that—GameEngine.submitAnswer/EventModal will hit empty arrays immediately.
basic-flow.spec.ts assumes the register form navigates to a lobby, but the page only logs to the console; the first Playwright run will fail unless you stub or realign the flow.
Config & Workflow Fixes

Remove the stray package-lock.json and rationalise the triple Husky install scripts; prepare, postinstall, and husky:install all do the same thing while pre-commit is hard-coded to skip lint-staged.
ESLint config only targets Next.js (.eslintrc.cjs); backend linting runs with the wrong ruleset, and lint-staged’s eslint --fix will complain once re-enabled—add a shared config or per-package overrides.
package.json keeps bcryptjs in devDependencies, but auth will need it at runtime; promoting it to dependencies avoids production crashes.
tsconfig.base.json defines @fairpath/ui/* but not the bare @fairpath/ui alias that the frontend imports; TypeScript will fall back to resolving node_modules and fail in editors/build.
next_steps.md contains a full duplicated copy of itself, making automated parsing brittle—cleaning it up will help keep the tracker reliable.
Next steps

Stub the missing frontend modules (lib/socket, PlayerToken, Modal) so pages render, or gate imports until implementations land.
Reconcile the Prisma schema, seed data, and shared runtime types for cards/choices before wiring new gameplay features.
Re-enable the toolchain (Husky + lint-staged + ESLint per package) after fixing the config inconsistencies; run pnpm lint/pnpm test once the gaps above are closed.


запиши все что можно сделать в next steps
+
напиши что надо организовать запуск "из коробки". чтобы после клонирования проекта сразу можно было написать npm install, pnpm run dev:all

осмотри весь next steps сделай его под один стиль



1. Краткое правило игры (резюме, чтоб все понимали)

Ведущий тянет 3 карты из колоды мемов, выбирает самую смешную — кладёт её в центр (победная карта). Остальные 2 — в сброс.

Каждый игрок (кроме ведущего) кладёт одну карточку-фразу из руки лицом вниз перед ведущим.

Когда все сыграли — ведущий перемешивает и по очереди переворачивает, зачитывает вслух.

Ведущий выбирает самую смешную фразу — владелец этой фразы получает карту мем в качестве очка (уходит ему в «победные» карты).

Выигранные фразы отправляются в сброс; игроки докупают карты фраз до 5 в руке.

Ведущий меняется по кругу, начинается новый раунд.

2. Что должно уметь приложение (кратко — MVP для этой механики)

создавать/удалять комнаты (у вас уже есть создание комнаты — использовать).

приглашать авторизованных игроков по ссылке / коду.

запустить партию «Мемы» в комнате (старт игры).

сервер хранит 2 колоды: memes (набор карточек-мемов) и phrases (фразы/ответы).

раздача: у каждого игрока в руке должно быть 5 phrase-карт.

turn manager: определяет ведущего и переключает по кругу.

flow раунда: ведущий тянет 3 meme-карты → выбирает 1 → открыт центральный meme → остальные 2 в сброс.

players submit: остальные игроки отправляют по одной phrase-карте (сервер фиксирует).

reveal & judge: ведущий перемешивает поступившие ответы, переворачивает, читает, выбирает победителя.

награда: победитель получает meme-карту в свой стек очков; сыгранные phrase-карты → discard.

refill: игроки с <5 картами добирают phrase-карты из колоды.

синхронизация: все клиенты видят текущую фазу (LOBBY → DRAWING → SUBMIT → REVEAL → PICK → REFILL → NEXT_TURN).

учет очков/истории: кто какие мемы выиграл; возможность просмотреть сыгранные раунды.

обработка отключений/повторных подключений: восстановление руки и позиции.

админ: загрузка/редактирование мемов и фраз (CRUD) — позже.

3. Фазы разработки (Roadmap / приоритеты)

Sprint 0 — подготовка (1–2 дня)

уточнить существующие таблицы users/rooms, добавить shared types.

создать cards seed (meme + phrase) — минимум 50 phrase, 30 meme.

Sprint 1 — Core realtime MVP (3–7 дней) — High

реализовать game engine для мем-игры (server-side).

socket flow: join/leave, старт игры, turn flow, submit, reveal, pick winner, refill.

frontend: лобби → старт → игра (показывать руки, кнопку бросить/submit, панель ведущего).

Sprint 2 — UX и стабильность (2–4 дня) — High

анимации переворота, таймеры для submit (опционально), обработка reconnect.

сохранение snapshot после каждого раунда.

Sprint 3 — Админ / контент / тесты (3–5 дней) — Medium

CRUD мемов/фраз, seed расширение, unit тесты game-engine, e2e сценарий.

Sprint 4 — Оптимизация, мониторинг (по необходимости) — Low

4. Техническая спецификация — схемы и API
4.1 База: дополнительные таблицы (Prisma / SQL)

(пример полей — можно адаптировать)

model Card {            // общая карточка (meme или phrase)
  id         String   @id @default(uuid())
  type       String   // "MEME" | "PHRASE"
  title      String?  // короткий заголовок (для meme)
  text       String   // содержимое
  author     String?  // опционально
  language   String   @default("ru")
  createdAt  DateTime @default(now())
  isActive   Boolean  @default(true)
}

model Room {
  id         String   @id @default(uuid())
  code       String   @unique
  name       String
  ownerId    String
  status     String   // LOBBY | RUNNING | FINISHED
  settings   Json?
  createdAt  DateTime @default(now())
  players    Player[]
}

model Player {
  id          String @id @default(uuid())
  userId      String
  roomId      String
  hand        Json    // массив id phrase-карт в руке
  wonMemes    Json    // массив id meme-карт (очков)
  isHost      Boolean @default(false)
  position    Int     // очередь / порядковый номер
  joinedAt    DateTime @default(now())
}


Дополнительно: Game, GameSnapshot, Answer, Vote если хотите хранить историю.

4.2 Socket события (Server ⇄ Client)

Используй Socket.IO. Ниже — набор событий и пример payload.

Клиент → Сервер

room:join { roomId }

room:leave { roomId }

game:start { roomId } — только хозяин

game:hostPickMeme { roomId, pickedCardId, discardedCardIds: [] } — host выбирает 1 из 3

game:submitPhrase { roomId, cardId } — игрок играет одну phrase из руки

game:revealOrderRequest { roomId } — (опционально) host просит reveal

game:hostPickWinner { roomId, answerId, winnerPlayerId }

game:requestRefill { roomId } — попросить добрать карты (server обычно делает автоматически)

Сервер → Клиент

room:state { roomState } — актуальное состояние комнаты (players, status)

game:roundStart { roomId, hostId, memeOptions: [cardId,cardId,cardId] }

game:memeSelected { roomId, memeCard }

game:collectPhrases { roomId } — сигнал игрокам играть (фаза SUBMIT)

game:playerSubmitted { roomId, playerId } — уведомление (не раскрываю содержимого)

game:revealAnswers { roomId, answers: [{answerId, text, playerId? (hidden until reveal)}] }

game:pickWinner { roomId, winnerPlayerId, memeCard }

game:handUpdate { playerId, hand } — сервер присылает обновлённую руку игрока

game:refillDone { roomId }

game:error { message }

4.3 API (HTTPS)

POST /api/game/start { roomId } — проверяет права, запускает игру

GET /api/room/:id/state — получить snapshot (для reconnect)

POST /api/cards — add card (admin)

GET /api/cards?type=PHRASE — загрузить phrase deck (for admin or seed)

5. GameEngine: алгоритм раунда (серверная логика)

Старт игры: shuffle phraseDeck, memeDeck; каждому игроку раздать 5 phrase-карт (hand).

Выставить ведущего (host by room.owner или по порядку). Сохранить state в Redis.

В начале раунда: draw 3 meme-карты → отправить клиенту host (game:roundStart).

Host выбирает один meme → сервер фиксирует currentMeme, кладёт 2 в discard. Broadcast game:memeSelected.

Переход в фазу SUBMIT: всем non-host игрокам разрешено отправлять game:submitPhrase. Сервер помечает submitted и удаляет карту из их hand.

Когда все отправили (или таймер истёк) — собираются все submitted answers (сервер хранит список answer objects). Сервер случайно перемешивает порядок (или host может перемешать) и отправляет game:revealAnswers с текстами.

Host вызывает game:hostPickWinner с выбранным answerId. Сервер присваивает currentMeme в winner.wonMemes (append), answer.status=APPROVED, остальные answer → PENDING->discard.

Сервер посылает game:pickWinner с обновлённым счетом.

Refill: для каждого игрока, у кого hand.length < 5, сервер добирает cards из phraseDeck. Обновляет hand и шлёт game:handUpdate.

Change host → next player. Если memeDeck исчерпан — reshuffle discard memes.

Сохранить snapshot в DB (GameSnapshot). Продолжить следующий раунд.

6. UI / компоненты (frontend)

Страницы

/rooms/[id]/lobby — показать участников, кнопка Start (видна хозяину), правила (показать short rules).

/game/[id] — основной экран игры.

Компоненты

MemeCenter — отображает текущую meme (картинка/текст).

HostPanel — если ты host: показывает 3 варианта и кнопки «Выбрать» (только host).

Hand — карточки phrase игрока (drag & drop или click → submit).

PlayedPile — отображение сыгранных ответов (пока скрыты, потом reveal).

ScoreBoard — список игроков и их выигранные memes (количество/preview).

Chat — чат комнаты (опционально).

Timer — опциональный таймер фазы (submit limit).

Notifications — системные уведомления.

7. Edge cases & reconnect

Если ведущий отключился до выбора meme: auto-select random 1 из 3 или передать право следующему.

Если игрок отключился до submit: можно считать пропущенным (не участвует) и докупить при возврате.

При reconnect: клиент запрашивает /api/room/:id/state и получает hand, wonMemes, currentPhase + timeLeft. Сервер синхронизирует.

Защита: игрок может submit только карточку, которая есть в его hand (сервер проверяет).

8. Seed-данные (пример JSON)
// meme card example
{ "id":"m1", "type":"MEME", "title":"Когда код работает", "text":"когда код работает, а никто не понимает почему" }

// phrase card example
{ "id":"p1", "type":"PHRASE", "text":"Это магия, брат" }

9. Хранение state: Redis + snapshots

Хранить активный gameState в Redis: players[], hands, currentMeme, submittedAnswers[], deck pointers, turnIndex, phase.

При важном событии (end of round) — сохранять snapshot в GameSnapshot в БД.

10. Acceptance criteria (что должно работать, чтобы закрыть задачу)

Можно зарегистрироваться и создать комнату (у вас уже есть) → любой другой игрок присоединяется.

Хозяин видит кнопку Start → стартует игру.

Система раздаёт по 5 phrase карт каждому.

Host видит 3 meme → выбирает 1 → broadcast.

Остальные игроки отправляют по 1 phrase; host видит все ответы в перемешанном порядке и выбирает победителя.

Победитель получает meme в свои очки; руки refill до 5; ведущий меняется; следующий раунд.

Все клиенты синхронизированы и при reconnect получают актуальное состояние.

Все игровые события логируются и snapshot сохраняется.

11. Технические задачи (готовые задачи для распределения)

Backend: реализовать RoomManager + GameEngine для MemeGame (task на 1–2 dev-дня).

Backend: сокеты — реализовать перечисленные события и проверку прав (auth).

Frontend: лобби + basic game screen + Hand/HostPanel (1–2 dev-дня).

DB: seed cards.json + миграции (0.5 дня).

QA: unit tests для core flow (Jest) + e2e flow (Playwright) (1–2 дня).

Docs: обновить docs/ai_tasks, contributors.md и добавить правила поведения/restore (0.5 дня).

12. Рекомендации по приоритетам (что делать в первую очередь)

Реализовать GameEngine на сервере (core rules).

Socket events + Redis state (чтобы можно было тестировать с 2 клиентами).

Простая frontend-страница game/[id] с отображением рук и HostPanel.

Seed карточек и простая админ-страница для загрузки карточек (можно позже).

Тесты и snapshot persistence.



1. 🪪 Основные данные профиля

Никнейм (имя, выбранное пользователем)

Настоящее имя (опционально, скрыто от других)

Фото или аватар

Возрастная категория (школьник, студент, взрослый)

Уровень (новичок / справедливый / ответственный / лидер)

Биография или личное кредо — поле для фразы вроде «Всегда поступай по совести»

2. 💎 Ценности и личностные качества (основная фишка)

Очки справедливости, честности и ответственности — копятся по результатам игр.

Прогресс-бар по каждой ценности.

Возможность получить «значки» (баджи) за достижения:

🕊️ «Честный поступок» — выбрал честное решение в 10 ситуациях

⚖️ «Справедливый судья» — помог другим оценить честно

💡 «Ответственный гражданин» — довёл 5 игр до конца без нарушений

Визуальное дерево роста: показывает развитие трёх направлений (честность / справедливость / ответственность).

3. 📊 Статистика игрока

Количество сыгранных раундов

Количество правильных/честных выборов

Средняя оценка других игроков

Лучшие решения (топ-ответы, которые получили одобрение большинства)

Активность за неделю / месяц

4. 🧩 Настройки профиля

Изменение никнейма, аватара и статуса

Настройка публичности профиля (все / друзья / никто)

Настройка уведомлений (приглашения, оценки, достижения)

Настройка темы (светлая / тёмная / нейтральная)

Выбор языка интерфейса (RU / KZ / EN)

5. 🛡️ Безопасность и доступ

Email + пароль

Вход через Google или edu-аккаунт

Подтверждение email

Восстановление пароля

Выход со всех устройств

6. 🫂 Социальные функции

Добавление друзей (или “наставников”)

Просмотр профилей других игроков

Возможность комментировать решения других (в духе “Молодец!”, “Так бы и я поступил”)

Система репутации — можно “одобрить” действия других

7. 🎖️ Мотивация и развитие

Еженедельные квесты: «Соверши 3 ответственных поступка»

Сезонные события (например, Неделя честности)

Система рангов и лидерборд по ценностям (кто самый справедливый, честный и ответственный)

Раздел “Мой путь” — хронология ключевых решений игрока с отражением его личного роста.

8. 🧠 Визуализация и UX-особенности

Красивый профиль в стиле “личного дневника Адал Азамата”

Анимация роста трёх ценностей

Простая цветовая система:

Синий — справедливость

Золотой — ответственность

Зеленый — честность


КАРТОЧКИ 

.

🧩 1. Концепция

Банк карточек — это база данных с различными жизненными ситуациями, которые игроки получают во время хода.
Каждая карточка описывает моральную или социальную дилемму, требующую выбора или ответа.
Например:

💬 Ты увидел, как одноклассник списывает. Учитель не заметил. Твои действия?

Игрок отвечает письменно, а остальные участники оценивают его ответ (одобряют или нет).
Результат влияет на его очки честности, справедливости и ответственности.

🧮 3. Типы карточек
Тип карточки	Содержание	Механика	Пример
💬 Ситуация	Игрок отвечает письменно	Игрок пишет, другие оценивают	«Ты нашёл чужой телефон...»
❓ Выбор	Игрок выбирает из 3 вариантов	Автоматическое начисление очков	«Ты видишь несправедливость. Что делаешь?»
🎯 Испытание	Мини-квест (викторина, действие)	Проверка реакции / знаний	«Выбери справедливое решение в споре»
🎁 Бонус	Игрок получает награду / штраф	Мгновенно	«Твоя честность вдохновила других — +2 честности»
💡 Цитата	Мотивационное высказывание	Только отображается	«Поступай с другими так, как хочешь, чтобы поступали с тобой»

🧰 4. Функциональность «банка карточек»
🔹 Для игроков

Автоматическая выдача карточек во время игры

Случайный выбор по категории / уровню сложности

Лог сохранённых карточек, которые уже выпадали

🔹 Для разработчиков / администраторов

Панель управления карточками (CRUD):

добавление / редактирование / удаление карточек

поиск по категориям, сложности, тегам

Проверка карточек модератором (флаг reviewed = true)

Возможность добавления карточек сообществом (в будущем)

🔹 Для игрового процесса

Каждая карточка хранится в центральной базе и подгружается в комнату при ходе игрока

После выбора карточки система фиксирует:

кто получил карточку

какой ответ дал

как проголосовали другие

какие очки начислены


4. Функциональность «банка карточек»
🔹 Для игроков

Автоматическая выдача карточек во время игры

Случайный выбор по категории / уровню сложности

Лог сохранённых карточек, которые уже выпадали

🔹 Для разработчиков / администраторов

Панель управления карточками (CRUD):

добавление / редактирование / удаление карточек

поиск по категориям, сложности, тегам

Проверка карточек модератором (флаг reviewed = true)

Возможность добавления карточек сообществом (в будущем)

🔹 Для игрового процесса

Каждая карточка хранится в центральной базе и подгружается в комнату при ходе игрока

После выбора карточки система фиксирует:

кто получил карточку

какой ответ дал

как проголосовали другие

какие очки начислены

НАВЕРНОЕ ВАЖНО СОЗДАТЬ АДМИНСКУЮ УЧЕТКУ У КОТОРОЙ БУДЕТ ДОСТУП К РЕДАКТИРОВАНИЮ КАРТОЧЕК И ТАКИМ ОБРАЗОМ СОБРАТЬ КАРТОЧКИ ДЛЯ ИГРЫ. ТАК ЖЕ КАК ВАРИАНТ КАРТОЧКУ МОЖНО РЕДАКТИРОВАТЬ: НАЗВАНИЕ, ТЕКСТ, ТИП (СИТУАЦИЯ, ВЫБОР, ИСПЫТАНИЕ, БОНУС, ЦИТАТА), КАРТИНКА. Система тегов и поиска
— чтобы подбирать карточки под сценарий игры или возрастную группу. Поддержка мультиязычности (RU/KZ/EN)