# 🔧 Backend Architecture

> Детальный обзор архитектуры backend приложения FairPathAdam

## Технологический стек

| Технология | Версия | Описание |
|------------|--------|----------|
| **Node.js** | 20+ | JavaScript runtime |
| **Express** | 4.x | HTTP server framework |
| **Socket.IO** | 4.7.5 | WebSocket server для real-time |
| **Prisma** | 5.18.0 | ORM и database migrations |
| **TypeScript** | 5.6.2 | Строгая типизация |
| **JWT** | 9.x | Аутентификация и авторизация |
| **bcrypt** | 5.x | Хеширование паролей |

---

## Структура проекта

```
apps/backend/
├── src/
│   ├── index.ts                    # Entry point, Express app setup
│   │
│   ├── config/                     # Конфигурация
│   │   ├── env.ts                 # Environment variables
│   │   └── roomCleanup.ts         # Room cleanup settings
│   │
│   ├── routes/                     # REST API endpoints
│   │   ├── auth.ts                # POST /api/auth/register, /login
│   │   ├── rooms.ts               # GET/POST /api/rooms
│   │   ├── cards.ts               # CRUD /api/cards (admin only)
│   │   ├── profile.ts             # GET/PATCH /api/profile
│   │   └── feedback.ts            # GET/POST /api/feedback
│   │
│   ├── socket/                     # Socket.IO logic
│   │   ├── server.ts              # Socket lifecycle, connection handling
│   │   └── handlers/
│   │       ├── room.ts            # room:join, room:leave, room:start
│   │       ├── game.ts            # game:submitAnswer, game:submitRating
│   │       ├── appeal.ts          # game:appeal:start, game:appeal:comment
│   │       └── chat.ts            # chat:message
│   │
│   ├── services/                   # Business logic layer
│   │   ├── authService.ts         # User registration, login, JWT
│   │   ├── roomService.ts         # Room CRUD, state management
│   │   ├── gameFlowService.ts     # Game orchestration
│   │   ├── roundSessionService.ts # Round lifecycle, assignments
│   │   ├── cardService.ts         # Card CRUD, translations
│   │   ├── roomCleanupService.ts  # Auto-cleanup stale rooms
│   │   └── profileService.ts      # User profile, stats
│   │
│   ├── server/                     # Core infrastructure
│   │   ├── roomManager.ts         # In-memory room state cache
│   │   └── GameManager.ts         # Game state orchestration
│   │
│   ├── middleware/                 # Express middleware
│   │   ├── auth.ts                # JWT verification
│   │   ├── requireAdmin.ts        # Admin-only routes
│   │   └── errorHandler.ts        # Global error handling
│   │
│   ├── lib/                        # Utilities
│   │   ├── prisma.ts              # Prisma client singleton
│   │   └── jwt.ts                 # JWT helpers
│   │
│   └── __tests__/                  # Integration tests
│       ├── gameManager.test.ts
│       └── roundSessionService.test.ts
│
├── prisma/                         # Database
│   ├── schema.prisma              # Database schema
│   ├── seed.ts                    # Seed data script
│   └── data/
│       └── cards/                 # Card content
│           └── index.ts
│
├── tsconfig.json
└── package.json
```

---

## Архитектурные слои

### Layer 1: HTTP Routes (Express)

REST API для не-realtime операций:

```typescript
// routes/rooms.ts
import { Router } from 'express';
import { roomService } from '../services/roomService';
import { authenticate } from '../middleware/auth';

const router = Router();

// Список комнат (публичный)
router.get('/api/rooms', async (req, res) => {
  const { locale, status } = req.query;
  const rooms = await roomService.listRooms({ locale, status });
  res.json({ rooms });
});

// Создание комнаты (требует авторизации)
router.post('/api/rooms', authenticate, async (req, res) => {
  const { name, config } = req.body;
  const userId = req.user!.id;
  
  const room = await roomService.createRoom(name, userId, config);
  res.status(201).json({ room });
});

export default router;
```

### Layer 2: Socket.IO Handlers

Real-time коммуникация для игры:

