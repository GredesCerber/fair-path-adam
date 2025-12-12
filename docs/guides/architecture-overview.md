# 🏗️ Architecture Overview

> Обзор архитектуры FairPathAdam: структура monorepo, технологии, паттерны проектирования

## Общая архитектура

```
┌─────────────────────────────────────────────────────────────┐
│                         Frontend                             │
│   Next.js 14 + React 18 + Tailwind CSS + Socket.IO Client  │
│                     (Port: 3200)                             │
└──────────────────────┬──────────────────────────────────────┘
                       │ HTTP REST + Socket.IO
                       ↓
┌─────────────────────────────────────────────────────────────┐
│                         Backend                              │
│      Express + Socket.IO Server + Prisma ORM                │
│                     (Port: 4200)                             │
└──────────────────────┬──────────────────────────────────────┘
                       │ Prisma Client
                       ↓
┌─────────────────────────────────────────────────────────────┐
│                        Database                              │
│              SQLite (dev) / PostgreSQL (prod)                │
└─────────────────────────────────────────────────────────────┘
```

---

## Monorepo структура

FairPathAdam использует **Turborepo** для управления monorepo с **pnpm workspaces**.

```
FairPathAdam/
├── apps/                    # Исполняемые приложения
│   ├── frontend/           # Next.js приложение
│   └── backend/            # Express сервер
│
├── packages/               # Shared libraries
│   ├── shared/            # Общие типы, константы, утилиты
│   ├── game-engine/       # Игровая логика (domain layer)
│   ├── ui/                # React UI компоненты
│   └── plugins/           # Система плагинов
│       ├── index.ts       # Barrel export
│       └── example-plugin/
│
├── prisma/                # Database schema и миграции
│   ├── schema.prisma
│   ├── seed.ts
│   └── data/
│       └── cards/
│
├── docs/                  # Документация
├── tests/e2e/            # Playwright E2E тесты
└── scripts/              # Утилиты и скрипты сборки
```

---

## Технологический стек

### Frontend (`apps/frontend`)

| Технология | Версия | Назначение |
|------------|--------|------------|
| **Next.js** | 14.2 | React framework с SSR/SSG |
| **React** | 18.3 | UI библиотека |
| **TypeScript** | 5.6 | Типизация |
| **Tailwind CSS** | 3.4 | Utility-first CSS |
| **Socket.IO Client** | 4.7 | Real-time коммуникация |
| **next-i18next** | 15.3 | Интернационализация (ru/kz) |
| **@headlessui/react** | 2.2 | Unstyled UI примитивы |

**Структура**:

```
apps/frontend/
├── pages/              # Next.js страницы (routing)
│   ├── index.tsx      # Главная страница
│   ├── rooms/         # Список комнат
│   ├── game/[roomId].tsx  # Игровая комната
│   └── profile.tsx    # Профиль пользователя
│
├── components/        # React компоненты
│   ├── ui/           # Атомарные компоненты (Button, Input, etc.)
│   ├── layout/       # Layout компоненты (Mobile, Desktop)
│   ├── game/         # Игровые компоненты
│   ├── game-flow/    # Стадии игры (Answer, Review, Results, etc.)
│   └── rooms/        # Компоненты для комнат
│
├── lib/              # Утилиты и hooks
│   ├── socket.ts     # Socket.IO клиент
│   ├── useRoomState.ts
│   ├── useGameFlow.ts
│   └── useGameSession.ts
│
├── hooks/            # Переиспользуемые hooks
├── styles/           # Global styles
│   └── globals.css   # Tailwind + CSS variables
│
└── public/           # Static assets
    └── locales/      # i18n переводы
        ├── ru/
        └── kz/
```

### Backend (`apps/backend`)

| Технология | Версия | Назначение |
|------------|--------|------------|
| **Node.js** | 20+ | Runtime |
| **Express** | 4.x | HTTP сервер |
| **Socket.IO** | 4.7 | WebSocket сервер |
| **Prisma** | 5.18 | ORM и миграции |
| **TypeScript** | 5.6 | Типизация |
| **JWT** | 9.x | Аутентификация |

**Структура**:

