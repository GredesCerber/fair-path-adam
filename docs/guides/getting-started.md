# 🚀 Getting Started

> Полное руководство по установке и настройке FairPathAdam для локальной разработки

## Предварительные требования

### Обязательно

- **Node.js** ≥ 20.x ([Скачать](https://nodejs.org/))
- **pnpm** ≥ 10.x (устанавливается через Corepack)
- **Git** ([Скачать](https://git-scm.com/))

### Рекомендуется

- **VS Code** с расширениями:
  - ESLint
  - Prettier
  - Prisma
  - Tailwind CSS IntelliSense
- **PostgreSQL** (опционально, для production-like окружения)

---

## Шаг 1: Клонирование репозитория

```bash
git clone https://github.com/GredesCerber/FairPathAdam.git
cd FairPathAdam
```

---

## Шаг 2: Установка pnpm

Используйте встроенный Corepack для активации pnpm:

```bash
corepack enable
corepack prepare pnpm@10.23.0 --activate
```

Проверка установки:

```bash
pnpm --version
# Должно вывести: 10.23.0
```

---

## Шаг 3: Установка зависимостей

```bash
pnpm install
```

Эта команда:
- Установит все зависимости для всех workspace пакетов
- Создаст символические ссылки между локальными пакетами
- Настроит Git hooks (husky) для pre-commit проверок

**Ожидаемое время**: ~30-60 секунд

---

## Шаг 4: Настройка окружения

Скопируйте файл примера окружения:

```bash
cp .env.example .env
```

Откройте `.env` и настройте при необходимости:

```env
# База данных (SQLite для разработки)
DATABASE_URL="file:./prisma/dev.db"

# JWT секреты (сгенерируйте для production!)
JWT_SECRET="your-development-secret-key"
JWT_REFRESH_SECRET="your-development-refresh-key"

# URL backend сервера
NEXT_PUBLIC_BACKEND_URL="http://localhost:4200"

# Админские email (для доступа к /admin/cards)
ADMIN_EMAILS="admin@example.com"

# Очистка неактивных комнат
ROOM_AUTOCLEAN_ENABLED=true
ROOM_AUTOCLEAN_INTERVAL_MS=60000
ROOM_AUTOCLEAN_IDLE_MINUTES=5
ROOM_IDLE_TIMEOUT_MS=300000
```

---

## Шаг 5: Настройка базы данных

### Сгенерировать Prisma Client

```bash
pnpm prisma generate
```

### Применить схему к БД

```bash
pnpm prisma db push
```

### Заполнить тестовыми данными

```bash
pnpm db:seed
```

Это создаст:
- **23 игровые карточки** с переводами ru/kz
- **Тестовых пользователей** (если настроены в seed.ts)

---

## Шаг 6: Сборка shared packages

Перед первым запуском необходимо собрать общие пакеты:

```bash
pnpm run build:packages
```

Это скомпилирует:
- `@fairpath/shared` - общие типы и константы
- `@fairpath/game-engine` - игровая логика
- `@fairpath/ui` - переиспользуемые React компоненты
- `@fairpath/plugins` - система плагинов

**Ожидаемое время**: ~15-20 секунд

---

## Шаг 7: Запуск dev серверов

### Вариант А: Запустить всё сразу (рекомендуется)

```bash
pnpm dev:all
```

Это запустит:
- **Frontend**: http://localhost:3200
- **Backend**: http://localhost:4200

### Вариант Б: Запустить раздельно

В отдельных терминалах:

```bash
# Терминал 1: Backend
pnpm dev:backend

# Терминал 2: Frontend
pnpm dev:frontend
```

---

## Шаг 8: Проверка установки

### Frontend

Откройте браузер: http://localhost:3200

Вы должны увидеть:
- ✅ Главную страницу с описанием игры
- ✅ Навигацию: Комнаты, Профиль, Правила
- ✅ Кнопку "Создать комнату"

### Backend

Проверьте API: http://localhost:4200/api/health

Должен вернуть:

```json
{
  "status": "ok",
  "timestamp": "2025-12-13T10:00:00.000Z"
}
```

### Socket.IO

Откройте DevTools → Network → WS и убедитесь, что WebSocket подключение установлено.

---

## Шаг 9: Создание тестовой комнаты

1. Перейдите на http://localhost:3200
2. Нажмите **"Создать комнату"**
3. Заполните форму:
   - Название: "Тестовая комната"
   - Min игроков: 2
   - Max игроков: 6
   - Раунды: 3
4. Нажмите **"Создать"**
5. Вы попадёте в лобби комнаты

---

## Распространённые проблемы

### Ошибка: `Cannot find module '@fairpath/shared'`

**Решение**: Соберите shared packages

```bash
pnpm run build:packages
```

### Ошибка: `Error: P1001: Can't reach database server`

**Решение**: Убедитесь, что `DATABASE_URL` указан правильно в `.env`

```bash
# Для SQLite (dev)
DATABASE_URL="file:./prisma/dev.db"
```

### Порты уже заняты

**Решение**: Остановите старые процессы

```bash
# Linux/Mac
lsof -ti:3200 | xargs kill -9
lsof -ti:4200 | xargs kill -9

# Windows PowerShell
Get-Process -Id (Get-NetTCPConnection -LocalPort 3200).OwningProcess | Stop-Process
Get-Process -Id (Get-NetTCPConnection -LocalPort 4200).OwningProcess | Stop-Process
```

### Frontend не подключается к Backend

**Проверьте**:

1. Backend запущен на порту 4200
2. В `.env` указан `NEXT_PUBLIC_BACKEND_URL="http://localhost:4200"`
3. В браузере нет CORS ошибок

---

## Следующие шаги

Теперь вы готовы к разработке! Рекомендуем:

1. **[Architecture Overview](./architecture-overview.md)** - Изучите структуру проекта
2. **[Development Workflow](./development-workflow.md)** - Узнайте о процессе разработки
3. **[Contributing Guide](./contributing.md)** - Как внести свой вклад

---

## Дополнительные команды

### Линтинг

```bash
pnpm lint              # Все пакеты
pnpm format            # Prettier
```

### Тестирование

```bash
pnpm test              # Все тесты
pnpm --filter frontend test
pnpm --filter backend test
```

### Очистка

```bash
pnpm clean             # Очистить кэши
pnpm --filter frontend clean
```

### База данных

```bash
pnpm prisma studio     # Web UI для БД
pnpm prisma db push    # Применить изменения схемы
```

---

## Готово! 🎉

Теперь у вас полностью настроенное окружение для разработки FairPathAdam.

**Нужна помощь?** Создайте [Issue](https://github.com/GredesCerber/FairPathAdam/issues) или обратитесь в [Discussions](https://github.com/GredesCerber/FairPathAdam/discussions).
