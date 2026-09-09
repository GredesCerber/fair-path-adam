# 🔄 Development Workflow

> Руководство по ежедневному процессу разработки FairPathAdam

## Типичный день разработки

### 1. Начало дня - Синхронизация

```bash
# Обновить main ветку
git checkout main
git pull upstream main
git push origin main

# Создать рабочую ветку
git checkout -b feature/my-feature
```

### 2. Запуск dev окружения

```bash
# Опция 1: Всё сразу (Frontend + Backend)
pnpm dev:all

# Опция 2: Раздельно (в разных терминалах)
pnpm dev:backend    # Terminal 1
pnpm dev:frontend   # Terminal 2
```

**Проверьте**:
- ✅ Frontend: http://localhost:3200
- ✅ Backend: http://localhost:4200/api/health
- ✅ Socket.IO: WebSocket подключён в DevTools

### 3. Разработка фичи

#### Workflow зависит от области

##### Frontend компонент

```bash
# 1. Создайте компонент
touch apps/frontend/components/ui/NewComponent.tsx

# 2. Напишите компонент с TypeScript
export interface NewComponentProps {
  title: string;
}

export function NewComponent({ title }: NewComponentProps) {
  return <div>{title}</div>;
}

# 3. Добавьте тест
touch apps/frontend/components/ui/__tests__/NewComponent.test.tsx

# 4. Экспортируйте
# apps/frontend/components/ui/index.ts
export { NewComponent } from './NewComponent';

# 5. Используйте в странице
import { NewComponent } from '@/components/ui';
```

##### Backend endpoint

```bash
# 1. Добавьте route
# apps/backend/src/routes/my-route.ts
export const myRouter = express.Router();

myRouter.get('/api/my-endpoint', async (req, res) => {
  // logic
});

# 2. Зарегистрируйте
# apps/backend/src/index.ts
app.use(myRouter);

# 3. Добавьте тест
# apps/backend/src/routes/__tests__/my-route.test.ts

# 4. Документируйте
# docs/technical/rest-api.md
```

##### Socket.IO событие

```bash
# 1. Добавьте тип в shared
# packages/shared/src/types/socket.ts
export interface MyEventPayload {
  roomId: string;
  data: string;
}

# 2. Backend handler
# apps/backend/src/socket/handlers/my-handler.ts
socket.on('my:event', (payload: MyEventPayload, ack) => {
  // Validate
  if (!payload.data) {
    return ack({ error: 'data_required' });
  }
  
  // Process
  const result = processData(payload.data);
  
  // Emit to room
  io.to(payload.roomId).emit('my:response', result);
  
  // Acknowledge
  ack({ success: true });
});

# 3. Frontend hook
# apps/frontend/lib/useMyEvent.ts
export function useMyEvent() {
  const socket = useSocket();
  
  const sendEvent = useCallback((data: string) => {
    socket.emit('my:event', { roomId, data }, (response) => {
      if (response.error) {
        console.error(response.error);
      }
    });
  }, [socket]);
  
  useEffect(() => {
    socket.on('my:response', handleResponse);
    return () => socket.off('my:response', handleResponse);
  }, [socket]);
  
  return { sendEvent };
}
```

##### Database migration

```bash
# 1. Обновите schema
# prisma/schema.prisma
model NewModel {
  id String @id @default(uuid())
  name String
}

# 2. Примените миграцию
pnpm prisma db push

# 3. Сгенерируйте клиент
pnpm prisma generate

# 4. Обновите сиды (опционально)
# prisma/seed.ts

# 5. Запустите сиды
pnpm db:seed

# 6. Пересоберите backend
pnpm --filter backend build
```

### 4. Тестирование

#### Ручное тестирование

```bash
# Browser: http://localhost:3200
# 1. Создайте комнату
# 2. Подключитесь вторым игроком (инкогнито)
# 3. Протестируйте игровой поток
# 4. Проверьте mobile view (DevTools → Device Mode)
```

#### Автоматическое тестирование

```bash
# Unit тесты
pnpm test

# Только frontend
pnpm --filter frontend test

# Watch mode (удобно во время разработки)
pnpm --filter frontend test --watch

# E2E тесты (требуют запущенных серверов)
pnpm --filter frontend test:e2e

# Отдельный spec
pnpm --filter frontend test:e2e tests/e2e/room-creation.spec.ts
```

#### Линтинг

```bash
# Весь проект
pnpm lint

# Автофикс
pnpm lint --fix

# Форматирование
pnpm format
```

### 5. Коммит изменений

```bash
# Проверьте изменения
git status
git diff

# Stage файлы
git add apps/frontend/components/ui/NewComponent.tsx
git add apps/frontend/components/ui/__tests__/NewComponent.test.tsx

# Коммит с Conventional Commits
git commit -m "feat(ui): add NewComponent with tests"

# Или используйте interactive staging
git add -p
```

**Типы коммитов**:

```
feat:     Новая фича
fix:      Фикс бага
docs:     Документация
style:    Форматирование (без изменения логики)
refactor: Рефакторинг кода
test:     Добавление/изменение тестов
chore:    Изменения сборки, зависимостей
perf:     Улучшение производительности
ci:       CI/CD изменения
```

### 6. Push и Pull Request

```bash
# Push ветки
git push origin feature/my-feature

# Создайте PR через GitHub UI
# Заполните шаблон PR
# Убедитесь что CI проходит
```

