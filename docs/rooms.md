# Архитектура и интерфейсы комнат

Документ фиксирует общую архитектуру комнат, параметры конфигурации, контракты REST/Socket и требования к состоянию. Используется для синхронизации backend, frontend, game-engine и QA команд.

## Жизненный цикл комнаты

| Фаза            | Описание | Завершение |
|-----------------|----------|------------|
| `LOBBY`         | Хост создаёт комнату, приглашает игроков, настраивает параметры. | `start` от хоста при мин. составе или истечение тайм-аута ожидания (авто-отмена).
| `MATCHMAKING`   | (опционально) автоподбор игроков, подтверждение готовности. | Все обязательные игроки нажали `ready` или истёк таймер -> откат в `LOBBY`.
| `PROMPT`        | Выбирается карточка, активному игроку показывается ситуация. | Игрок отправил ответ или истёк таймер -> переход в `RESPONSE_REVIEW`.
| `RESPONSE_REVIEW` | Остальные участники голосуют, оставляют комментарии. | Все проголосовали или истёк таймер -> подсчёт голосов.
| `SCORING`       | Подсчёт очков по шкалам, запись в историю. | Завершение начисления -> `ADVANCE`.
| `ADVANCE`       | Переключение на следующего игрока / раунд. | Достигнут лимит раундов -> `FINISHED`, иначе `PROMPT`.
| `FINISHED`      | Игра завершена, состояние архивируется, доступно для просмотра. | Хост создаёт новую игру или закрывает комнату.

*Примечание: фазы `MATCHMAKING` и `SCORING` логические, могут совмещаться с UI-экранами. GameEngine взаимодействует через события `room:phase-changed`.*

## Роли и допущения

- **Размер комнаты**: 3–8 активных игроков (минимум 3 для голосования, максимум 8 для удержания темпа). Дополнительно допускается до 10 наблюдателей, не влияющих на голосование.
- **Роли**: `host`, `player`, `spectator`. Хост может менять настройки, запускать игру, исключать игроков, назначать нового хоста.
- **Роли игроков**: `host` всегда считается готовым; `player` отмечает готовность вручную; `spectator` подключается в read-only режиме.
- **Уровни доступа**: все участники авторизуются через JWT; гостевой доступ не поддерживается в MVP.
- **Синхронизация**: основная коммуникация через Socket.IO; при реконнекте клиент запрашивает `GET /api/rooms/:id/state`. Все события снабжаются `eventId` и таймштампом.
- **Стратегия масштабирования**: один процесс обслуживает ≤1k комнат, таймеры и блокировки переносятся в Redis.
- **Таймеры**: настроечные (лобби, ответ, голосование), работают на сервере с синхронизацией TTL в Redis; клиенты получают `expiresAt` и строят обратный отсчёт.
- **Перезапуски**: после завершения комнаты возможен `POST /api/rooms/:id/restart` с сохранением конфигурации и предыдущих игроков.
- **Синхронизация статусов**: при входе новый игрок получает текущую фазу, очередь ходов, готовность участников и дедлайны таймеров.

## Конфигурация комнаты

| Поле | Тип | Диапазон/значения | Назначение |
|------|-----|-------------------|------------|
| `name` | string (1–48) | UTF-8, без эмодзи в MVP | Отображаемое имя комнаты.
| `maxPlayers` | number | 3–8 | Верхний лимит активных игроков.
| `minPlayers` | number | 3–6 | Минимум для старта (`ready` всех обязательных).
| `roundLimit` | number | 3–10 | Количество раундов (циклов активного игрока).
| `turnTimerSec` | number | 60–300 | Время на ответ активного игрока.
| `voteTimerSec` | number | 30–180 | Время на голосование остальных.
| `readyTimerSec` | number | 30–120 | Таймер ожидания готовности перед стартом.
| `privacy` | enum | `PUBLIC` \| `PRIVATE` | Тип комнаты; для `PRIVATE` требуется пароль.
| `password` | string? | 6–32 | Хэшируется, используется только при `privacy = PRIVATE`.
| `allowSpectators` | boolean | | Разрешить подключения в режиме наблюдателя.
| `cardPackIds` | string[] | | Фильтрация колоды (по категориям/уровням).
| `virtueWeights` | { honesty, fairness, responsibility } | 0.5–2.0 | Множители очков по шкалам (для бонусных правил).
| `modifiers` | string[] | | Список включённых бонусных правил (`no_self_vote`, `double_vote_host`, ...).
| `autoAdvance` | boolean | | Если `true`, переход между фазами по таймерам; иначе требуется действие хоста.