```typescript
// socket/handlers/room.ts
import { Socket, Server } from 'socket.io';
import { roomManager } from '../../server/roomManager';
import { roomService } from '../../services/roomService';

export function registerRoomHandlers(io: Server, socket: Socket) {
  // Присоединение к комнате
  socket.on('room:join', async ({ roomId, password }, ack) => {
    try {
      const userId = socket.data.userId;
      
      // Валидация пароля для приватных комнат
      const room = await roomService.getRoomById(roomId);
      if (room.config.private && room.config.password !== password) {
        return ack({ error: 'invalid_password' });
      }
      
      // Добавить игрока
      await roomService.addPlayer(roomId, userId);
      
      // Присоединить socket к room
      socket.join(roomId);
      
      // Получить обновлённое состояние
      const roomState = roomManager.getSnapshot(roomId);
      
      // Отправить состояние всем в комнате
      io.to(roomId).emit('room:state', roomState);
      
      ack({ success: true });
    } catch (error) {
      ack({ error: error.message });
    }
  });
  
  // Отключение от комнаты
  socket.on('room:leave', async ({ roomId }) => {
    const userId = socket.data.userId;
    await roomService.removePlayer(roomId, userId);
    socket.leave(roomId);
    
    const roomState = roomManager.getSnapshot(roomId);
    io.to(roomId).emit('room:state', roomState);
  });
}
```

### Layer 3: Services (Business Logic)

```typescript
// services/roomService.ts
import { prisma } from '../lib/prisma';
import { roomManager } from '../server/roomManager';

export class RoomService {
  async createRoom(name: string, hostId: string, config: RoomConfig) {
    // 1. Создать в БД
    const room = await prisma.room.create({
      data: {
        name,
        hostId,
        status: 'LOBBY',
        config: JSON.stringify(config),
      },
    });
    
    // 2. Инициализировать в памяти
    roomManager.initRoom(room.id, {
      ...room,
      players: [],
      config: config,
    });
    
    return room;
  }
  
  async addPlayer(roomId: string, userId: string) {
    // 1. Получить состояние
    const snapshot = roomManager.getSnapshot(roomId);
    
    // 2. Добавить игрока
    const player = {
      id: generateId('player'),
      userId,
      username: await this.getUsername(userId),
      role: 'PLAYER',
      status: 'ACTIVE',
      joinedAt: new Date(),
    };
    
    snapshot.players.push(player);
    
    // 3. Обновить кэш
    roomManager.updateSnapshot(roomId, snapshot);
    
    return player;
  }
  
  async startGame(roomId: string, hostId: string) {
    const snapshot = roomManager.getSnapshot(roomId);
    
    // Валидация: только хост может начать
    if (snapshot.hostId !== hostId) {
      throw new Error('only_host_can_start');
    }
    
    // Валидация: минимум игроков
    const activePlayers = snapshot.players.filter(p => p.status === 'ACTIVE');
    if (activePlayers.length < snapshot.config.minPlayers) {
      throw new Error('not_enough_players');
    }
    
    // Обновить статус
    await prisma.room.update({
      where: { id: roomId },
      data: { status: 'IN_PROGRESS' },
    });
    
    snapshot.status = 'IN_PROGRESS';
    roomManager.updateSnapshot(roomId, snapshot);
    
    return snapshot;
  }
}

export const roomService = new RoomService();
```

### Layer 4: Core Infrastructure

#### RoomManager (In-Memory State)

```typescript
// server/roomManager.ts
import type { RoomState } from '@fairpath/shared';

class RoomManager {
  private rooms = new Map<string, RoomState>();
  
  initRoom(roomId: string, initialState: RoomState) {
    this.rooms.set(roomId, initialState);
  }
  
  getSnapshot(roomId: string): RoomState {
    const room = this.rooms.get(roomId);
    if (!room) throw new Error('room_not_found');
    return { ...room };  // Clone to prevent mutations
  }
  
  updateSnapshot(roomId: string, snapshot: RoomState) {
    this.rooms.set(roomId, snapshot);
  }
  
  deleteRoom(roomId: string) {
    this.rooms.delete(roomId);
  }
  
  getAllRooms(): RoomState[] {
    return Array.from(this.rooms.values());
  }
}

export const roomManager = new RoomManager();
```

#### GameManager (Game Orchestration)