---

## Debugging

### Frontend

#### React DevTools

1. Установите расширение [React Developer Tools](https://react.dev/learn/react-developer-tools)
2. Откройте DevTools → Components
3. Выберите компонент для инспекции

#### Socket.IO debugging

```javascript
// Browser console
localStorage.debug = 'socket.io-client:*';

// Перезагрузите страницу
location.reload();

// Теперь видны все Socket.IO события в консоли
```

#### Next.js debugging

```json
// .vscode/launch.json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Next.js: debug client-side",
      "type": "chrome",
      "request": "launch",
      "url": "http://localhost:3200"
    },
    {
      "name": "Next.js: debug server-side",
      "type": "node",
      "request": "attach",
      "port": 9229,
      "skipFiles": ["<node_internals>/**"]
    }
  ]
}
```

### Backend

#### Node.js Inspector

```bash
# Запустить с debugger
node --inspect apps/backend/dist/index.js

# Или через package.json script
pnpm dev:backend:debug
```

**Chrome DevTools**:

1. Откройте `chrome://inspect`
2. Click "Open dedicated DevTools for Node"
3. Установите breakpoints в Sources

#### Логирование

```typescript
// Используйте console.log стратегически
console.log('[ServiceName] Event:', event, 'Payload:', payload);

// Или structured logging (будущее)
logger.info('Room created', { roomId, hostId });
```

#### Prisma Studio

```bash
# Запустить database UI
pnpm prisma studio

# Открыть: http://localhost:5555
# Инспектируйте/редактируйте данные визуально
```

---

## Горячие клавиши

### VS Code

```
Cmd/Ctrl + P       - Быстрый поиск файлов
Cmd/Ctrl + Shift + P - Command Palette
Cmd/Ctrl + D       - Выделить следующее вхождение
Alt + ↑/↓          - Переместить строку
Cmd/Ctrl + /       - Закомментировать
F2                 - Rename symbol
F12                - Go to definition
Cmd/Ctrl + Click   - Go to definition
```

### Chrome DevTools

```
Cmd/Ctrl + Shift + C - Inspect element
Cmd/Ctrl + Shift + J - Console
Cmd/Ctrl + Shift + M - Toggle device mode
Cmd/Ctrl + Shift + P - Command menu
Cmd/Ctrl + R         - Reload
Cmd/Ctrl + Shift + R - Hard reload
```

---

## Оптимизация workflow

### Турбо сборки

```bash
# Turborepo кэширует результаты
pnpm build  # Первая сборка: ~30 сек
pnpm build  # Повторная: ~2 сек (cache hit)

# Очистить кэш
pnpm clean
```

### Partial testing

```bash
# Запускать только изменённые тесты
pnpm test --onlyChanged

# Или use watch mode
pnpm test --watch
```

### Pre-commit hooks

```bash
# Husky автоматически запускает перед commit:
# - ESLint
# - Prettier
# - Type check (если настроено)

# Пропустить (используйте осторожно!)
git commit --no-verify
```

---

## Типичные проблемы

### TypeScript ошибки после pull

**Причина**: Изменились типы в `@fairpath/shared`

```bash
pnpm run build:packages
```

### "Cannot find module '@fairpath/shared'"

**Причина**: Shared packages не собраны

```bash
pnpm run build:packages
```

### Socket.IO disconnect loop

**Причина**: Backend упал или JWT токен истёк

```bash
# Проверьте backend logs
# Перелогиньтесь если нужно
```

### Prisma "Table doesn't exist"

**Причина**: Схема не применена

```bash
pnpm prisma db push
```

### Port already in use

```bash
# Linux/Mac
lsof -ti:3200 | xargs kill -9
lsof -ti:4200 | xargs kill -9

# Windows
netstat -ano | findstr :3200
taskkill /PID <PID> /F
```

---

## Полезные команды

### Мониторинг

```bash
# Watch backend logs
pnpm dev:backend | grep ERROR

# Watch build
pnpm build --watch

# Database changes
pnpm prisma db push --watch
```

### Очистка

```bash
# Удалить node_modules и кэши
rm -rf node_modules .turbo .next dist
pnpm install

# Или используйте скрипт
pnpm clean
pnpm install
```

### Обновление зависимостей

```bash
# Проверить устаревшие
pnpm outdated

# Обновить все (осторожно!)
pnpm update --latest

# Обновить конкретный пакет
pnpm update next --latest
```

---

## Checklist перед PR

```markdown
- [ ] Код собирается без ошибок (`pnpm build`)
- [ ] Линтинг проходит (`pnpm lint`)
- [ ] Форматирование применено (`pnpm format`)
- [ ] Тесты проходят (`pnpm test`)
- [ ] Добавлены новые тесты для изменений
- [ ] Документация обновлена (если нужно)
- [ ] Локализация ru/kz в sync (если UI изменения)
- [ ] Ручное тестирование пройдено
- [ ] Коммиты следуют Conventional Commits
- [ ] PR описание заполнено
```

---

## Дополнительные ресурсы

- [VS Code Tips](https://code.visualstudio.com/docs/getstarted/tips-and-tricks)
- [Git Best Practices](https://www.conventionalcommits.org/)
- [React DevTools](https://react.dev/learn/react-developer-tools)
- [Chrome DevTools](https://developer.chrome.com/docs/devtools/)
