# 🤝 Contributing Guide

> Руководство по внесению вклада в проект FairPathAdam

## Добро пожаловать!

Спасибо за интерес к FairPathAdam! Мы рады любому вкладу - от исправления опечаток до больших фич.

---

## Кодекс поведения

- Будьте уважительны к другим участникам
- Конструктивная критика приветствуется
- Никакого харассмента или дискриминации
- Помогайте новичкам и делитесь знаниями

---

## Как внести вклад

### 1. Найдите задачу

**Для новичков** (good first issue):

- Документация: исправление опечаток, улучшение примеров
- UI: небольшие фиксы стилей, accessibility улучшения
- Тесты: добавление unit тестов для существующего кода

**Для опытных** (help wanted):

- Новые фичи из backlog
- Оптимизация производительности
- Рефакторинг legacy кода

**Найти задачи**:

1. [GitHub Issues](https://github.com/GredesCerber/FairPathAdam/issues)
2. [Project Board](https://github.com/GredesCerber/FairPathAdam/projects)
3. `docs/next_steps.md` - TODO секции

### 2. Обсудите идею

Для больших изменений **обязательно создайте Issue** перед началом работы:

```markdown
### Описание проблемы
[Что не так сейчас?]

### Предлагаемое решение
[Ваша идея]

### Альтернативы
[Рассмотренные варианты]

### Дополнительный контекст
[Скриншоты, ссылки, примеры]
```

Для маленьких фиксов (< 20 строк) можно сразу создавать PR.

---

## Процесс разработки

### Шаг 1: Fork и клонирование

```bash
# Fork через GitHub UI, затем:
git clone https://github.com/YOUR_USERNAME/FairPathAdam.git
cd FairPathAdam

# Добавить upstream
git remote add upstream https://github.com/GredesCerber/FairPathAdam.git
```

### Шаг 2: Создание ветки

Используйте семантические имена:

```bash
# Новая фича
git checkout -b feature/area/short-description
# Пример: feature/game-flow/add-timer-pause

# Фикс бага
git checkout -b fix/issue-number-short-description
# Пример: fix/123-socket-reconnect

# Документация
git checkout -b docs/what-you-changed
# Пример: docs/update-api-examples

# Рефакторинг
git checkout -b refactor/component-name
# Пример: refactor/room-service
```

### Шаг 3: Настройка окружения

Следуйте [Getting Started](./getting-started.md):

```bash
corepack enable
pnpm install
pnpm run build:packages
pnpm prisma generate
pnpm prisma db push
pnpm db:seed
```

### Шаг 4: Разработка

#### Запустите dev серверы

```bash
pnpm dev:all
```

#### Придерживайтесь соглашений

**Именование**:

```typescript
// Файлы
snake_case.ts        // utils, services
kebab-case.tsx       // компоненты React
PascalCase.tsx       // главные компоненты

// Код
PascalCase           // React компоненты, классы, типы
camelCase            // функции, переменные
UPPER_SNAKE_CASE     // константы
```

**TypeScript**:

```typescript
// ✅ Хорошо
interface RoomConfig {
  maxPlayers: number;
  roundLimit: number;
}

// ❌ Плохо (используйте interface вместо type для объектов)
type RoomConfig = {
  maxPlayers: number;
  roundLimit: number;
};

// ✅ Экспортируйте типы
export interface Player {
  id: string;
  username: string;
}

// ✅ Используйте strict null checks
function getPlayer(id: string): Player | null {
  // ...
}
```

**React**:

```tsx
// ✅ Хорошо: функциональные компоненты
export function RoomCard({ room }: { room: Room }) {
  return <div>{room.name}</div>;
}

// ✅ Используйте typed props
interface RoomCardProps {
  room: Room;
  onJoin?: () => void;
}

export function RoomCard({ room, onJoin }: RoomCardProps) {
  return (
    <div>
      <h3>{room.name}</h3>
      {onJoin && <button onClick={onJoin}>Join</button>}
    </div>
  );
}
```

**Локализация**:

```tsx
// ✅ Используйте i18n hook
import { useTranslation } from 'next-i18next';

export function MyComponent() {
  const { t } = useTranslation('common');
  
  return <h1>{t('welcome.title')}</h1>;
}

// ❌ Не хардкодьте тексты
return <h1>Welcome to FairPathAdam</h1>;
```

**Добавьте ключи в оба языка**:

```json
// public/locales/ru/common.json
{
  "welcome": {
    "title": "Добро пожаловать в FairPathAdam"
  }
}

// public/locales/kz/common.json
{
  "welcome": {
    "title": "FairPathAdam-қа қош келдіңіз"
  }
}
```

#### Тестирование

**Пишите тесты** для новых фич:

```typescript
// Button.test.tsx
import { render, screen } from '@testing-library/react';
import { Button } from './Button';

describe('Button', () => {
  it('renders with text', () => {
    render(<Button>Click me</Button>);
    expect(screen.getByText('Click me')).toBeInTheDocument();
  });

  it('calls onClick when clicked', () => {
    const handleClick = jest.fn();
    render(<Button onClick={handleClick}>Click</Button>);
    screen.getByText('Click').click();
    expect(handleClick).toHaveBeenCalled();
  });
});
```

**Запустите тесты**:

```bash
# Все тесты
pnpm test

# Только frontend
pnpm --filter frontend test

# Watch mode
pnpm --filter frontend test --watch
```

### Шаг 5: Коммиты

Используйте [Conventional Commits](https://www.conventionalcommits.org/):

```bash
# Фича
git commit -m "feat(game-flow): add pause timer button"

# Фикс
git commit -m "fix(socket): reconnect on disconnect"

# Документация
git commit -m "docs(api): update socket events examples"

# Стиль (не влияет на логику)
git commit -m "style(button): improve hover states"

# Рефакторинг
git commit -m "refactor(room-service): extract validation logic"

# Тесты
git commit -m "test(game-engine): add round transition tests"

# Конфигурация
git commit -m "chore(deps): update next to 14.2.33"
```

### Шаг 6: Pull Request

#### Проверьте перед созданием PR

```bash
# Линтинг
pnpm lint

# Форматирование
pnpm format

# Тесты
pnpm test

# Сборка
pnpm build

# Typecheck
pnpm typecheck
```

#### Создайте PR

1. Push вашей ветки: `git push origin feature/your-feature`
2. Откройте PR через GitHub UI
3. Заполните шаблон PR:

```markdown
## Описание

[Краткое описание изменений]

## Тип изменений

- [ ] Фикс бага (non-breaking change)
- [ ] Новая фича (non-breaking change)
- [ ] Breaking change (фикс или фича, которая меняет API)
- [ ] Документация

## Чек-лист

- [ ] Код следует соглашениям проекта
- [ ] Я провёл self-review своих изменений
- [ ] Я прокомментировал сложные участки кода
- [ ] Я обновил документацию
- [ ] Мои изменения не создают новых warnings
- [ ] Я добавил тесты, покрывающие мои изменения
- [ ] Все новые и существующие тесты проходят
- [ ] Я обновил ru/kz локализации (если применимо)
- [ ] Я проверил accessibility (если UI изменения)

## Тестирование

[Как вы тестировали изменения? Какие кейсы покрыты?]

## Скриншоты (если UI изменения)

[Добавьте скриншоты до/после]

## Связанные issues

Closes #[issue_number]
```

---

## Процесс review

### Что проверяют reviewers

- **Корректность**: Решает ли PR заявленную проблему?
- **Качество кода**: Читаемость, производительность, безопасность
- **Тесты**: Достаточное покрытие, качество тестов
- **Документация**: Обновлена ли при необходимости?
- **Локализация**: ru/kz parity
- **Accessibility**: ARIA labels, keyboard navigation
- **Совместимость**: Не ломает ли существующий код?

### Как реагировать на feedback

- Будьте открыты к конструктивной критике
- Задавайте уточняющие вопросы
- Вносите запрошенные изменения или объясните почему не согласны
- Помечайте разрешённые комментарии как "Resolved"

### После одобрения

Maintainer сделает merge вашего PR. После этого:

1. Удалите вашу ветку (локально и на GitHub)
2. Синхронизируйте с upstream:

```bash
git checkout main
git pull upstream main
git push origin main
```

---

## Соглашения о коде

### TypeScript

```typescript
// ✅ Используйте strict mode (уже настроен)
// tsconfig.json: "strict": true

// ✅ Избегайте any
function process(data: any) { }  // ❌
function process(data: unknown) { }  // ✅

// ✅ Используйте опциональные свойства
interface Config {
  name: string;
  optional?: number;  // ✅
}

// ✅ Экспортируйте типы
export interface RoomState { }
export type RoomStatus = 'LOBBY' | 'IN_PROGRESS' | 'FINISHED';
```

### React

```tsx
// ✅ Функциональные компоненты
export function MyComponent() { }

// ✅ Named export (не default)
export function MyComponent() { }

// ✅ Props interface
interface MyComponentProps {
  title: string;
  onClick?: () => void;
}

// ✅ Деструктуризация props
export function MyComponent({ title, onClick }: MyComponentProps) {
  return <div onClick={onClick}>{title}</div>;
}
```

### CSS/Tailwind

```tsx
// ✅ Используйте Tailwind утилиты
<div className="flex items-center justify-between p-4 bg-slate-900 rounded-lg">

// ✅ Группируйте утилиты логически
<div className={`
  flex items-center justify-between  // Layout
  p-4 space-x-2                       // Spacing
  bg-slate-900 text-white             // Colors
  rounded-lg shadow-md                // Effects
`}>

// ✅ Используйте CSS variables для тем
// globals.css
:root {
  --color-primary: #3b82f6;
}

// ❌ Избегайте inline styles
<div style={{ marginTop: 10 }}>  // Плохо
```

### Socket.IO

```typescript
// ✅ Используйте типизированные события из @fairpath/shared
import type { RoomStatePayload } from '@fairpath/shared';

socket.emit('room:join', payload);
socket.on('room:state', (data: RoomStatePayload) => {
  // ...
});

// ✅ Обрабатывайте ошибки
socket.emit('room:join', payload, (response) => {
  if (response.error) {
    console.error(response.error);
  }
});
```

---

## Области вклада

### 🎨 Frontend

- UI компоненты (атомы, молекулы, организмы)
- Accessibility улучшения
- Mobile адаптация
- Анимации и transitions
- Локализация (ru/kz)

### 🔧 Backend

- REST API endpoints
- Socket.IO события
- Сервисы и бизнес-логика
- Database migrations
- Performance оптимизация

### 🎮 Game Engine

- Игровая логика (RoundEngine)
- Подсчёт очков
- Валидация действий
- Плагины

### 📚 Документация

- Getting started guides
- API документация
- Примеры кода
- Tutorials
- Переводы (русский/казахский)

### 🧪 Тестирование

- Unit тесты (Jest)
- Integration тесты
- E2E тесты (Playwright)
- Visual regression тесты

---

## Часто задаваемые вопросы

### Как обновить Prisma schema?

```bash
# 1. Измените prisma/schema.prisma
# 2. Применить изменения
pnpm prisma db push

# 3. Сгенерировать клиент
pnpm prisma generate

# 4. Обновите сиды при необходимости
pnpm db:seed
```

### Как добавить новую страницу?

```bash
# 1. Создайте файл в pages/
touch apps/frontend/pages/my-page.tsx

# 2. Добавьте компонент
export default function MyPage() {
  return <div>My Page</div>;
}

# 3. Добавьте в навигацию
// components/Nav.tsx
```

### Как добавить Socket.IO событие?

```typescript
// 1. Добавьте тип в packages/shared/src/types/socket.ts
export interface MyEventPayload {
  data: string;
}

// 2. Backend handler в apps/backend/src/socket/handlers/
socket.on('my:event', (payload: MyEventPayload) => {
  // ...
  socket.emit('my:response', response);
});

// 3. Frontend hook в apps/frontend/lib/
useEffect(() => {
  socket.on('my:response', handleResponse);
  return () => socket.off('my:response', handleResponse);
}, []);
```

### Как запустить только backend тесты?

```bash
pnpm --filter backend test
```

### Как дебажить Socket.IO?

```bash
# Backend
DEBUG=socket.io* pnpm dev:backend

# Frontend (browser console)
localStorage.debug = 'socket.io-client:*'
```

---

## Получить помощь

- **Discord/Telegram**: [Ссылка на community]
- **GitHub Discussions**: [Обсуждения](https://github.com/GredesCerber/FairPathAdam/discussions)
- **Email**: maintainer@fairpathadam.example

---

## Лицензия

Внося вклад, вы соглашаетесь, что ваш код будет под **MIT License**.

---

## Благодарности

Спасибо всем контрибьюторам! 🎉

Ваше имя будет добавлено в [CONTRIBUTORS.md](../../CONTRIBUTORS.md) после первого merged PR.