```typescript
// server/GameManager.ts
import { RoundEngine } from '@fairpath/game-engine';
import type { GameFlowState, RoundState } from '@fairpath/shared';

export class GameManager {
  private gameStates = new Map<string, GameFlowState>();
  private roundEngines = new Map<string, RoundEngine>();
  
  async initGame(roomId: string, config: RoomConfig) {
    const gameState: GameFlowState = {
      roomId,
      roundsCompleted: 0,
      roundsTotal: config.roundLimit,
      currentRound: null,
      scoreboard: [],
      status: 'IDLE',
    };
    
    this.gameStates.set(roomId, gameState);
    return gameState;
  }
  
  async startRound(roomId: string, roundNumber: number) {
    const gameState = this.gameStates.get(roomId)!;
    const roundEngine = new RoundEngine(/* config */);
    
    // Инициализировать раунд
    const roundState = await roundEngine.initialize(roomId, roundNumber);
    
    this.roundEngines.set(roomId, roundEngine);
    gameState.currentRound = roundState;
    gameState.status = 'PLAYING';
    
    return roundState;
  }
  
  async submitAnswer(roomId: string, playerId: string, answer: string) {
    const engine = this.roundEngines.get(roomId)!;
    await engine.submitAnswer(playerId, answer);
    
    const roundState = engine.getState();
    this.updateCurrentRound(roomId, roundState);
    
    return roundState;
  }
  
  getGameState(roomId: string): GameFlowState {
    return this.gameStates.get(roomId)!;
  }
}

export const gameManager = new GameManager();
```

---

## Database Layer (Prisma)

### Schema

```prisma
// prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"  // или "postgresql" для production
  url      = env("DATABASE_URL")
}

model User {
  id            String   @id @default(uuid())
  email         String   @unique
  username      String   @unique
  passwordHash  String
  isAdmin       Boolean  @default(false)
  
  // Статистика
  honesty       Int      @default(0)
  fairness      Int      @default(0)
  responsibility Int     @default(0)
  
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  
  rooms         Room[]   @relation("HostedRooms")
  choices       Choice[]
  feedback      Feedback[]
}

model Room {
  id            String   @id @default(uuid())
  name          String
  hostId        String
  host          User     @relation("HostedRooms", fields: [hostId], references: [id])
  
  status        RoomStatus @default(LOBBY)
  config        String   // JSON: RoomConfig
  
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  lastActiveAt  DateTime @default(now())
  
  choices       Choice[]
}

enum RoomStatus {
  LOBBY
  IN_PROGRESS
  FINISHED
}

model Card {
  id            String   @id @default(uuid())
  key           String   @unique
  category      String
  difficulty    String
  impacts       String   // JSON: { honesty: 3, fairness: 4 }
  tags          String   // JSON: string[]
  payload       String   // JSON: { guidance, followUp }
  imageUrl      String?
  
  translations  CardTranslation[]
  choices       Choice[]
}

model CardTranslation {
  id            String   @id @default(uuid())
  cardId        String
  card          Card     @relation(fields: [cardId], references: [id], onDelete: Cascade)
  locale        String   // 'ru' | 'kz'
  title         String
  body          String
  
  @@unique([cardId, locale])
}

model Choice {
  id            String   @id @default(uuid())
  userId        String
  user          User     @relation(fields: [userId], references: [id])
  roomId        String
  room          Room     @relation(fields: [roomId], references: [id])
  cardId        String
  card          Card     @relation(fields: [cardId], references: [id])
  
  roundNumber   Int
  choiceText    String
  honesty       Int      @default(0)
  fairness      Int      @default(0)
  responsibility Int     @default(0)
  
  submittedAt   DateTime @default(now())
}

model Feedback {
  id            String   @id @default(uuid())
  userId        String?
  user          User?    @relation(fields: [userId], references: [id])
  
  type          String   // 'bug' | 'feature' | 'improvement'
  rating        Int      // 1-5
  message       String
  
  createdAt     DateTime @default(now())
}
```

---

## Authentication & Authorization

### JWT Strategy