### Схема запроса для обновления конфигурации

```ts
interface RoomConfigPayload {
  name?: string;
  maxPlayers?: number;
  minPlayers?: number;
  roundLimit?: number;
  turnTimerSec?: number;
  voteTimerSec?: number;
  readyTimerSec?: number;
  privacy?: 'PUBLIC' | 'PRIVATE';
  password?: string | null;
  allowSpectators?: boolean;
  cardPackIds?: string[];
  virtueWeights?: {
    honesty: number;
    fairness: number;
    responsibility: number;
  };
  modifiers?: string[];
  autoAdvance?: boolean;
}
```

## REST API (черновик)

| Метод | Путь | Описание | Авторизация |
|-------|------|----------|-------------|
| `POST` | `/api/rooms` | Создать комнату с конфигурацией. | Требует JWT |
| `GET` | `/api/rooms` | Список публичных комнат + тех, где пользователь уже есть. | Опционально |
| `GET` | `/api/rooms/:id` | Детали комнаты + текущая фаза. | Участник/наблюдатель |
| `GET` | `/api/rooms/:id/state` | Полный snapshot для реконнекта. | Участник/наблюдатель |
| `POST` | `/api/rooms/:id/join` | Присоединиться к комнате (player или spectator). | Требует JWT |
| `POST` | `/api/rooms/:id/leave` | Покинуть комнату. | Требует JWT |
| `POST` | `/api/rooms/:id/ready` | Подтвердить готовность (phase `LOBBY`). | Player |
| `POST` | `/api/rooms/:id/start` | Запуск игры (только хост). | Host |
| `POST` | `/api/rooms/:id/config` | Обновить конфигурацию комнаты. | Host |
| `POST` | `/api/rooms/:id/kick` | Исключить игрока. | Host |
| `POST` | `/api/rooms/:id/restart` | Перезапустить игру с теми же параметрами. | Host |

### Форматы ответов (типизировано)

```ts
interface RoomSummary {
  id: string;
  code: string;
  name: string;
  status: 'LOBBY' | 'IN_GAME' | 'FINISHED';
  phase: 'LOBBY' | 'PROMPT' | 'RESPONSE_REVIEW' | 'SCORING' | 'ADVANCE' | 'FINISHED';
  host: { id: string; displayName: string } | null;
  players: Array<{
    id: string;
    userId: string;
    displayName: string;
    status: 'ACTIVE' | 'DISCONNECTED' | 'LEFT';
    isHost: boolean;
  }>;
  config: RoomConfigPayload & {
    privacy: 'PUBLIC' | 'PRIVATE';
    password?: undefined;
  };
  currentRound: number;
  createdAt: string;
  updatedAt: string;
}
```

## Socket.IO события

### Client → Server

- `room:create` — { config: RoomConfigPayload }
- `room:join` — { roomId | code, role: 'PLAYER' | 'SPECTATOR', password? }
- `room:leave` — { roomId }
- `room:ready` — { roomId, ready: boolean }
- `room:start` — { roomId }
- `room:config:update` — { roomId, patch: RoomConfigPayload }
- `turn:submit-response` — { roomId, responseText }
- `vote:submit` — { roomId, answerId, value: 'APPROVE' | 'REJECT', comment? }
- `sync:request` — { roomId, lastEventId? }

### Server → Client