```
apps/backend/
├── src/
│   ├── index.ts           # Entry point
│   ├── config/            # Конфигурация
│   │   ├── env.ts
│   │   └── roomCleanup.ts
│   │
│   ├── routes/            # HTTP REST endpoints
│   │   ├── auth.ts       # /api/auth
│   │   ├── rooms.ts      # /api/rooms
│   │   ├── cards.ts      # /api/cards
│   │   └── profile.ts    # /api/profile
│   │
│   ├── socket/            # Socket.IO обработчики
│   │   ├── server.ts     # Socket lifecycle
│   │   └── handlers/
│   │       ├── room.ts
│   │       ├── game.ts
│   │       └── chat.ts
│   │
│   ├── services/          # Бизнес-логика
│   │   ├── roomService.ts
│   │   ├── gameFlowService.ts
│   │   ├── roundSessionService.ts
│   │   ├── cardService.ts
│   │   └── roomCleanupService.ts
│   │
│   ├── server/            # Core infrastructure
│   │   ├── roomManager.ts    # In-memory state
│   │   └── GameManager.ts    # Game orchestration
│   │
│   └── lib/               # Utilities
│       ├── prisma.ts
│       └── jwt.ts
│
└── __tests__/            # Integration тесты
```

---

## Shared Packages

### `@fairpath/shared`

Общие типы, DTO, константы для frontend и backend.

```typescript
// Экспортируемые модули:
export * from './types/socket';    // Socket.IO payloads
export * from './types/room';      // Room, Player, RoomConfig
export * from './types/game';      // GameState, RoundState
export * from './types/card';      // Card, CardTranslation
export * from './config/featureFlags';  // ROOM_UI_V2, etc.
```

**Ключевые типы**:

- `RoomState` - снапшот комнаты с игроками и конфигом
- `GameFlowState` - состояние игрового потока
- `RoundState` - состояние раунда (assignments, ratings, scoreboard)
- `SocketEvents` - контракты для всех Socket.IO событий

### `@fairpath/game-engine`

Domain logic игры, не зависит от инфраструктуры.

```typescript
// Основные классы:
RoundEngine    // Управление раундом (answer → review → results)
GameManager    // Оркестратор игры, агрегация состояния
```

**Responsibilities**:

- Валидация игровых действий (ответы, оценки, апелляции)
- Подсчёт очков (честность, справедливость, ответственность)
- Переходы между фазами раунда
- Персонализированные задания (каждому игроку своя карточка)

### `@fairpath/ui`

Переиспользуемые React компоненты (UI Kit).

```typescript
// Компоненты:
<Button />
<Input />
<Modal />
<Avatar />
<Badge />
// и др.
```

### `@fairpath/plugins`

Система расширений для игровой логики.

```typescript
interface GameEnginePlugin {
  name: string;
  version: string;
  init(engine: RoundEngine): void;
  onRoundStart?(round: number): void;
  onAnswerSubmit?(playerId: string, answer: string): void;
  // ...
}
```

---

## Архитектурные паттерны

### 1. Clean Architecture

```
┌─────────────────────────────────────────────┐
│           Presentation Layer                 │
│  (React Components, Pages, Socket Handlers) │
└───────────────────┬─────────────────────────┘
                    │
┌───────────────────▼─────────────────────────┐
│          Application Layer                   │
│   (Services: roomService, gameFlowService)  │
└───────────────────┬─────────────────────────┘
                    │
┌───────────────────▼─────────────────────────┐
│            Domain Layer                      │
│  (game-engine: RoundEngine, GameManager)    │
└───────────────────┬─────────────────────────┘
                    │
┌───────────────────▼─────────────────────────┐
│       Infrastructure Layer                   │
│      (Prisma, Socket.IO, roomManager)       │
└─────────────────────────────────────────────┘
```

### 2. Event-Driven Architecture

**Backend** использует события для real-time обновлений:

```typescript
// Пример потока:
1. Client → socket.emit('game:submitAnswer', payload)
2. Backend → roundSessionService.submitAnswer()
3. GameManager → emit('answer:submitted')
4. gameFlowService → room.to(roomId).emit('round:sync', state)
5. Client → useGameFlow hook обновляет UI
```

### 3. Repository Pattern

Prisma используется как репозиторий:

```typescript
// cardService.ts
export async function getCardsByDifficulty(difficulty: string) {
  return prisma.card.findMany({
    where: { difficulty },
    include: { translations: true },
  });
}
```

### 4. State Management

**Frontend**:

- **Local State**: `useState` для UI компонентов
- **Server State**: Socket.IO + custom hooks (`useRoomState`, `useGameFlow`)
- **No Redux/Zustand**: Простота через real-time синхронизацию

**Backend**:

- **In-Memory**: `roomManager` для active rooms
- **Persistent**: Prisma для User, Room, Choice

---

## Игровой поток (Game Flow)

