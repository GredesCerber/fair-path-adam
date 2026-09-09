# 📚 FairPathAdam Documentation

> **Интерактивная обучающая игра для развития ценностей честности, справедливости и ответственности**

## 🚀 Быстрый старт

### Новым разработчикам

1. **[Установка и настройка](./guides/getting-started.md)** - Клонирование, установка зависимостей, первый запуск
2. **[Архитектура проекта](./guides/architecture-overview.md)** - Обзор структуры: monorepo, packages, apps
3. **[Первый вклад](./guides/contributing.md)** - Как создать первый PR, соглашения о коде

### Тестирование существующего функционала

- **Frontend**: `pnpm --filter frontend build && pnpm --filter frontend lint`
- **Backend**: `pnpm --filter backend build && pnpm --filter backend test`
- **E2E**: `pnpm --filter frontend test:e2e`

---

## 📂 Структура документации

### Руководства для разработчиков

| Документ | Описание |
|----------|----------|
| [Getting Started](./guides/getting-started.md) | Полное руководство по установке и настройке |
| [Architecture Overview](./guides/architecture-overview.md) | Обзор архитектуры: monorepo, packages, технологии |
| [Development Workflow](./guides/development-workflow.md) | Git workflow, тестирование, отладка |
| [Contributing Guide](./guides/contributing.md) | Как внести вклад, стандарты кода, PR checklist |

### Техническая документация

| Документ | Описание |
|----------|----------|
| [Frontend Architecture](./technical/frontend-architecture.md) | Next.js 14, React компоненты, hooks, стейт-менеджмент |
| [Backend Architecture](./technical/backend-architecture.md) | Express, Socket.IO, Prisma, сервисы |
| [Database Schema](./technical/database-schema.md) | Prisma схема, миграции, сиды |
| [Game Engine](./technical/game-engine.md) | RoundEngine, GameManager, игровая логика |
| [Socket.IO Events](./technical/socket-events.md) | События клиент-сервер, payload схемы |
| [REST API](./technical/rest-api.md) | HTTP эндпоинты, аутентификация, ошибки |

### Игровая механика

| Документ | Описание |
|----------|----------|
| [Game Rules](./gameplay/game-rules.md) | Правила игры, фазы раунда, подсчёт очков |
| [Card System](./gameplay/card-system.md) | Карточки ситуаций, переводы, сложность |
| [Virtue System](./gameplay/virtue-system.md) | Честность, справедливость, ответственность |
| [Appeal Process](./gameplay/appeal-process.md) | Апелляции, обсуждение, голосование |

### UI/UX документация

| Документ | Описание |
|----------|----------|
| [Design System](./ui-ux/design-system.md) | Цветовая палитра, типографика, компоненты |
| [Component Library](./ui-ux/component-library.md) | UI Kit, атомы/молекулы/организмы |
| [Mobile Guidelines](./ui-ux/mobile-guidelines.md) | Mobile-first подход, touch targets, accessibility |
| [Accessibility](./ui-ux/accessibility.md) | WCAG AA, keyboard navigation, screen readers |

### Тестирование

| Документ | Описание |
|----------|----------|
| [Testing Strategy](./testing/testing-strategy.md) | Unit, integration, E2E тесты |
| [Writing Tests](./testing/writing-tests.md) | Jest, React Testing Library, Playwright |
| [CI/CD Pipeline](./testing/ci-cd.md) | GitHub Actions, автоматизация |

### Развёртывание

| Документ | Описание |
|----------|----------|
| [Deployment Guide](./deployment/deployment-guide.md) | Production deployment, переменные окружения |
| [Docker Setup](./deployment/docker-setup.md) | Контейнеризация, docker-compose |
| [Monitoring](./deployment/monitoring.md) | Логирование, метрики, алерты |

---

## 🎯 Ключевые концепции

### Технологический стек