- `room:state` — RoomSummary + snapshot с историями и таймерами.
- `room:phase-changed` — { roomId, phase, expiresAt? }
- `room:player-joined` / `room:player-left` — { roomId, player }
- `room:config-changed` — { roomId, config }
- `turn:assigned` — { roomId, activePlayerId, round, deadline }
- `turn:response-received` — { roomId, answerId, playerId }
- `vote:updated` — { roomId, tallies, remaining }
- `game:score-applied` — { roomId, roundResult }
- `game:finished` — { roomId, finalScores }
- `error` — { code, message }

*Все события должны содержать `eventId` для идемпотентности и клиента (используется в `sync:request`).*

### Терминология

| Термин | Значение | Связанные события |
|--------|----------|-------------------|
| `phase` | Текущее состояние игрового процесса (`LOBBY`, `PROMPT`, `RESPONSE_REVIEW`, `SCORING`, `ADVANCE`, `FINISHED`). | `room:phase-changed`, `room:state` |
| `status` | Общий статус комнаты (`LOBBY`, `IN_GAME`, `PAUSED`, `FINISHED`, `ARCHIVED`). | `room:state` |
| `ready` | Булево состояние игрока в лобби, влияет на запуск. | `room:player-joined`, `room:state`, `room:config-changed` |
| `timeline` | История событий комнаты для восстановления и аудита. | `room:state`, `sync:request` |
| `tally` | Текущие результаты голосования, разбивка по игрокам. | `vote:updated`, `game:score-applied` |

## Слой состояния и Redis

- **Ключи**: `room:{roomId}:state`, `room:{roomId}:timeline`, `room:{roomId}:locks`, `room:{roomId}:timers`.
- **Структура snapshot** (`room:{id}:state`): JSON с текущей фазой, конфигурацией, порядком ходов, активной карточкой, таймерами, последними событиями.
- **TTL**: 30 минут после `FINISHED` + бэкграунд очистка.
- **Locking**: использовать Redlock (мю́текс на `room:{id}:lock`) для операций `start`, `advance`, `score`.
- **Таймеры**: хранить дедлайны и джобы (BullMQ/bee) с ключом `room:{id}:timer:{phase}`.
- **Восстановление**: при рестарте backend считывает snapshot, валидирует с БД, запускает таймеры заново.

## Клиентский поток

1. Клиент подключается, выполняет `sync:request`.
2. Zustand/Redux хранилище: `room`, `players`, `phase`, `timers`, `answerDraft`, `voteState`, `history`.
3. Обновления фаз → локальные guards (показывать модалки, блокировать ввод).
4. При потере соединения — автоматический `sync:request` после reconnect.
5. Локальные optimistic обновления допускаются только для кнопок `ready` и изменения конфигурации (подтверждаются событием `room:config-changed`).

## QA и негативные сценарии

- AFK: истечение `turnTimerSec` создаёт системный ответ, начисляет минимальные очки, помечает игрока `DISCONNECTED`.
- Повторное голосование: сервер отклоняет второй `vote:submit` от того же игрока с кодом `vote_already_cast`.
- Таймауты: событие `room:phase-changed` содержит `expiresAt`; фронтенд отображает обратный отсчёт.
- Реконнект: тестировать `sync:request` после перезагрузки вкладки.
- Переключение хоста: `room:host-transferred` (следует добавить при реализации).
- Безопасность: пароль комнаты не возвращается на клиент, только флаг `privacy`.
- Наблюдатели: запрос `room:join` с ролью `SPECTATOR` отклоняется кодом `spectators_not_allowed`, если флаг `allowSpectators` выключен.

## Открытые вопросы

- Поддержим ли мы наблюдателей в MVP или перенесём на след. итерацию?
- Требуются ли разные `cardPackIds` для школьных/взрослых групп?
- Нужна ли пагинация/фильтрация списка комнат на бекенде?
- Определить формат `roundResult` (добавить в `packages/shared`).
