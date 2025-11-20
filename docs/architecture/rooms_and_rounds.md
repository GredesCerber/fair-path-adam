# Rooms & Rounds Architecture

This document is the single source of truth for how rooms behave end-to-end: who participates, which states exist, how timers are coordinated, and which data structures must stay in sync across services.

## Roles & Participants

| Role          | Capabilities                                                 | Notes                                                                 |
| ------------- | ------------------------------------------------------------ | --------------------------------------------------------------------- |
| **Host**      | Configure room, start/pause/resume/delete, transfer host     | Always flagged `isHost = true` and counted as ready in the lobby      |
| **Player**    | Toggle ready, submit answers, vote, receive scores           | Max 8 concurrent; min ready threshold defaults to `config.minPlayers` |
| **Spectator** | Read-only access to state, no voting                         | Disabled in MVP until `config.allowSpectators = true` is implemented  |
| **FairBot**   | Auto-fills empty slots, can submit answers/votes on timeouts | Implemented via automation queue in `RoundSessionService`             |

Every participant is tracked through `PlayerState` in `@fairpath/shared`. Keep that type aligned with Prisma models and socket payloads.

## Room Status Lifecycle

```
LOBBY → IN_PROGRESS ↔ PAUSED → FINISHED → ARCHIVED
```

- **LOBBY** – players join, toggle ready, host edits config. Timers are idle.
- **IN_PROGRESS** – round engine active. `RoomStatePayload.phaseVersion` increments per transition.
- **PAUSED** – timers frozen; resume restarts countdowns from remaining milliseconds.
- **FINISHED** – round limit reached or host ends game. Snapshots persisted for viewing.
- **ARCHIVED** – optional; clean-up job marks old rooms for analytics-only access.

`RoomStatus` is stored both in the database and cached snapshot. Socket clients rely on `room:state` to reflect transitions.

## Round Phase Model

```
SETUP → PROMPT → COLLECTING → SHOWCASE → VOTING → SCORING → COMPLETE
```

| Phase          | Purpose                                          | Transition Trigger                          |
| -------------- | ------------------------------------------------ | ------------------------------------------- |
| **SETUP**      | Select active lead, load card, initialise timers | Host `start` or auto-advance                |
| **PROMPT**     | Broadcast scenario to all players                | Immediate → `COLLECTING`                    |
| **COLLECTING** | Gather answers (text + attachments)              | All answers in or `collectTimerSec` expires |
| **SHOWCASE**   | Lead reviews anonymised answers                  | Lead confirmation or timer expiry           |
| **VOTING**     | Everyone (except author) votes                   | All votes in or `voteTimerSec` expires      |
| **SCORING**    | Compute results, virtue deltas, update scores    | Scoring pipeline finishes                   |
| **COMPLETE**   | Buffer before next round; announce next lead     | `advanceRound()` or round limit reached     |

`RoundState.phase` and `phaseVersion` must always move forward. Any manual override increments `phaseVersion` and emits `round:phase-changed`.

## Personalized Round Flow (Planned)

This iteration keeps базовый цикл фаз, но меняет сущность сценария: вместо одного `scenario` на всех игроки получают собственные карточки и обязаны оценивать конкретного соседа.

- **Assignments**. `RoundState.metadata.assignments` хранит словарь `{ [playerId]: { cardId, prompt, targetPlayerId } }`. Значения выдаются в `resolveRoundBlueprint` до старта `RoundEngine` и прокидываются в `RoundBootstrap.metadata`.
- **Ответы**. `submitAnswer` проверяет, что игрок отвечает на собственную карточку. Клиенты показывают только свой текст prompt + guidance из payload карты.
- **Голосование**. Каждому участнику назначается `targetPlayerId` (перестановка без самосовпадений). В `submitVote` проверяем, что голос относится именно к ответу `targetPlayerId`.
- **Сокеты**. Обновляем `round:state` и `round:assignment` (новое событие) так, чтобы фронт знал свою карточку и чей ответ нужно оценить. Другие ответы скрыты до завершения раунда.
- **UI**. `GameView` выводит индивидуальный prompt, а в блоке голосования отображает ровно один ответ. На витрине (`SHOWCASE`) хост видит полную подборку для контроля.
- **Seed & Bot**. `prisma/data/cards/index.ts` хранит набор карточек и должен содержать достаточно вариантов для случайного распределения. FairBot использует тот же assignment, чтобы подбирать цель голоса.

