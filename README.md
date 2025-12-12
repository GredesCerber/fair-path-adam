# FairPathAdam

FairPathAdam — интерактивная обучающая игра, где игроки проходят жизненные ситуации, делая выбор между честностью и выгодой. За справедливые поступки начисляются очки добродетелей: честность, справедливость, ответственность. Игра создана для развития ценностей в духе проекта «Адал азамат».

## 📁 Структура проекта

```
fairpathadam/
├── apps/
│   ├── frontend/     # Next.js 14 + Tailwind + Socket.IO client
│   └── backend/      # Express + Socket.IO + Prisma
├── packages/
│   ├── shared/       # Общие типы, DTO, константы
│   ├── game-engine/  # Игровая логика (RoundEngine, GameManager)
│   ├── plugins/      # Система плагинов
│   └── ui/           # Переиспользуемые React компоненты
├── prisma/           # Схема БД и сиды
├── docs/             # Документация проекта
└── tests/e2e/        # Playwright E2E тесты
```

## 🚀 Быстрый старт

### Требования
- Node.js 20+
- pnpm 10+ (`corepack enable && corepack prepare pnpm@latest --activate`)

### Установка

```bash
# Клонирование
git clone https://github.com/GredesCerber/FairPathAdam.git
cd FairPathAdam

# Установка зависимостей
pnpm install

# Настройка .env
cp .env.example .env

# База данных
pnpm prisma db push
pnpm db:seed
```

### Запуск

```bash
# Все сервисы (рекомендуется)
pnpm dev:all

# Или по отдельности
pnpm dev:frontend   # http://localhost:3200
pnpm dev:backend    # http://localhost:4200
```

## 📋 Команды

| Команда | Описание |
|---------|----------|
| `pnpm dev:all` | Запуск frontend + backend |
| `pnpm dev:frontend` | Только frontend |
| `pnpm dev:backend` | Только backend |
| `pnpm build` | Сборка всех пакетов |
| `pnpm build:packages` | Сборка только packages/* |
| `pnpm lint` | Линтинг всего проекта |
| `pnpm test` | Запуск тестов |
| `pnpm format` | Форматирование кода |
| `pnpm clean` | Очистка кэшей и артефактов |
| `pnpm db:seed` | Заполнение БД тестовыми данными |

## 🔧 Конфигурация

Скопируйте `.env.example` в `.env` и настройте:

```env
# База данных (SQLite для dev)
DATABASE_URL="file:./prisma/dev.db"

# JWT секреты
JWT_SECRET="your-secret-key"
JWT_REFRESH_SECRET="your-refresh-secret"

# Сервера
NEXT_PUBLIC_BACKEND_URL="http://localhost:4200"

# Очистка комнат
ROOM_AUTOCLEAN_INTERVAL_MS=60000
ROOM_AUTOCLEAN_IDLE_MINUTES=5
```

## 📚 Документация

- [Настройка окружения](docs/SETUP.md)
- [Архитектура](docs/architecture/)
- [API (REST)](docs/api/rest.md)
- [API (Socket.IO)](docs/api/socket.md)
- [Игровая механика](docs/gameplay/)

## 🧪 Тестирование

```bash
# Unit тесты
pnpm test

# E2E тесты (Playwright)
pnpm --filter frontend test:e2e

# Lint
pnpm lint
```

## 📝 Лицензия

MIT