- **Frontend**: Next.js 14, React 18, TypeScript, Tailwind CSS, Socket.IO Client
- **Backend**: Node.js, Express, Socket.IO, Prisma, SQLite/PostgreSQL
- **Тестирование**: Jest, React Testing Library, Playwright
- **Инструменты**: Turborepo, pnpm, ESLint, Prettier

### Архитектурные паттерны

- **Monorepo**: Turborepo для управления множественными пакетами
- **Clean Architecture**: Разделение на слои (domain, application, infrastructure)
- **Event-Driven**: Socket.IO для real-time коммуникации
- **Component-Based**: Атомарный дизайн для UI компонентов

### Игровая логика

```
Лобби → Раунд 1-6 → Финал
         ↓
   Ответ → Оценка → Результаты → [Апелляция]
```

Каждый раунд состоит из:
1. **Ответ** (60 сек) - игроки отвечают на ситуацию
2. **Оценка** (60 сек) - игроки оценивают чужие ответы по добродетелям
3. **Результаты** - таблица очков, возможность подать апелляцию
4. **Апелляция** (опционально) - обсуждение и пересмотр оценок

---

## 🔧 Частые задачи

### Разработка

```bash
# Запуск dev серверов
pnpm dev:all              # Frontend (3200) + Backend (4200)
pnpm dev:frontend         # Только frontend
pnpm dev:backend          # Только backend

# Сборка
pnpm build                # Сборка всех пакетов
pnpm build:packages       # Только shared packages
pnpm --filter frontend build

# Тестирование
pnpm test                 # Все тесты
pnpm --filter frontend test
pnpm --filter backend test

# Линтинг
pnpm lint                 # Все пакеты
pnpm format               # Prettier
```

### База данных

```bash
# Миграции
pnpm prisma db push       # Применить schema.prisma
pnpm prisma generate      # Сгенерировать Prisma Client

# Сиды
pnpm db:seed              # Заполнить тестовыми данными

# Инспекция
pnpm prisma studio        # Web UI для БД
```

### Очистка

```bash
pnpm clean                # Очистить кэши и артефакты
pnpm --filter frontend clean
```

---

## 📝 Соглашения

### Именование

- **Файлы**: `snake_case.ts`, `kebab-case.tsx` (компоненты)
- **Директории**: `kebab-case`
- **Компоненты**: `PascalCase`
- **Функции/переменные**: `camelCase`
- **Константы**: `UPPER_SNAKE_CASE`

### Git

- **Ветки**: `feature/area/description`, `fix/issue-number`
- **Коммиты**: Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`)
- **PR**: Линтинг + тесты + code review перед мерджем

### Тестирование

- **Unit тесты**: `*.test.ts` рядом с исходным файлом
- **Integration тесты**: `__tests__/` в пакете
- **E2E тесты**: `tests/e2e/` в корне

### Локализация

- **Языки**: Русский (ru) и Казахский (kz)
- **Файлы**: `public/locales/{ru,kz}/common.json`
- **Использование**: `useTranslation('common')` hook
- **Parity**: Все ключи должны быть в обоих языках

---

## 🆘 Помощь и поддержка

### Нашли баг?

1. Проверьте [Issues](https://github.com/GredesCerber/FairPathAdam/issues)
2. Создайте новый issue с описанием проблемы
3. Укажите шаги воспроизведения и окружение

### Есть вопрос?

1. Проверьте существующую документацию
2. Посмотрите [Discussions](https://github.com/GredesCerber/FairPathAdam/discussions)
3. Создайте новое обсуждение с вашим вопросом

### Хотите внести вклад?

1. Прочитайте [Contributing Guide](./guides/contributing.md)
2. Найдите issue с меткой `good first issue`
3. Создайте PR согласно checklist

---

## 📜 История изменений

- **13.12.2025**: Полная переработка документации, новая структура INDEX.md
- **Предыдущие версии**: См. [changelog/](./changelog/)

---

## 📄 Лицензия

MIT License - См. [LICENSE](../LICENSE) для деталей