Документ отражает планируемые изменения. После имплементации обновить таблицы фаз/таймеров и описать новые socket payloads в `docs/api/socket.md`.

## Core Flow

1. **Lobby**
   - Host creates room (`POST /api/rooms`) and tweaks `RoomConfig`.
   - Players join via invite code or list (`room:join` or REST).
   - Ready threshold = `config.minPlayers` (host counts as ready). Auto-advance optional via `config.autoAdvance`.
2. **Start**
   - Host triggers `room:start`. Backend locks room (`Redlock`), spins up `RoundSessionService`, seeds timers, emits `room:state` + `round:state`.
3. **Per Round**
   - Timers persist in Redis: `room:{id}:timer:{phase}` with `remainingMs` mirrored to clients.
   - Answers stored in `RoundAnswer` table; votes in `RoundVote`. Server enforces idempotency (latest submission wins).
   - `RoundSessionService` streams events (`round:answer-submitted`, `round:votes-updated`, `round:results`) and appends `RoomTimelineEvent` entries.
4. **Game Finish**
   - After `roundLimit` cycles, engine emits `game:finished`. Scores aggregated (virtue totals + rank) and persisted in `GameResult`.
   - Room transitions to `FINISHED`. Host may restart (future `room:restart`).

## Timers & Automation

| Timer           | Source Config                               | Default | Behaviour                                                           |
| --------------- | ------------------------------------------- | ------- | ------------------------------------------------------------------- |
| Lobby ready     | `readyTimerSec`                             | 60s     | Optional countdown to auto-cancel start                             |
| Collect answers | `collectTimerSec` (fallback `turnTimerSec`) | 120s    | On expiry FairBot may inject answer; non-responsive players flagged |
| Vote            | `voteTimerSec`                              | 60s     | Non-voters default to neutral weight                                |
| Break/complete  | `breakTimerSec`                             | 10–30s  | Short buffer before next round                                      |

Timers are maintained server-side; clients receive `{ startedAt, expiresAt, remainingMs }`. Any override via `round:timer:override` must record a timeline event.

Automation hooks (FairBot) run via `RoundSessionService.queueAutomation` and surface through `SyncBundlePayload.automation` so clients can render bot actions consistently.

## Data & Persistence

- **PostgreSQL (Prisma)**: canonical storage for rooms, players, snapshots, answers, votes, audit logs.
- **Redis**: active room snapshots (`room:{id}:state`), timeline caps (`room:{id}:timeline`), locks (`room:{id}:lock`), timers.
- **Snapshots**: `RoomSnapshot` saved via `POST /rooms/:id/snapshots` for restore/debug flows. Snapshot restore must invalidate Redis cache.
- **Idempotency**: `RoomTimelineEvent.id` and `RoomStatePayload.lastEventId` let clients resume after disconnect by supplying `lastEventId` to `sync:request`.

## Edge Cases & Recovery

- **Disconnects**: mark player `status = DISCONNECTED`, retain slot for `gracePeriodSec`. When reconnecting, `sync:request` hydrates state and timeline delta.
- **Host loss**: automatically transfer to oldest active player; emit `room:config-changed` with new `hostId`.
- **Vote ties**: tie-break policy is either "first submission wins" or manual override; document choice once implemented.
- **Spectators**: return `spectators_not_allowed` until backend exposes toggle.

## Implementation Checklist

- Keep `packages/shared` room/round types as the canonical schema.
- Backend services (`roomService`, `roundSessionService`, `gameSessionService`) must not diverge from this document — update both when behaviour changes.
- Frontend hooks (`useRoomState`, `useRoundState`, `useGameSession`) rely on `SyncBundlePayload`; extend bundle instead of inventing new sockets.
- Update this file and `docs/README.md` whenever lifecycle or timer rules change.