```typescript
// lib/jwt.ts
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET!;
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET!;

export function generateAccessToken(userId: string) {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '1h' });
}

export function generateRefreshToken(userId: string) {
  return jwt.sign({ userId }, JWT_REFRESH_SECRET, { expiresIn: '7d' });
}

export function verifyAccessToken(token: string) {
  return jwt.verify(token, JWT_SECRET) as { userId: string };
}

// middleware/auth.ts
export function authenticate(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ error: 'unauthorized' });
  }
  
  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.userId };
    next();
  } catch (error) {
    res.status(401).json({ error: 'invalid_token' });
  }
}
```

---

## Room Cleanup Service

Автоматическая очистка неактивных комнат:

```typescript
// services/roomCleanupService.ts
import { roomManager } from '../server/roomManager';
import { prisma } from '../lib/prisma';

const IDLE_TIMEOUT_MS = 5 * 60 * 1000;  // 5 minutes
const CHECK_INTERVAL_MS = 60 * 1000;    // 1 minute

export function startRoomCleanup() {
  setInterval(async () => {
    const rooms = roomManager.getAllRooms();
    const now = Date.now();
    
    for (const room of rooms) {
      const idleTime = now - room.lastActiveAt.getTime();
      
      // Только бот-игроки или все неактивны
      const hasHumans = room.players.some(p => !p.isBot);
      const allInactive = room.players.every(p => p.status === 'DISCONNECTED');
      
      if ((!hasHumans || allInactive) && idleTime > IDLE_TIMEOUT_MS) {
        console.log(`[Cleanup] Deleting stale room: ${room.id}`);
        
        // Удалить из БД
        await prisma.room.delete({ where: { id: room.id } });
        
        // Удалить из памяти
        roomManager.deleteRoom(room.id);
      }
    }
  }, CHECK_INTERVAL_MS);
}
```

---

## Error Handling

### Global Error Handler

```typescript
// middleware/errorHandler.ts
export function errorHandler(err, req, res, next) {
  console.error('[Error]', err);
  
  // Prisma errors
  if (err.code === 'P2002') {
    return res.status(409).json({ error: 'duplicate_entry' });
  }
  
  if (err.code === 'P2025') {
    return res.status(404).json({ error: 'not_found' });
  }
  
  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ error: 'invalid_token' });
  }
  
  // Validation errors
  if (err.name === 'ValidationError') {
    return res.status(400).json({ error: 'validation_failed', details: err.details });
  }
  
  // Generic 500
  res.status(500).json({ error: 'internal_server_error' });
}
```

---

## Performance Considerations

### Caching Strategy

- **In-Memory**: Room state, game state (RoomManager, GameManager)
- **Database**: User profiles, cards, historical data
- **Redis** (future): Session store, leaderboards

### Database Optimization

```typescript
// Индексы для частых запросов
@@index([status, createdAt])  // Room listing
@@index([userId, submittedAt]) // User history
```

---

## Monitoring & Logging

```typescript
// Basic logging
console.log('[RoomService] Room created:', roomId);
console.error('[GameManager] Error:', error);

// Future: Structured logging
logger.info('Room created', { roomId, hostId });
logger.error('Game error', { error, context });
```

---

## Environment Variables

```bash
# .env
DATABASE_URL="file:./prisma/dev.db"
JWT_SECRET="your-secret-key"
JWT_REFRESH_SECRET="your-refresh-secret"
ADMIN_EMAILS="admin@example.com"
ROOM_AUTOCLEAN_ENABLED=true
ROOM_AUTOCLEAN_INTERVAL_MS=60000
ROOM_IDLE_TIMEOUT_MS=300000
```

---

## Testing

```typescript
// __tests__/roomService.test.ts
describe('RoomService', () => {
  beforeEach(async () => {
    await prisma.$executeRaw`DELETE FROM "Room"`;
  });
  
  it('creates room successfully', async () => {
    const room = await roomService.createRoom('Test', 'user-1', {});
    expect(room.name).toBe('Test');
    expect(room.hostId).toBe('user-1');
  });
});
```

---

## Deployment

```bash
# Build
pnpm --filter backend build

# Start
NODE_ENV=production node apps/backend/dist/index.js

# PM2
pm2 start ecosystem.config.cjs --only backend
```

---

## API Documentation

See [REST API](./rest-api.md) and [Socket Events](./socket-events.md) for detailed API reference.