```
┌────────────┐
│   Lobby    │  Ожидание игроков, настройка комнаты
└──────┬─────┘
       │ host: room:start
┌──────▼──────────────────────────────────────┐
│               Round Loop (1-6)              │
│                                              │
│  ┌──────────┐  ┌──────────┐  ┌───────────┐ │
│  │  Answer  │→ │  Review  │→ │ Results   │ │
│  │  (60s)   │  │  (60s)   │  │           │ │
│  └──────────┘  └──────────┘  └─────┬─────┘ │
│                                     ↓       │
│                              ┌──────────┐   │
│                              │  Appeal? │   │
│                              └──────────┘   │
└──────────────────────────────────────────────┘
       │
┌──────▼─────┐
│   Final    │  Таблица лидеров, титулы
└────────────┘
```

**Фазы раунда**:

1. **ANSWER** - игроки отвечают на свою карточку
2. **REVIEW** - игроки оценивают чужой ответ по добродетелям
3. **RESULTS** - показ очков, возможность апелляции
4. **APPEAL** (опционально) - обсуждение → голосование → решение хоста

---

## Real-time коммуникация

### Socket.IO события

**Room Lifecycle**:

- `room:create` - создание комнаты
- `room:join` - подключение игрока
- `room:leave` - отключение игрока
- `room:state` - синхронизация состояния
- `room:start` - запуск игры

**Game Flow**:

- `game:flowState` - полное состояние игры
- `game:syncFlow` - incremental update
- `round:assignments` - персональные задания
- `round:sync` - состояние раунда

**Actions**:

- `game:submitAnswer` - отправка ответа
- `game:submitRating` - оценка чужого ответа
- `game:appeal:start` - подача апелляции
- `game:appeal:comment` - комментарий в апелляции

---

## База данных

### Prisma Schema

**Основные модели**:

```prisma
model User {
  id            String   @id @default(uuid())
  email         String   @unique
  username      String   @unique
  passwordHash  String
  // Статистика игрока
  honesty       Int      @default(0)
  fairness      Int      @default(0)
  responsibility Int     @default(0)
}

model Room {
  id            String   @id @default(uuid())
  name          String
  hostId        String
  status        RoomStatus
  config        Json     // RoomConfig
  createdAt     DateTime @default(now())
}

model Card {
  id            String   @id @default(uuid())
  key           String   @unique
  category      String
  difficulty    String
  impacts       Json     // { honesty: 3, fairness: 4 }
  translations  CardTranslation[]
}

model CardTranslation {
  id            String   @id @default(uuid())
  cardId        String
  locale        String   // 'ru' | 'kz'
  title         String
  body          String
  card          Card     @relation(fields: [cardId], references: [id])
  @@unique([cardId, locale])
}

model Choice {
  id            String   @id @default(uuid())
  userId        String
  roomId        String
  roundNumber   Int
  cardId        String
  choiceText    String
  submittedAt   DateTime @default(now())
}
```

---

## Deployment Architecture

```
┌────────────────────┐
│   Load Balancer    │
│      (Nginx)       │
└─────────┬──────────┘
          │
    ┌─────┴──────┐
    │            │
┌───▼────┐  ┌───▼────┐
│Frontend│  │Backend │
│Container│  │Container│
│(Next.js)│  │(Node.js)│
└────────┘  └────┬───┘
                 │
           ┌─────▼──────┐
           │ PostgreSQL │
           │  Database  │
           └────────────┘
```

**Production Stack**:

- **PM2** для process management
- **Nginx** для reverse proxy и static assets
- **PostgreSQL** вместо SQLite
- **Redis** (future) для session store и кэширования

---

## Feature Flags

Для постепенного rollout используются feature flags:

```typescript
// packages/shared/src/config/featureFlags.ts
export const ROOM_UI_V2 = true;  // Новый UI комнат
export const APPEALS_ENABLED = true;  // Апелляции
```

---

## Следующие шаги

- **[Frontend Architecture](../technical/frontend-architecture.md)** - Детальный разбор frontend
- **[Backend Architecture](../technical/backend-architecture.md)** - Детальный разбор backend
- **[Game Engine](../technical/game-engine.md)** - Игровая логика
- **[Development Workflow](./development-workflow.md)** - Процесс разработки

---

## Дополнительные ресурсы

- [Turborepo Documentation](https://turbo.build/repo/docs)
- [Next.js Documentation](https://nextjs.org/docs)
- [Socket.IO Documentation](https://socket.io/docs/v4/)
- [Prisma Documentation](https://www.prisma.io/docs)
