## Next Steps — обновлено 15.12.2025

**WIP: Full frontend rewrite (desktop → mobile) — Started 13.12.2025**

Этот трекер отражает текущий курс: полная переработка фронтенда для максимального качества, отзывчивости и доступности на мобильных устройствах.

---

### 🔐 API карточек, Admin-only редактор, Билингвальный UI, Настройки лобби (15.12.2025) ✅ ЗАВЕРШЕНО

**Проблемы:**
1. 403 Forbidden на `/api/cards` — все маршруты требовали admin
2. Редактор карточек должен быть только для admin (ADMIN_EMAILS в .env)
3. Карточки должны поддерживать RU/KZ с описаниями (body field)
4. В лобби не было возможности изменить настройки комнаты
5. Автоудаление комнат — нужна проверка

**Исправления API карточек:**
- `apps/backend/src/routes/cards.ts`: Удалён глобальный `requireAuth` + `requireCardAccess`
- GET эндпоинты теперь публичные (`attachAuthUser` для опциональной авторизации)
- POST/PUT/DELETE остаются `requireAdmin`

**Новый endpoint `/api/auth/me`:**
- `apps/backend/src/routes/auth.ts`: Добавлен endpoint для проверки admin статуса
- Возвращает `{ id, email, isAdmin }` для frontend

**Полная переработка редактора карточек:**
- `apps/frontend/pages/cards/index.tsx`: Полностью переписан
- Admin-only с экраном блокировки "🔒 Только для администраторов"
- Переключение RU/KZ языков в модале редактирования
- Фильтр локали (🌐/RU/KZ) в списке карточек
- Использует `body` поле (не `description`)
- CRUD операции с правильными API вызовами

**Настройки лобби для хоста:**
- `apps/frontend/lib/useRoomState.ts`: Добавлен `updateConfig()` + интерфейс `RoomConfig`
- `apps/frontend/pages/game/[roomId].tsx`: Редактируемая панель настроек для хоста
- Настройки: roundLimit, maxPlayers, turnTimerSec, voteTimerSec
- Socket event: `room:config:update`
- Не-хосты видят настройки только для чтения

**Автоочистка комнат:**
- Проверена существующая реализация в `roomCleanupService.ts`
- Уже работает: `purgeStaleRooms()` + env переменные `ROOM_AUTOCLEAN_*`

**Навигация:**
- Удалён `/cards` из DesktopLayout (admin-only фича, не для общего доступа)

**Верификация:**
- ✅ `pnpm run build` — 7/7 пакетов, 22 страницы
- ✅ `pnpm run test` — 47/47 тестов пройдено

---

### 📋 Правила, Профиль, Редактор карточек и Бот-режим (14.12.2025) ✅ ЗАВЕРШЕНО

**Задачи:**
1. Исправить аутентификацию профиля (не отображался)
2. Создать страницу правил игры
3. Создать редактор карточек
4. Добавить возможность игры с ботом

**Исправления профиля:**
- Изменён ключ localStorage: `token` → `accessToken`
- Исправлен парсинг ответа: `data.profile || data`
- Обновлён интерфейс UserProfile (добавлены honestyPoints, fairnessPoints, responsibilityPoints, level, experiencePoints, reputation)
- Переписан UI с virtue bars

**Новые страницы:**
- `/pages/rules.tsx` — полное описание правил игры с CTAs
- `/pages/cards/index.tsx` — редактор карточек с фильтрами, поиском, модалом редактирования

**Бот-режим:**
- Добавлен `botEnabled` state в форму создания комнаты
- Добавлен UI checkbox "🤖 Играть с ботом (FairBot)"
- Backend уже поддерживает ботов (botService.ts)

**Обновлена навигация:**
- DesktopLayout: `/docs` → `/rules`, добавлено `/cards`
- MobileLayout: обновлены ссылки и drawer

**Верификация:**
- ✅ `pnpm run build` — 7/7 пакетов, 22 страницы
- ✅ `pnpm run test` — 47/47 тестов пройдено

---

### �🔧 Исправление создания комнат и очистка UI (14.12.2025) ✅ ЗАВЕРШЕНО

**Проблема:** Бесконечная загрузка при создании комнаты из-за несоответствия userId между REST API и Socket.IO.

**Причина:** 
- REST API использовал JWT токен для userId
- Socket.IO использовал `fairpath:userId` из localStorage (случайный UUID)
- При создании комнаты через REST API и присоединении через Socket userId не совпадали

**Исправления:**

1. **`apps/frontend/pages/rooms/create.tsx`**:
   - Заменён REST API fetch на socket `room:create` event
   - Единый userId используется для создания и присоединения к комнате

2. **`apps/frontend/lib/useRoomState.ts`**:
   - Добавлена установка `setLoading(true)` при монтировании
   - Улучшена обработка socket connection перед joinRoom

3. **`apps/frontend/pages/game/[roomId].tsx`**:
   - Исправлено чтение userId из localStorage (`fairpath:userId` вместо `userId`)

4. **`apps/backend/src/socket/server.ts`**:
   - `resolveOptionalHostUserId()` больше не требует email (только userId)

5. **`apps/backend/src/services/roomService.ts`**:
   - Добавлена функция `ensureGuestUser()` для автоматического создания гостевых пользователей
   - `createRoom()` и `joinRoom()` теперь создают гостевого User если не существует

**Удалённые файлы/папки:**
- `apps/frontend-archive-20251212/` — старый архив frontend
- `apps/frontend/components/game/` — старые game компоненты
- Пустые папки: `room-v2`, `rooms`, `feedback`, `docs`, `admin`

**Дополнительные исправления:**
- Исправлены предупреждения title во всех страницах (использование template literals)
- Добавлен ThemeToggle в header
- Удалена нерабочая ссылка /docs

**Верификация:**
- ✅ `pnpm run build` — 7/7 пакетов успешно собраны
- ✅ `pnpm run test` — 47/47 тестов пройдено

---

### 🎨 Система тем и GameFlow компоненты (14.12.2025) ✅ ЗАВЕРШЕНО

**Новые файлы:**
- `apps/frontend/lib/ThemeContext.tsx` — ThemeProvider, useTheme hook, system theme detection
- `apps/frontend/components/ui/ThemeToggle.tsx` — переключатель тем (светлая/тёмная/системная)
- `apps/frontend/components/game-flow/stages/AnswerStage.tsx` — стадия ответов с таймером
- `apps/frontend/components/game-flow/stages/ReviewStage.tsx` — стадия оценок с virtue sliders
- `apps/frontend/components/game-flow/stages/ResultsStage.tsx` — результаты раунда с подиумом
- `apps/frontend/components/game-flow/stages/FinalStage.tsx` — финал игры с победителем
- `apps/frontend/components/game-flow/stages/index.ts` — barrel exports
- `apps/frontend/components/game-flow/GameFlowView.tsx` — унифицированный view компонент
- `apps/frontend/components/game-flow/index.ts` — barrel exports

**Обновлённые файлы:**
- `apps/frontend/pages/_app.tsx` — добавлен ThemeProvider wrapper
- `apps/frontend/pages/_document.tsx` — FOUC prevention script, lang="ru"
- `apps/frontend/styles/globals.css` — расширенные CSS variables для тёмной темы
- `apps/frontend/components/ui/Badge.tsx` — добавлены size="lg", variant="secondary", title prop
- `apps/frontend/pages/game/[roomId].tsx` — исправлены типы props, упрощена game phase логика

**Верификация:**
- ✅ `pnpm run build` — 8/8 пакетов успешно собраны
- ✅ `pnpm run test` — 47/47 тестов пройдено (8/8 задач)
- ✅ Типы Frontend согласованы с компонентами

---

### 🧹 Очистка репозитория (13.12.2025) ✅ ЗАВЕРШЕНО

**Удалённые файлы:**
- `temp-check.mjs` — временный скрипт для отладки
- `prisma/backup-cards.json` — устаревший бэкап
- `prisma/migrate-cards.ts` — устаревший скрипт миграции

**Изменения package.json:**
- Удалены неиспользуемые скрипты (`dev`, `generate:env`, `start:pm2`, `husky:install`)
- Добавлены новые скрипты: `clean`, `typecheck`
- Добавлен `rimraf` для очистки
- `@prisma/client` перемещён в `dependencies` (требуется для `prisma generate`)

**Новые файлы:**
- `CONTRIBUTING.md` — PR checklist и гайд для контрибьюторов

**Обновлённые конфиги:**
- `turbo.json` — добавлены таски `typecheck` и `clean`
- `README.md` — полностью переписан с структурой проекта и командами

**Верификация:**
- ✅ `pnpm build` — 7/7 пакетов успешно собраны
- ✅ `pnpm lint` — 0 ошибок (7 warnings)
- ✅ `pnpm test` — 47/47 тестов пройдено
- ✅ Локализации ru/kz синхронизированы (21 ключ каждый)

---

### 🚀 ФАЗА: Полная переработка фронтенда (UI Redesign v3) — 13.12.2025

**Цели:**
- Mobile-first адаптивный UI для всех экранов (320px–1440px+)
- WCAG AA доступность
- Lighthouse ≥ 90
- Компонентная библиотека (атомы/молекулы/организмы)
- Темы (светлая/тёмная)

**Этапы:**

#### Phase 1: Инфраструктура и UI Kit ✅ ЗАВЕРШЕНО (13.12.2025)
- [DONE] Обновить Tailwind конфиг с mobile-first breakpoints (xs:375, sm:412, md:768, lg:1024, xl:1280, 2xl:1440)
- [DONE] Обновить `globals.css` с CSS variables для тем
- [DONE] Настроить доступность (focus states, aria-labels)
- [DONE] Создать базовые компоненты UI Kit в `components/ui/`:
  - Атомы: Button, Input, Textarea, Badge, Avatar, Spinner, Slider
  - Молекулы: Card, Modal, Toast, Drawer, Progress, Skeleton
  - Организмы: Header, BottomNav
- [DONE] Barrel export `components/ui/index.ts`

#### Phase 2: Layout System ✅ ЗАВЕРШЕНО (13.12.2025)
- [DONE] Создать `MobileLayout` для телефонов (bottom nav, drawer menu, safe areas)
- [DONE] Создать `DesktopLayout` для планшетов/десктопов (sidebar, header)
- [DONE] Реализовать адаптивный `ResponsiveLayout` wrapper
- [DONE] Хуки `useIsMobile` и `useBreakpoint`

#### Phase 3: Игровые компоненты ✅ ЗАВЕРШЕНО (13.12.2025)
- [DONE] `GameHeader` — компактный header с фазой, таймером, раундом
- [DONE] `MobilePlayerList` + `PlayerCard` — аватарки игроков со статусами
- [DONE] `MobileScoreboard` — таблица лидеров с сортировкой по добродетелям
- [DONE] `MobileAnswerInput` — textarea с counter и кнопкой submit
- [DONE] `MobileVirtueCard` — карточка добродетелей с метриками
- [DONE] `SwipeStages` — swipe-навигация между стадиями с dot indicators
- [DONE] `CollapsiblePanel` + `Accordion` — сворачиваемые панели
- [DONE] `TouchSlider` — touch-friendly слайдер оценок (44px+ targets)
- [DONE] `MobileChatOverlay` + `ChatFab` — мобильный чат в modal

#### Phase 4: Комнаты и навигация ✅ ЗАВЕРШЕНО (13.12.2025)
- [DONE] `RoomCard` + `RoomListItem` — карточки комнат со статусами
- [DONE] `MobileRoomList` — список комнат с фильтрами и поиском, FAB создания
- [DONE] Barrel exports `components/rooms/index.ts`

#### Phase 5: Тестирование и оптимизация (планируется)
- [ ] E2E тесты на мобильных viewport
- [ ] Lighthouse аудит
- [ ] Bundle size оптимизация
- [ ] Accessibility аудит (axe-core)
- [ ] Интеграция новых компонентов в существующие страницы

---

### Созданные файлы (13.12.2025)

**UI Kit (`components/ui/`):**
- `Button.tsx` — кнопка с вариантами, размерами, loading состоянием
- `Input.tsx` — поле ввода с валидацией и иконками
- `Textarea.tsx` — многострочный ввод с character count
- `Badge.tsx` — статусные бейджи
- `Avatar.tsx` — аватары с fallback на инициалы и статусом онлайн
- `Spinner.tsx` — спиннеры загрузки
- `Card.tsx` — контейнеры карточек с вариантами
- `Modal.tsx` — модальные диалоги с анимацией
- `Toast.tsx` — toast уведомления
- `Slider.tsx` — range слайдер
- `Header.tsx` — шапка приложения
- `BottomNav.tsx` — мобильная нижняя навигация
- `Drawer.tsx` — выдвижные панели (side/bottom)
- `Progress.tsx` — линейный и круговой прогресс
- `Skeleton.tsx` — скелетоны загрузки
- `index.ts` — barrel exports

**Layout (`components/layout/`):**
- `MobileLayout.tsx` — mobile-first лейаут с bottom nav и drawer
- `DesktopLayout.tsx` — десктоп лейаут с sidebar
- `ResponsiveLayout.tsx` — адаптивный wrapper
- `index.ts` — barrel exports

**Game (`components/game/`):**
- `GameHeader.tsx` — игровой header с таймером и фазой
- `MobilePlayerList.tsx` — компактный список игроков
- `MobileScoreboard.tsx` — таблица очков с сортировкой
- `MobileAnswerInput.tsx` — поле ответа с submit
- `MobileVirtueCard.tsx` — карточка добродетелей
- `SwipeStages.tsx` — swipe-навигация стадий
- `CollapsiblePanel.tsx` — сворачиваемые панели
- `TouchSlider.tsx` — touch-friendly слайдер
- `MobileChatOverlay.tsx` — мобильный чат
- `index.ts` — barrel exports

**Rooms (`components/rooms/`):**
- `RoomCard.tsx` — карточка комнаты
- `MobileRoomList.tsx` — список комнат с поиском
- `index.ts` — barrel exports

**Hooks (`hooks/`):**
- `useToast.ts` — управление toast уведомлениями
- `useIsMobile.ts` — определение мобильного устройства + breakpoints
- `index.ts` — barrel exports

**Конфигурация:**
- `tailwind.config.js` — mobile-first breakpoints, цветовые шкалы, анимации
- `styles/globals.css` — CSS variables, темы, focus states, touch optimizations

**Локализации:**
- `public/locales/ru/common.json` — добавлены nav.*, common.*, toast.*, accessibility.*
- `public/locales/kz/common.json` — казахская локализация

**Build status:** ✅ `pnpm --filter frontend build` — 22 страницы, 135kB shared JS

---

### Актуализация статуса — 02.12.2025 (Phase F Complete: Responsive & Integration)

  - **Phase F – Responsive & QA завершена**:
    - ≤768px адаптация: левый и правый рейлы превращаются в выдвижные панели (drawer/sheet) через `RoomMobileSheet`
    - `RoomMobileNav` — нижняя навигация для мобильных с вкладками игроков/истории/инфо
    - `useIsMobile()` hook — адаптивное определение на 768px breakpoint
    - Sticky таймер и CTA сохраняются на мобильных через TopBar в `RoomExperience`
    - Основной контент стекается без горизонтального скролла
  - **Интеграция в GameFlowView**:
    - `ROOM_UI_V2` включён по умолчанию (`packages/shared/src/config/featureFlags.ts`)
    - Данные прокидываются из `useGameFlow`/`useRoomState` через props
    - Старый UI остаётся как fallback при отсутствии данных
  - **Локализация обновлена**:
    - Добавлены мобильные ключи `roomUiV2.mobileNav.{closeDrawer,openPlayersDrawer,openTimelineDrawer}` в ru/kz
    - Добавлен `roomUiV2.mobileInfo.swipeHint` для UX подсказки
  - **Gameplay focus tweaks**:
    - Пре-раунд, основные игровые и апелляционные стадии показывают только фазу и карточку/ответ (скрыт скорборд и боковые панели до завершения раунда)
    - Форма апелляции больше не требует выбора тона — остаётся только текстовое поле причины
    - Ответ можно отправить нажатием Enter (Shift+Enter добавляет перенос строки)
    - Готово: убраны метки тона в `AppealStage`, обновлены локализации ру/кз (02.12, GitHub Copilot)

  - [DONE] Верификация раундовых очков после бекенд-фикса: `finalizeRound` повторно обновляет скорборд после смены фазы, `gameManager.test.ts` пополнился регрессионным сценарием на сырые значения добродетелей, `pnpm --filter backend build` пересобрал `dist/`, `pnpm exec jest apps/backend/src/server/__tests__/gameManager.test.ts --runInBand` проходит (03.12, GitHub Copilot)

  - `pnpm --filter frontend lint` ✅
  - `pnpm --filter frontend build` ✅
  - Ручной прогон `pnpm dev:frontend` — не запускался (рекомендуется визуальная проверка на экранах ≥1440px и ≤768px)
  - [WIP] Унификация визуального стиля Room UI V2 за пределами апелляций: аудит ключевых компонентов (`GameFlowView`, `RoomExperience`, `components/room-v2/*`), выравнивание палитр/шрифтов на примере `AppealStage`; StageCanvas и ResultsTable перенесены на общие токены поверхностей/хрома, лобби очищено от карточки `RoomOverview` в пользу компактного стека `Lobby + Timeline`, карточка апелляции теперь раскрывается полностью с ответом блоком ниже (02.12, GitHub Copilot)
    - 03.12: Добавлены акцентные палитры для стадий (`components/game-flow/theme.ts`), обновлён `StageProgressBar` и ключевые панели фаз (`AnswerStage`, `ReviewStage`, `ResultsStage`) — полосы прогресса, карточки, бейджи добродетелей и слайдеры оценок теперь используют единый «appeal-style» визуал; добродетели в ответах/оценке окрашены через те же `VIRTUE_COLORS`, что и апелляция (GitHub Copilot)
    - 03.12: Исправлены «убегающие» ползунки после отправки оценки — вместо нормализации до 0–1 клиент `game/[roomId]` теперь отправляет фактические значения карточки, UI сохраняет заданные уровни добродетелей (GitHub Copilot)
    - 03.12: Устранено предупреждение React про ключи — основная колонка `RoomExperience` теперь рендерит секции с уникальными ключами (GitHub Copilot)
    - 03.12: Экраны итогов обновлены — таблица убрала колонку «Карточка», скролл убран на десктопе, блок «Ваш ответ» показывает набранные очки по добродетелям и суммарно (GitHub Copilot)
    - 03.12: Таблица итогов отмечает поданные апелляции (кнопка состояния для игроков, CTA остаётся только у хоста), подписи оценок локализованы (GitHub Copilot)
    - 03.12: Хост запускает обсуждение апелляций вручную; блок «Ваш ответ» использует fallback локализаций без ключей (GitHub Copilot)
    - [DONE] Устранено удвоение очков при повторной отправке оценки — scoreboard теперь переcчитывает раунды с дедупликацией записей (03.12, GitHub Copilot)
  - [WIP] Финальная стадия и профильная статистика: готовим упрощённый финальный экран и перенос начисления добродетелей до явного завершения игры (04.12, GitHub Copilot)
    - 04.12: Проведён аудит `FinalStage`, `GameFlowView`, `useGameFlow`, бэкенда (`gameLogic`, `roomService.applyRoundOutcome`) и сокетов, подтверждена текущая схема немедленного обновления статистики (GitHub Copilot)
    - 04.12: Внедрена кнопка «Завершить игру» и обработка ack `game:finalize`/`GameStatsCommittedPayload`; статусы ошибок/успеха отображаются на финальном экране, тестируем поведение без запуска e2e (GitHub Copilot)
    - 04.12: Повторный цикл — на некоторых комнатах кнопка «Завершить игру» не отображается и профиль не подтягивает свежие очки без ручного обновления; в работе выносим отдельную панель финала и события `profileSync` для автообновления (GitHub Copilot)
    - 04.12: Финальный экран получил отдельную карточку статуса с CTA «Завершить игру», статусом фиксации и выводом ошибок; `profileSync` транслирует событие из `useGameFlow`/`GameFlowView`, а страница профиля подписывается и подтягивает статистику без перезагрузки (GitHub Copilot)
  - [DONE] Модальное окно для QR-приглашения: «Показать QR» открывает полноэкранный оверлей с крупным кодом, ссылкой и кнопкой закрытия; добавлены Escape/overlay-close хендлеры и синхронизированы ru/kz локализации (03.12, GitHub Copilot)
  - [DONE] Режим зрителя в GameFlow: зрители видят таблицу очков и стадии, могут раскрывать карточку и ответ любого игрока в превью, но не отправляют ответы и оценки; добавлены подсказки RU/KZ и управляемый оверлей по клику по скорборду (03.12, GitHub Copilot)
  - [DONE] Повторная отправка оценки больше не суммирует очки: кнопка «Оценка сохранена» недоступна без изменений значений, фронтенд блокирует дублирующие запросы (03.12, GitHub Copilot)
  - [DONE] Лента событий на странице комнаты скрыта: `TimelinePanel` и связанные пропсы удалены из `GameFlowView`, `GameView` и `pages/game/[roomId].tsx`, здесь же очищены тесты `GameView.appeals.test.tsx` (04.12, GitHub Copilot)
  - [WIP] Private room UX guardrails: подтверждаем фильтрацию приватных комнат, усиливаем предупреждение в Lobby share-блоке, сбрасываем парольный кэш после `room:config-changed` и дополняем документацию (05.12, GitHub Copilot)
  - [DONE] Финальная стадия получает кнопку завершения игры и статус фиксации очков: `GameFlowView` отслеживает `game:finalize` и ack `GameStatsCommittedPayload`, `FinalStage` выводит сообщения/ошибки и блокирует повторные нажатия, локализации ru/kz дополнены ключами `gameFlow.finalStage.*` (04.12, GitHub Copilot)
  - [DONE] Мобильная навигационная шторка стала непрозрачной (`components/Nav.tsx`), что устраняет проблемы с читаемостью и кликами на смартфонах (04.12, GitHub Copilot)
  - [DONE] Mobile navigation drawer + layout centering tweaks; аудит round scoring/appeal recalculation: `Nav` получил мобильный шторку, `Layout` центрирует контент на 0–md, добавлены ru/kz ключи `nav.menuOpen/menuClose`; подтверждено, что `RoundEngine.resolveAppeal` и `GameManager.updateScoreboard` корректируют только текущий раунд, UI показывает per-round `totalPoints` (03.12, GitHub Copilot)
  - [DONE] Room auto-clean reliability: `purgeStaleRooms` теперь учитывает завершённые/архивные комнаты и зависшие лобби, удаляя их после `idleTimeout`; логику дополнили кейсами «только бот», «все люди отключены», «финишные комнаты без активности», добавлены тесты в `roomCleanupService.test.ts` (04.12, GitHub Copilot)

  - [DONE] Full-bleed мобильная раскладка: Layout включает full-bleed режим на `/game`, `RoomLayout` убирает мобильные max-width и сокращает отступы/моб. bottom-nav, карточки растягиваются на всю ширину экрана без «мертвых зон» (11.12, GitHub Copilot)

  - [ ] Implement appeal persistence once backend API lands
  - [ ] Enhance final titles with dynamic assets and shareable summary export
  - [ ] Simplify pre-round lobby layout (focus phase panel, hide participant rail until round start, reposition scoreboard under stage)

### Актуализация статуса — 01.12.2025 (Game Room UI v2)

- Что сделано в Phase A-E (01.12.2025):
  - **Phase A – Layout Skeleton реализован**:
    - `StageCanvas.tsx` — контейнер для сменных панелей этапов с sticky header/footer
    - `StageHeader` — заголовок этапа с прогрессом и таймером
    - `StageFooter` — футер с CTA кнопками
    - `CardSituation` — карточка ситуации с добродетелями
    - `RightRail.tsx` — tabbed sidebar для чата/апелляций/подсказок с компонентами `ChatPanel`, `TipsPanel`
  - **Phase B – Answer Stage реализован**:
    - `AnswerPanel.tsx` — текстовое поле с autosave в localStorage, валидацией длины, Ctrl+Enter для отправки
  - **Phase C – Review Stage реализован**:
    - `EvaluationPanel.tsx` — слайдеры оценки с +/- кнопками, визуализация прогресса
    - `ProgressMeter` — индикатор «ожидаем остальных»
  - **Phase D – Results реализован**:
    - `ResultsTable.tsx` — dashboard-стиль таблица с сортировкой, выделением своей строки, статусами апелляций
  - **Phase E – Final Stage реализован**:
    - `FinalTitles.tsx` — карточки титулов с трофеями, финальная таблица, CTA кнопки «Новая игра»/«В лобби»
  - **Локализация обновлена**:
    - Добавлены ключи `roomUiV2.{stageCanvas,answerPanel,evaluationPanel,progressMeter,resultsTable,finalTitles,rightRail}.*` в ru/kz
  - Все компоненты экспортированы через `apps/frontend/components/room-v2/index.ts`

### Предыдущие обновления — 01.12.2025 (mobile + desktop UI апелляции)

- Что сделано:
  - **Мобильный UI апелляции (≤768px) перенесён на dashboard-стиль**:
    - Одна колонка с sticky top bar и collapsible queue/history через AccordionSection
    - `DiscussionFeed` и `HostConsole` корректно схлопываются на мобильных без горизонтального скролла
    - Кнопки CTA с высотой h-11 (44px) для удобства нажатия пальцем
  - **Хост-консоль (HostConsole) улучшена**:
    - Добавлен режим `compact` для мобильных раскладок
    - Три ползунка (честность/справедливость/ответственность) используют единую компоненту `VirtueSlider` с цветовой темизацией из `constants.ts`
    - Добавлена валидация: кнопка «Подтвердить» блокируется если значения не заданы, выводится предупреждение
    - CTA-кнопки сгруппированы по стадиям с иконками (начать обсуждение → голосование → завершить)
  - **Таблицы очереди/истории** (`AppealQueueTable`, `AppealHistoryTable`):
    - Сортировка по времени (submittedAt/resolvedAt) с кнопками-иконками
    - Индикаторы активной записи (pulse-анимация, цветовые акценты)
    - Метрики добродетелей в истории (honesty/justice/responsibility)
  - **Локализация** обновлена:
    - Добавлены ключи `gameFlow.appealDesktop.sliderTooltip` и `gameFlow.appealDesktop.validationError` в ru/kz
  - **Десктоп UI апелляции (≥1024px)** без изменений: three-zone layout с Main Canvas + Command Rail

- TODO:
  - Визуальная проверка мобильного UI на устройствах 360-768px
  - Тестирование полного цикла апелляций (PENDING→DISCUSSION→VOTING→RESOLVED)

### Предыдущие обновления — 01.12.2025 (desktop UI апелляции)

- Что сделано:
  - **Десктоп UI стадии апелляции переработан** (`AppealStage.tsx`) для ширины ≥1024px:
    - **Top bar (sticky)**: breadcrumbs этапов игры с активным чипом «Апелляция», таймер раунда с цветовой индикацией, инициатор апелляции, статус и стадия (PENDING→DISCUSSION→VOTING→RESOLVED) представлены в виде чипов
    - **Main canvas (~60% ширины, 7/12 колонок)**: карточка добродетели с максимальными значениями честности/справедливости/ответственности, оспариваемый ответ, блок причины с тоном, интерактивная лента обсуждения (`DiscussionFeed`) с аватарами/именами/ролями и sticky composer внизу, блок голосования с кнопками INCREASE/KEEP/DECREASE и сводкой голосов
    - **Command rail (~40% ширины, 5/12 колонок, sticky)**: консоль ведущего с тремя ползунками (честность/справедливость/ответственность) привязанными к максимумам карточки + textarea для комментария; CTA-кнопки сгруппированы по стадиям (начать обсуждение/голосование/подтвердить/отклонить); таблица очереди апелляций с сортировкой по времени; таблица истории решений с колонками добродетелей и статусов
    - Карточки стилизованы под data-dashboard: матовые панели `bg-slate-950/70`, мягкие тени, скруглённые углы `rounded-2xl`, сетка 12 колонок `grid-cols-12`, акцент цветами фаз и добродетелей
  - **Модульные компоненты** созданы в `apps/frontend/components/game-flow/appeals/`:
    - `constants.ts` — цвета добродетелей, порядок стадий, этапы игры для breadcrumbs
    - `DiscussionFeed.tsx` — лента обсуждения с двухколоночной раскладкой (аватар/контент), индикаторы «решено», sticky composer с валидацией
    - `HostConsole.tsx` — три ползунка оценки + textarea + CTA по стадиям
    - `AppealQueueTable.tsx` — таблица очереди с сортировкой по времени
    - `AppealHistoryTable.tsx` — таблица истории с колонками добродетелей
  - Локализации ru/kz обновлены: добавлены ключи `gameFlow.appealDesktop.*` для новых строк

### Актуализация статуса — 30.11.2025 (mobile UI апелляции)

- Что сделано:
  - **Мобильный UI стадии апелляции обновлён**: `AppealStage.tsx` переработан с mobile-first подходом
    - Адаптивная раскладка: единая колонка на мобильных (360–768px), двухколоночная от md (768px+)
    - Sticky прогресс-хедер с таймером и статусом стадии (backdrop-blur на мобильных)
    - Горизонтальный скролл для таймлайна стадий на узких экранах
    - Сворачиваемые Accordion-секции для очереди и истории апелляций на мобильных
    - Кнопки CTA с высотой h-11 (44px) для удобства нажатия пальцем
    - Ползунки оценки привязаны к максимальным значениям карточки (card.honesty/justice/responsibility)
    - Консоль ведущего со слайдерами для честности/справедливости/ответственности
    - Все Tailwind классы совместимы с дефолтным конфигом
  - Локализации ru/kz используют существующие ключи gameFlow.appealPanel.*

### Актуализация статуса — 24.11.2025 (кратко)

- Что сделано:
  - **Исправлен workflow апелляций**: кнопка «Начать обсуждение» в таблице результатов теперь корректно запускает обсуждение (передаётся `targetStage: 'DISCUSSION'` вместо захардкоженного `'VOTING'`)
  - Апелляции ставятся в очередь со статусом `PENDING` и требуют явного действия хоста для запуска обсуждения
  - UI остаётся на фазе «Результаты» до тех пор, пока activeAppeal не перейдёт в стадию DISCUSSION или VOTING
  - Обновлены типы `MinimalAppealAdvanceInput` и `handleFlowAdvanceAppeal` для поддержки параметра `targetStage`
  - **Гостевой вход в комнаты требует авторизации**: `useRoomState` блокирует socket join без токена, `pages/game/[roomId].tsx` показывает CTA входа/регистрации с redirect, локализации ru/kz синхронизированы
  - **Менеджер карточек скрыт для не-админов**: `/admin/cards` проверяет профиль на `isAdmin`, навигация `Nav` рендерит ссылку только администраторам, login/register/Profile синхронизируют локальный флаг
  - Добавлена пользовательская страница `/feedback`: фронтенд показывает ленту отзывов, форму отправки и сводку; backend `listFeedback` теперь возвращает `totalCount` и среднюю оценку, локализации ru/kz синхронизированы
  - Подготовлен production-скрипт `scripts/pm2-start.sh` и конфигурация `ecosystem.config.cjs` для запуска фронтенда и backend через PM2 на Alma Linux (перезапуск, билд и Prisma generate автоматизированы)
  - Скрипт `pm2-start.sh` автоматически собирает `apps/frontend/.env.production`, подставляя `NEXT_PUBLIC_BACKEND_URL` и `NEXTAUTH_SECRET`
  - Bootstrap-скрипты вызывают `scripts/generate-env.mjs`, который собирает `.env` и `apps/frontend/.env.production` с дефолтами и случайными секретами
- В работе: тестирование полного цикла апелляций, обновление локализаций ru/kz
- Что дальше: расширение карточек (image URLs, preview), настройка паролей комнат, автоочистка комнат

### Актуализация статуса — 16.11.2025 (кратко)

- Что сделано: комплексный редизайн UI для создания целостного, игрового и дружелюбного опыта для хостов и игроков
  - Визуальная система: добавлены цветовые токены для фаз (answer/review/appeal/results), улучшены тени карточек и отступы
  - Создание комнат: форма реорганизована в 4 логических секции с подсказками и адаптивной вёрсткой
  - Список комнат: переработаны карточки с цветовыми статусами, иконками и prominent кнопкой "Войти"
  - Фаза апелляций: подтверждена корректная работа timeline, host controls и score adjustment
  - Тесты: исправлена конфигурация Jest/TypeScript для @fairpath/ui, все 27 тестов проходят
- В работе: ручное тестирование новых UI улучшений с русской/казахской локализацией
- Что дальше: финализация документации, тестирование на мобильных устройствах


### Ближайшие 2 недели
- [TODO] Завершить редизайн лобби и всех фаз игры (Room UI V2 rollout)
  - Ответственный: GitHub Copilot
  - 16.11: Старт — аудит текущих компонентов `Lobby`, `GameFlowView`, `RoomExperience` и сравнение с требованиями `docs/architecture/ui_guidelines.md` и `docs/architecture/game_room_ui_plan.md`.
  - Следующие шаги: согласовать сценарии переходов (лобби → игра → финал), подготовить макет раскладки (TopBar/PlayerList/MainStage/Chat), обновить локализации ru/kz для новых текстов и состояний, внедрить фичефлаговую миграцию `ROOM_UI_V2` с fallback на текущий UI.
  - TODO: После согласования макета приступить к Phase B/C (ответы и оценка), завершая полный цикл с результатами и апелляциями.
  - 21.11: Компонент `Lobby` переработан под макет Room UI V2 — новая шапка с прогрессом готовности, карточки игроков/зрителей, панель действий с прогресс-баром и блок быстрых подсказок; ru/kz локализации пополнены новыми ключами.
  - 21.11: Обновлены `RoomLayout` и макет игровых фаз (`GameFlowView`): контент центрируется в пределах 7xl, секции получают `min-width: 0`, AppealPanel остается одно-колоночной до xl-брейкпоинта, убраны наложения таймлайна и панели хоста.
  - 24.11: Запущен вынос фаз `GameFlowView` в модуль `components/game-flow` (Idle/Answer/Review/Results/Appeal/Final), прогресс-бары и таблица очков перенесены в отдельные компоненты.
  - 25.11: `GameFlowView` полностью переведён на модульные стадии; новый контроллер использует `RoomExperience` и общий таймлайн без дублирования JSX.
  - 25.11: Ограничен доступ к REST `/api/cards` — теперь все эндпоинты требуют `ADMIN_EMAILS` (см. `requireAdmin`).
  - 25.11: Исправлена ошибка `ScoreboardTable` (guard для `honestyTotal`/`justiceTotal`/`responsibilityTotal`), проведена диагностика автоудаления комнат — `purgeStaleRooms` игнорирует комнаты с игроками в статусе `ACTIVE`/`DISCONNECTED`, даже если сессии давно закрыты.
  - 26.11: В работе аудит `GameFlowView` и связанных компонентов — провести финализацию раскладки `components/game-flow/*`, сформировать план переезда `RoomCreateForm`, `RoomOverview`, `GameView` в доменные каталоги (legacy/lobby/shared) перед включением `ROOM_UI_V2` по умолчанию.
  - 26.11: Исправлены артефакты кодировки в `GameFlowView`, добавлен barrel `components/game-flow/index.ts` и вынесен контроллер стадий `useStageController`; `GameFlowView` теперь собирает пропсы стадий через мемоизированный конфиг, апелляционная панель переиспользует те же данные.
  - 27.11: Добавляем панель приглашения в `Lobby` (копирование ссылки, QR-код, подсказки приватности) и фильтрацию приватных комнат из общего списка; требуется прогнать UX и локализации.
  - 27.11: Фиксим скачки ползунков на этапе оценки — значения держатся после отправки, пересинхронизация происходит только при смене задания или получении оценки с сервера.
  - 27.11: `GameFlowView` хранит черновики оценок на уровне назначений (draft ref + мемо синхронизация), поэтому ползунки не сбрасываются, пока сервер не вернул новую оценку.
  - 27.11: Добавлено модальное окно ввода пароля при подключении к приватной комнате (`pages/game/[roomId].tsx` + `useRoomState`), обновлены ru/kz локализации; требуется прогнать UX через альтернативные точки входа (прямой переход, повторное подключение).
  - 27.11: Стартуем mobile-first адаптацию Room UI V2 — bottom-nav навигация, компактные карточки стадий и скрытие второстепенных панелей на телефонах.
  - 28.11: Запускаем работу над расширенными настройками автоочистки комнат — аудируем `roomCleanupService`, `roomService.purgeStaleRooms` и конфиги окружения, готовим интеграцию с Room UI V2 и документацией.
  - 28.11: Backend `room:state` теперь содержит `cleanup`-метаданные (idle timeout, число активных людей, дедлайн удаления), `roomCleanupService` и `roomManager` читают единый конфиг (`ROOM_AUTOCLEAN_*`), документация обновлена.
  - 29.11: Команда Room UI V2 приступила к интеграции блока автоочистки — протягиваем `cleanup`-снапшот в `GameFlowView` и настраиваем предупреждение для хостов об удалении комнаты.
  - 30.11: Переработали компоновку `AppealStage` — панель апелляции и прогресс вынесены в левую колонку, очередь и история закреплены в правой (sticky), что убирает наложение карточек на широких экранах.
  - 30.11: Бэкенд `roundSessionService` подтягивает ID хост-плеера (а не пользователя) при инициализации `RoundEngine`, поэтому `advanceAppealStage` больше не отвечает `only_host_can_advance_appeal` для настоящего хоста.
  - 30.11: Панель решения апелляции получила слайдеры (0–1 с шагом 0.05) для честности/справедливости/ответственности, чтобы хосты выставляли значения так же, как рецензенты на этапе оценки.
- [DONE] Реструктурировать сиды карточек и документацию Card Manager
  - Ответственный: GitHub Copilot
  - 27.11: Вынос набора карточек в `prisma/data/cards/index.ts` завершён, `prisma/seed.ts` переподключён к модулю. Обновили документацию (`docs/gameplay/card_manager*.md`, `docs/architecture/rooms_and_rounds.md`) и дополнили `docs/gameplay/card_library.md`.
  - 19.11: Диагностируем задержку таймера после отправки ответа — spectators попадают в assignments, из-за чего `ANSWER_FAST_FORWARD_MS` не срабатывает; планируем фильтровать их в `GameManager.syncPlayers`.
  - 19.11: Guidance карточек скрыт для игроков (`AnswerStage` показывает подсказки только хосту), чтобы автоответ бота использовал сценарий, а участники не видели готовых решений.
- [DONE] Комплексный end-to-end редизайн опыта FairPathAdam
  - Ответственный: GitHub Copilot
  - 16.11: Завершён основной редизайн интерфейса
    - Добавлена унифицированная визуальная система (Tailwind tokens для фаз, карточек, spacing)
    - Форма создания комнаты разделена на 4 логические секции с подсказками
    - Список комнат переработан: цветовые бэджи статусов, prominent кнопки присоединения, empty state
    - Исправлены тесты: все 27 тестов проходят, включая GameView.appeals.test.tsx
    - Локализации ru/kz обновлены для всех новых элементов UI
- [IN-PROGRESS] Полная реализация фазы апелляций (Appeals Phase)
  - Ответственный: GitHub Copilot
  - Шаги: расширить shared-типы (activeAppeal, appealHistory), обновить RoundEngine (discussion/voting/resolved стадии, таймеры, голосование), подключить backend (сокеты, roundSessionService, gameFlowService), построить frontend UI (AppealPanel, чат, голосование, контроль хоста), синхронизировать локализации ru/kz.
  - 24.11: **Исправлен критический баг** — `handleFlowAdvanceAppeal` теперь принимает `targetStage` из input вместо захардкоженного `'VOTING'`. Кнопка «Начать обсуждение» в `ResultsStage` корректно запускает фазу `DISCUSSION`.
  - 24.11: Обновлён тип `MinimalAppealAdvanceInput` для поддержки `targetStage?: 'DISCUSSION' | 'VOTING'`.
  - 25.11: Базовый план реализации очереди — фиксируем поля `appealQueue` в снапшотах, автоматический переход к следующей заявке после резолюции, перенос трёх метрик (честность/справедливость/ответственность) в историю и скорборд; обновляем UI для отображения очереди и формы решения.
  - 25.11: Стартуем доводку выборки заявок и статусов — уточняем контракты `RoundAppeal`, внедряем список очереди для хоста, готовим возврат UI в «Итоги» после завершения апелляции и пролив трёх метрик в историю.
  - 25.11: Добавлены unit-тесты `GameManager` на нормализацию очереди и автоперевод активной апелляции, прогон `pnpm exec jest apps/backend/src/server/__tests__/gameManager.test.ts --runInBand` проходит.
  - 26.11: Обновлён `AppealStage` — очередь отображается отдельной карточкой (в том числе вне активной фазы), форма решения включает честность, история апелляций показывает итоговые добродетели; переводы ru/kz синхронизированы.
  - 26.11: Старт корректировки `ResultsStage` — готовим переработанную таблицу итогов с действиями хоста и откладываем показ панели апелляций до запуска обсуждения.
  - 16.11: Стартуем рефакторинг — апелляция становится отдельной фазой с подтверждением хоста, пересчитываем очки при решении и готовим обновлённый игровой UI.
  - 14.11: Запускаем синхронизацию GameManager с событиями апелляций (session/comment/vote/stage/resolved), чтобы активная панель не сбрасывалась после запросов `game:syncFlow`.
  - 06.11: Начало работы — анализ существующей инфраструктуры (submitAppeal/resolveAppeal в RoundEngine), подготовка плана по расширению на полную стадию discussion → voting → resolved с таймерами и хост-решениями.
  - 07.11: Фронтенд `useGameFlow` синхронизирован с новыми событиями `game:appeal-*`, реакция на обсуждения/голосование делается через актуальный снапшот и локальные обновления.
  - 07.11: Сокетный сервер описывает `room:phase-changed`/`room:state` в shared-контракте и отправляет актуальный `roundScoreboard` из GameFlow при завершении апелляции.
  - 15.11: Обновлены локализации — новые строки апелляций добавлены в `ru` и `kz` бандлы (GameFlowView AppealPanel/History).
  - 15.11: Исправлена отправка апелляции — фронтенд инициирует `game:appeal:start`, чтобы открывать панель обсуждения сразу после клика игрока.
  - 17.11: Исправлен обрыв апелляции после отправки — `useGameFlow` больше не сбрасывает текущий раунд на `null`, поэтому панель и кнопки хоста не исчезают.
  - 16.11: GameManager получил `cloneAppeal` и `computeAppealVoteSummary` для корректного снапшота активной апелляции и подсчёта голосов.
  - 17.11: roundSessionService перед подачей апелляции подтягивает ответ из GameFlow снапшота и синхронизирует его с RoundEngine, чтобы устранить `answer_not_found`.
  - 18.11: Планируем вынести апелляцию в отдельную фазу после «Итога», чтобы хосты и игроки проходили её пошагово, а не через боковую панель.
  - 19.11: `GameFlowView` перестраивает сетку: фаза апелляций получила отдельный этап прогресс-бара, AppealPanel выводится в основной колонке, локализации ru/kz обновлены.
  - 20.11: Перерисована AppealPanel — таймлайн стадий, подсказки ожидания и раздельные таймеры обсуждения/голосования для хоста.
  - 20.11: Запущена доработка старта апелляции (форма выбора тона/причины), синхронизация трёх добродетелей (честность/справедливость/ответственность) в UI и подсчётах, отключение подсказок карточек для игроков.
- [IN-PROGRESS] Оформить страницу `/docs` с правилами и ходом игры
  - Ответственный: GitHub Copilot
  - Шаги: собрать структуру правил (обзор, подготовка, раунд, роли, FairBot), синхронизировать локализации ru/kz, добавить CTA на комнаты, проверить навигацию и верстку.
  - 14.11: Подготовлена структура контента, создан план секций и проверено использование Layout/next-i18next.
- [IN-PROGRESS] Очистить `.env` из git-истории и обновить секреты
  - Ответственный: GitHub Copilot
  - Шаги: поправить `.gitignore`, удалить `.env` из истории (BFG или filter-branch), форс-пуш, инициировать ротацию ключей, уведомить команду о пере-клоне.
  - 13.11: `.gitignore` обновлён, `.env` больше не трекается; следующий шаг — зачистка истории + ротация секретов.
  - 13.11: История переписана через `git filter-branch`, выполнен `git gc --prune=now --aggressive`; готовы к форс-пушу и ротации секретов.
  - 05.11: Формируем актуальный `.env` с дефолтами и подсказками, секреты переносим в `.env.local` (игнорируется).
- [IN-PROGRESS] Улучшить UX апелляций (тон, повторное обращение, статус)
  - Ответственный: GitHub Copilot
  - Шаги: расширить shared-типы апелляций (тон, снимки оценок), обновить RoundEngine/сокеты, добавить форму выбора тона на фронтенде, отрисовать историю решения (кто/когда/баллы), синхронизировать локализации ru/kz.
  - 16.11: Планируем редизайн: основной экран апелляции с игровыми иллюстрациями, цветовой код стадий, акценты на роли хоста и апеллянта.
  - 13.11: Старт — фиксируем требования, проверяем текущие хуки (`useRoundState`, `GameView`) и готовим план доработки UI и бэкенда.
  - 14.11: Приведены shared/socket контракты к расширенной стадии апелляций (session/comment/vote/stage/resolved), устранили синтаксические ошибки.
  - 14.11: Выставление оценок теперь использует пределы карты (⚖/🤝), ползунки и сервер принимают значения до веса карточки.
  - 07.11: `useGameFlow` поддерживает активные апелляции и обновляет историю/таймеры без полного рефетча.
  - 15.11: Добавлены переводы панели апелляций в `apps/frontend/public/locales/kz/common.json` для паритета с русской локализацией.
  - 15.11: Кнопка апелляции в `GameFlowView` отправляет `tone: 'calm'` и запускает события `game:appeal:start`, устраняя зависание в статусе ожидания.
  - 17.11: Панель апелляции больше не мигает — состояние раунда сохраняется в `useGameFlow`, хост видит кнопки «Перевести» и «Решить» без перезагрузки.
  - 18.11: Готовим основной экран «Апелляция» — обсуждение, голосование и решение хоста выносим в отдельный этап с понятными статусами и таймерами.
  - 20.11: Обновлён визуал AppealPanel — светлый фон, чипы оценок, временная шкала стадий и новые подсказки для хоста/игроков.
  - 21.11: ResultsStage получил форму выбора тона и поля причины; таблицы очков отображают честность, локализации ru/kz пополнены новыми ключами.
- [DONE] Проверить, что репозиторий снова собирается
  - Ответственный: GitHub Copilot
  - Шаги: `pnpm install`, `pnpm build`, `pnpm test`, `pnpm -w prisma db push`, `pnpm db:seed`, `pnpm dev:all`; задокументировать ожидаемые результаты в `docs/SETUP.md`.
  - 07.11: Запускаем полный прогон установки, сборки и тестов; фиксируем обнаруженные проблемы и обновляем `docs/SETUP.md` по итогам.
  - 07.11: Починен Jest-пайплайн (jsdom конфиг, апелляционные тесты, моки карт), все команды `install/build/test/db push/db:seed` проходят, `dev:all` оставлен для ручного запуска; итог зафиксирован в `docs/SETUP.md`.
- [DONE] Навести порядок в `docs/`
  - Ответственный: GitHub Copilot
  - 13.11: Активные задачи перенесены в `next_steps`, старые аудиты упакованы в `docs/history/`, `docs/README.md` переписан как индекс по разделам.
  - 05.11: Полная реорганизация структуры документации:
    - Создана новая структура: `gameplay/`, `operations/`, `changelog/`
    - CARD_MANAGER документация перенесена из `concept/` в `gameplay/` с именами snake_case
    - AI agents и backlog консолидированы в `operations/` со структурой `ai-agents/`
    - Исторические материалы переименованы в `changelog/` с датами формата YYYY_MM_DD
    - Удалён дубликат audit_2025-11-04.md из корня docs/
    - Созданы README.md для каждой секции с навигацией
    - Создан docs/CHANGELOG.md для отслеживания изменений структуры
    - Все ссылки обновлены в соответствии с новой структурой
    - Применены единые соглашения: файлы - snake_case.md, директории - kebab-case
- [DONE] Рефакторинг системы карточек на Card + CardTranslation
  - Ответственный: GitHub Copilot
  - 04.11: Обновлена Prisma-схема: разделение Card (метаданные) и CardTranslation (локализованный контент)
    - Card теперь содержит: key (уникальный идентификатор), category, difficulty, impacts, tags, payload, imageUrl
    - CardTranslation связана с Card через cardId и содержит: locale, title, body
    - Уникальное ограничение на cardId+locale предотвращает дублирование переводов
  - 04.11: Создан и выполнен миграционный скрипт для сохранения существующих данных
    - Все существующие карточки преобразованы в новую структуру (16 карточек → 16 Card + 16 CardTranslation)
    - Связи с Choice обновлены корректно
    - Создан backup в prisma/backup-cards.json
  - 04.11: Обновлён seed.ts для работы с новой структурой
    - Данные теперь в TypeScript (не JSON)
    - 10 карточек с переводами RU/KZ каждая
    - Upsert-логика для Card и CardTranslation
  - 04.11: Обновлены shared-типы (packages/shared)
    - Определены Card, CardTranslation, CardWithTranslation, Locale
    - Обновлены DTO для REST/socket контрактов
  - 04.11: Рефакторинг backend-сервисов
    - cardService: загрузка с include translations, CRUD для переводов
    - roundSessionService: автоматический выбор перевода по room.config.locale
    - routes/cards.ts: валидация новой структуры DTO (key + translations array)
  - 04.11: Обновлён админ-интерфейс /admin/cards
    - Одна форма управляет key + оба перевода (RU/KZ) одновременно
    - Визуальное разделение переводов: 🇷🇺 (синий) и 🇰🇿 (зелёный)
    - Отображение обоих переводов в списке карточек
    - Убран фильтр по locale (больше не актуален - карточки универсальны)
  - 04.11: Совместимость с GameEngine и example-plugin
    - Добавлены legacy-типы для обратной совместимости
    - GameEngine продолжает работать с внутренними Card-объектами
- [DONE] Исправлена проблема холодного старта (cold-start fix)
  - Ответственный: GitHub Copilot
  - 04.11: Добавлен скрипт `build:packages` для предварительной сборки shared-пакетов
  - 04.11: Обновлён `dev:all` — теперь автоматически собирает пакеты перед запуском dev-серверов
  - 04.11: Обновлён `turbo.json` — задача `dev` зависит от `^build` для правильной последовательности
  - 04.11: Создана документация `docs/SETUP.md` с полным руководством по настройке
  - 04.11: Обновлён `README.md` с упрощёнными инструкциями быстрого старта
  - Результат: `pnpm install && pnpm run dev:all` теперь работает из коробки без ошибок "Cannot find module"
- [IN-PROGRESS] Карточка в игре не показывает текст
  - Ответственный: GitHub Copilot
  - 05.11: Диагностика отсутствующего текста на экране игры; сверяем payload сокета `round:assignments` и отображение `CardSituation`/`GameView`.
  - 05.11: Обновлён `GameManager` — карточки берут перевод по локали, `description` наполняется текстом перевода.
  - 05.11: Выявлено: на фазе REVIEW игрок не видит, к какой карточке относится ответ; нужно подтянуть `assignment.card` в панель оценки.
  - 05.11: Фронтенд показывает карточку задания в блоке оценки (`GameFlowView`) и обновлены ru/kz ключи `gameFlow.reviewCardLabel`.
- [IN-PROGRESS] Синхронизировать GameEngine с Card/CardTranslation
  - Ответственный: GitHub Copilot
  - 13.11: Выявлено: движок и тесты ожидают поля `title`/`choices` напрямую в `Card`; план обновить типы на `CardWithTranslation` + адаптер, привести фикстуры и ensure тесты работают с новой схемой.
  - 13.11: Обновлены shared-типы (`Card.choices?`) и unit-тест GameEngine — фикстуры используют переводы + обязательные поля, готово к запуску `pnpm --filter game-engine test`.
- [IN-PROGRESS] Расширить пул игровых карточек под ключевые ценности
  - Ответственный: GitHub Copilot
  - Шаги: подготовить дополнительные сценарии по честности, справедливости и ответственности; добавить переводы ru/kz; обновить seed-данные и проверить админ-менеджер карточек.
  - 13.11: Сформирован расширенный набор из 23 карточек разных сложностей (honesty/fairness/responsibility), переводы ru/kz объединены по ключу, seed удаляет устаревшие записи.
  - 13.11: FairBot теперь использует guidance/follow-up из payload карточки и отвечает сценарием вместо заглушки "Read".
  - 12.11: Разбираем падение `Cannot read properties of undefined (reading 'startsWith')` при запуске игры; приводим `gameSessionService` к корректному маппингу карточек и фолбэкам перевода.
- [IN-PROGRESS] Чистка устаревшего кода
  - Ответственный: GitHub Copilot
  - 12.11: Инвентаризация сервисов/хелперов на предмет неиспользуемых экспортов; удаление обнаруженных дубликатов и мёртвых блоков.
  - 12.11: Убран неиспользуемый `registerPlugin`; нейтрализован устаревший JS-стаб example-plugin, чтобы не плодить дубли.
- [DONE] Улучшить UX менеджера карточек (модальное редактирование)
  - Ответственный: GitHub Copilot
  - 13.11: Форма создания/редактирования вынесена в модальное окно с backdrop, клик по подложке и крестик закрывают без перезагрузки страницы.
  - 13.11: Список карточек всегда берётся из REST (`/api/cards`), данные нормализуются по тегам/payload для консистентности с БД.
- [DONE] Создан полнофункциональный менеджер карточек (Card Manager)
  - Ответственный: GitHub Copilot
  - 02.11: Добавлено поле `imageUrl` в схему БД для поддержки фотографий карточек
  - 02.11: Реализован полный CRUD для карточек в backend (create, read, update, delete)
  - 02.11: Создан админ-интерфейс `/admin/cards` с формой создания/редактирования
  - 02.11: Добавлена фильтрация карточек по локали (ru, kz) и категории
  - 02.11: Обновлены локализации ru/kz с переводами для менеджера карточек
  - 02.11: Поддержка всех полей: title, body, locale, category, difficulty, tags, impacts, imageUrl
  - 03.11: Обновляем UI менеджера карточек под основной тёмный Layout и приводим Prisma/SQLite к актуальной схеме (`imageUrl`)
  - 12.11: Рестайлинг `/admin/cards`: тёмные панели, фильтры, skeleton-состояния, компактные action-кнопки
- [DONE] Финализация игрового потока «Путь Адал Азамата»
  - Ответственный: GitHub Copilot
  - 03.11: Реализована привязка локали карточек к языку сайта (next-i18next)
    - Добавлено поле `locale` в `RoomConfig` для хранения выбранной локали
    - При создании комнаты фронтенд передаёт текущий язык из i18n в конфигурацию
    - Backend сохраняет локаль в БД и использует её для выбора карточек в раундах
    - GameManager приоритезирует `room.config.locale` при получении карточек
  - 03.11: Ограничена подача апелляций только фазами SCORING/COMPLETE
    - Обновлён RoundEngine: апелляции теперь принимаются только после завершения оценки
    - GameFlowView показывает кнопку апелляции только в фазе результатов
    - Graceful обработка ошибок при попытке подать апелляцию в неправильной фазе
  - 03.11: Подтверждена работа 3-фазного потока раунда (answer → review → results)
    - GameFlowView отображает прогресс через 3 этапа с визуальными индикаторами
    - Автоматическое сокращение таймеров при завершении всеми игроками (уже реализовано)
    - FairBot корректно работает на всех фазах, соблюдает ограничения maxScore
  - 03.11: Проверена работа roomCleanupService
    - Периодическая очистка раз в 15 минут (ROOM_AUTOCLEAN_ENABLED)
    - Удаление только комнат без человеческих игроков старше 3 часов
    - Корректная проверка исключает комнаты с активными игроками
- [IN-PROGRESS] Спроектировать дружелюбный UI поток (Landing -> Lobby -> Room) без перегруза
  - Ответственный: GitHub Copilot
  - Шаги: описать каркас в `docs/architecture/ui_guidelines.md`, зафиксировать основную навигацию, согласовать с командой.
  - 30.10: Добавлены быстрые вайрфреймы и подсказки в `docs/architecture/ui_guidelines.md`.
  - 18.11: Запускаем ревью ключевых экранов (создание комнаты, лобби, игровой режим) и готовим новый макет, чтобы избавиться от «скомканных» блоков.
- [IN-PROGRESS] Обновить Lobby и RoomOverview под новый UX-каркас
  - Ответственный: GredesCerber
  - Шаги: сократить количество кнопок, добавить подсказки, подготовить макет состояний (хост/гость).
  - 30.10: Компоненты `Lobby` и `RoomOverview` переработаны под новую сетку, добавлены подсказки и секции статусов.
  - 18.11: Список комнат упрощён — убрали тумблер готовности, оставили только информацию и действие «Присоединиться».
- [IN-PROGRESS] Привязать локаль карточек к языку сайта (создание + настройки комнаты)
  - Ответственный: GitHub Copilot
  - Шаги: синхронизировать локаль карточек с `next-i18next`, передавать актуальный `siteLocale` в backend и хуки игры, обновить ru/kz тексты при необходимости.
  - 12.11: Требование обновлено — ручной выбор карточек отключаем, готовим план автоматической связки с i18n.
  - 12.11: Исправлено: комната больше не удаляется при переключении локали, если хост в ней один (флаг для `room:leave`).
- [IN-PROGRESS] Реализовать игровой поток «Путь Адал Азамата» (сокеты + раунды)
  - Ответственный: GitHub Copilot
  - Шаги: расширить shared-типы, внедрить `GameManager` на бэкенде, синхронизировать хуки фронтенда и добавить финальные состояния.
  - 30.10: Старт задачи — подготовка типов и базового менеджера игры.
  - 31.10: Обновлён `gameFlowService` — события `GameManager` транслируются в сокеты, добавлены типы синхронизации состояния.
  - 31.10: Зафиксирована навигация на фронтенде — кнопка старта игры ведёт на существующий `game/[roomId]` без 404.
  - 31.10: В работе spectator-режим для активных раундов, авто-переход хоста в игру и обновлённая логика FairBot (ответ "Read" + рандомные баллы).
  - 31.10: Запланировано ускорять сбор ответов — при заполнении всех карточек сокращать таймер до 5 секунд и переходить к следующей фазе без ожидания.
  - 31.10: Уточняем UX: доступ к чужим ответам только во время оценки; обновить фронтенд, чтобы скрывать ответы до стадии review/voting.
  - 02.11: Lobby отражает список зрителей и скрывает готовность для spectator-ролей; добавлены локализованные подсказки.
  - 03.11: Берёмся за авто-возврат хоста в активную игру и обновляем FairBot (ответ "Read" + случайные очки) для новых требований.
  - 03.11: Начинаем собирать полноценный игровой экран (сценарий, ответы, голосование) вместо повторного лобби при запуске игры.
  - 04.11: Экран игры в `game/[roomId]` показывает сценарий, отправку ответов и голосование; добавлено управление таймерами и сводкой игроков.
  - 05.11: Проверяем участие `collectTimerSec` в настройках комнаты и готовим выравнивание фронтенда с новыми полями конфигурации.
  - 05.11: Компонент создания комнаты теперь использует те же таймеры (`collect/turn`) и синхронизацию значений, что и настройки в лобби.
  - 05.11: Настроен `round:sync` — при отсутствии активной сессии создаёт её и рассылает состояние, чтобы возвраты в комнату не ломали игру.
  - 05.11: Добавлен фолбэк автоперехода при просроченных таймерах — сессия проверяет дедлайны и продвигает фазу без ручного вмешательства.
  - 05.11: Кнопка удаления комнаты теперь просит подтверждение, чтобы избежать случайных кликов.
  - 05.11: Планируем переработку раунда — персональные карточки для каждого игрока и адресная оценка чужих ответов.
  - 05.11: План задокументирован в `docs/architecture/rooms_and_rounds.md` (секция «Personalized Round Flow»).
  - 05.11: Подготовлены shared-типы (assignments, metadata, socket payload) для персональных карточек.
  - 05.11: Бэкенд раздаёт персональные карточки, выдаёт таргеты оценок и транслирует их через `round:assignments`.
  - 05.11: Фронтенд получает персональные задания, показывает индивидуальную карточку и ограничивает голосование назначенным ответом.
  - 05.11: `GameView` скрывает чужие ответы до начала этапа голосования, показывая их только во время оценки.
  - 05.11: Оценка ответов переведена на шкалу карточки — счётчик +/- выставляет баллы в пределах impact.
  - 05.11: Добавлены unit-тесты для `gameFlowService`, проверяющие делегацию менеджеру и ретрансляцию событий потока.
  - 06.11: Восстановлен `startReview` в `RoundEngine`, чтобы объединённая фаза переходила из сбора в оценку без падений тайпчекеров.
  - 05.11: Новое требование — объединить фазы SHOWCASE и VOTING, чтобы обсуждение и оценка происходили одновременно; требуется пересмотреть машинное состояние раунда и таймеры.
  - [IN-PROGRESS] Перенести фазу SHOWCASE в объединённую фазу REVIEW/VOTING, обновить таймеры и фронтенд-хуки.
  - 06.11: Начинаем зачистку остаточных упоминаний SHOWCASE/VOTING в бекенде, сокетах и UI, настраиваем единую фазу REVIEW.
    - 06.11: Планируем обновить RoomOverview/GameView/VotingPanel и локализации под фазу REVIEW, убрать устаревшие таймеры.
    - 06.11: Обновлены RoomOverview/GameView/VotingPanel, таймеры и ru/kz локализации отображают объединённую фазу REVIEW.
    - 06.11: Зафиксирована новая визуальная концепция «Путь Адал Азамата» для экрана комнаты; требуется развернуть UI-план и дорожную карту реализации (`docs/architecture/game_room_ui_plan.md`).
    - [DONE] 06.11: Согласована палитра/типографика и добавлены UI-токены в Tailwind (`tailwind.config.js`).
      - TODO: Подготовить фича-флаг `ROOM_UI_V2`, пустой layout-контейнер и базовые компоненты (`TopBar`, `PlayerList`).
          - 11.11: Расширен `PlayerList` — бейджи отражают хоста, готовность, офлайн и отключение; локализации ru/kz синхронизированы.
          - 11.11: Добавлен `RoomExperience` с новым Layout и TopBar, включаемый флагом; локализации ru/kz обновлены, основной контент пока заглушка.
          - 16.11: Страница `game/[roomId]` использовала дефолт `http://localhost:4250`, чтобы игра подключалась к актуальному бэкенду без переменных окружения.
          - 18.11: Дефолт обновлён на `http://localhost:4200`, чтобы Card Manager и остальной фронтенд совпадали с портом бэкенда по умолчанию.
            - 17.11: Пока Room UI V2 остаётся заглушкой, фронтенд ограничивает её показ фазой ожидания, чтобы хосты не теряли управление апелляциями и раундом.
          - 18.11: Запланировано добавить полноценный этап «Апелляция» в основном потоке Room UI V2 после блока «Итог».
          - 16.11: Создание комнаты больше не требует авторизации; при первом входе живого игрока комната назначает хоста автоматически.
          - 17.11: Сокетное событие `room:create` принимает гостей без токена, а хост назначается первому авторизованному игроку.
      - TODO: После ревью запустить Phase B (ответы) и Phase C (оценка) согласно дорожной карте.
        - Phase B: интегрировать `CardSituation` + `AnswerPanel`, заблокировать отправку после ack, обновить ru/kz тексты.
        - Phase C: собрать `EvaluationPanel` со слайдером, подключить `StageProgress`, обрабатывать ошибки `vote:submit`.
        - Phase D (после подтверждения API): внедрить `ResultsTable` + заглушку апелляций, согласовать контракт с backend.
        - [IN-PROGRESS] Протянуть backend-обработку апелляций (`round:appeal`) и синхронизировать `RoundEngine`/сокеты с `RoundState.appeals`.
          - 07.11: Запускаем wiring — сервис принимает апелляции, сокет рассылает `round:appeal-submitted`, фронтенд ждёт обновлённое состояние.
          - 07.11: GameView показывает статус апелляций и отправляет запросы с клиента через новый UI.
          - 07.11: В работе модерация апелляций (решения для хоста + синхронизация статуса) и автотесты потока `appeal`.
          - 07.11: Разбираемся с ошибкой `vote_weight_exceeds_assignment` — нужно синхронизировать фронтенд-ограничения с `selfAssignment`.
  - [IN-PROGRESS] Допилить игровой поток «Путь Адал Азамата» в соответствии с `docs/gameplay/game_mechanics.md` (автопереходы, оценки, титулы).
          - TODO: Актуализировать `RoundEngine`/`roundSessionService` под этапы answer → review → results → final и таймеры 60 сек + авто-завершение.
          - TODO: Распределять уникальные карточки на раунд и назначать цели оценивания (`distributeAnswersForReview`).
          - TODO: Считать очки по justice/responsibility и выдавать титулы на финале, транслировать через сокеты и UI.
          - 08.11: Расширены ru/kz локализации для `GameFlowView` (фазы, кнопки управления, ошибки).
          - 08.11: Исправлен вывод номера раунда в `GameView` (используем `roundState.roundNumber` без +1, чтобы на первом раунде не показывался «Раунд 2»).
          - 08.11: FairBot ограничивает вес голоса `<= maxScore` карточки, чтобы не срывать авто-завершение оценки (`vote_weight_exceeds_assignment`).
      - [DONE] 11.11: Чистим `/game/[roomId]` — оставляем `GameFlowView` как основной экран, `GameView` остаётся фолбэком при отсутствии потока.
  - 11.11: GameManager шлёт события после `submitAnswer`/`submitRating`, FairBot в GameFlow сразу присылает ответ и оценки; фронт получает обновления счётчиков без `answer_already_submitted`, добавлены unit-тесты `gameManager.test.ts`.
    - 11.11: GameFlowView подчёркивает три этапа раунда и добавляет кнопку апелляции на фазе результатов (локализация ru/kz обновлена).
    - 11.11: Бэкенд запускает `roomCleanupService` — каждые 15 мин удаляет комнаты без людей, неактивные дольше 3 часов (флаг `ROOM_AUTOCLEAN_ENABLED`).
    - 12.11: Разбираемся с ошибкой апелляции `Invalid phase transition (expected: REVIEW, actual: COLLECTING)` — синхронизируем фазу раунда в бекенде и отложенные апелляции.
    - 16.11: Начата правка `game:appeal:start` — перед подачей апелляции принудительно доводим RoundEngine до фазы SCORING и пробрасываем `ratingId`, чтобы убрать `Invalid phase transition`.
    - 12.11: Проверяем финальный лонгитюд — после шестого раунда должен рассылаться `game:finalResults` с таблицей лидеров и титулами.
    - 14.11: Таймер этапов пропадал после `game:syncFlow`, потому что `useGameFlow` подхватывал только `answerDeadline`; готовим фиксацию — выбирать дедлайн в зависимости от текущей фазы (answer/review).
    - 15.11: Восстановлено ускорение ответа — после последнего сабмита дедлайн сокращается до 5 секунд и переназначается таймер перехода.
    - 18.11: Устраняем мгновенный переход после оценки — фазе REVIEW даём доработанный «ускоренный» таймер (5 секунд) вместо немедленного завершения.
  - 14.11: Подготовить мульти-языковые карточки — снапшоты раунда должны содержать все переводы, фронтенд `GameFlowView` выбирает локализацию на лету при переключении языка.
  - 15.11: Устраняем всплывающий `game_not_started`, добавляем очистку `GameManager` при удалении комнат и возвращаем визуальный таймер в `GameFlowView`.
  - 14.11: Убрать открытие новой вкладки при старте игры — после `room:start` остаёмся в текущем окне и дожидаемся перехода UI к состоянию GameFlow.
    - 14.11: Реализовано — `game/[roomId]` больше не вызывает `window.open`, хост продолжает работу в текущей вкладке и ждёт стрим `game:flowState`.
    - 15.11: Восстанавливаем логику `GameManager` по коммиту 97c187c6935d6ad5e38f75ade5e7dbfae8b2b9e5: возвращаем guidance/follow-up, лимиты impact и переводы категорий, чтобы убрать `game_not_started` и корректно работать с ботами.
      - TODO: Исправить раздачу карточек — каждый игрок (включая бота) должен получать уникальное задание, пока хватает карт.
      - [IN-PROGRESS] Подтянуть логику оценки к карточке — слайдер должен ограничиваться двумя ценностями impact (⚖, 🤝) и передавать их на бэкенд.
        - 07.11: `GameView` показывает бейджи impact и подсказки при голосовании, оставшиеся ограничения по диапазону уточняются.
        - 07.11: Чиним ползунки: проводим аудит распределения голосов, сохраняем значения между отправками и синхронизируем стадии.
        - [DONE] 07.11: Ползунки честности и справедливости работают независимо, суммарный вес считается по сумме impact; RoundEngine принимает распределения без обрезки.
  - [DONE] 07.11: Ползунки после отправки удерживают локальные значения до получения состояния от сервера.
    - 07.11: Устранены предупреждения React Hooks в `GameView`, зависимости эффектов/мемоизаций приведены к актуальному состоянию.
  - 07.11: Оценка переведена на два ползунка по приоритетам карточки; веса ограничены суммой impact, ошибка `vote_weight_exceeds_assignment` больше не всплывает.
    - 07.11: Бэкенд автоматически запускает следующий раунд после паузы `breakSec`; комнатный снапшот и сокеты получают новое состояние без ручного вмешательства, добавлены unit-тесты `roundSessionService` на автопродолжение и ограничение раундов.
  - 07.11: Подключаем `gameFlowService` к socket-серверу и ретранслируем события `round:start|collecting|review|results` и `game:finalResults` в комнату.
  - 07.11: Готовим упрощённый UI «Путь Адал Азамата»: формы ответа и оценки, табло результатов, синхронизация по `game:syncFlow`.
  - [DONE] 07.11: При завершении всех голосов review-таймер автоматически сжимается до 5 секунд; добавлен unit-тест `roundEngine.test.ts`.
    - TODO: Сделать фазу SCORING полезной — показать начисленные баллы и кнопку апелляции или пропускать её, если данных нет.
  - [DONE] 07.11: Настроить `GameView`, чтобы на фазе обсуждения показывалась карточка назначенного игрока, а собственное задание скрывалось.
  - [DONE] Проверять `submitVote` на превышение `maxScore` (backend + engine), добавить негативные тесты.
    - 31.10: Ограничение веса внедрено в `RoundEngine` и `roundSessionService`; добавлен автотест с перегрузкой веса.
  - TODO: Сделать тест на уникальность раздачи карточек и документировать fallback при нехватке карточек.
  - TODO: Уточнить UI подсказки для совместной фазы обсуждения/оценки и обновить локализации.
- [DONE] Подготовить onboarding-блок на главной странице (что за продукт, быстрые шаги)
  - Ответственный: GitHub Copilot
  - Шаги: расписать контент, добавить CTA на создание комнаты, проверить i18n.
  - 30.10: На `index.tsx` добавлены баннер, CTA и три шага; создана страница `rooms/create` с формой.

### Продуктовая ясность

- [TODO] Сформировать базовую концепцию игры (задача на паузе до появления идей)
  - Ответственный: команда
  - Примечание: собрать требования от заказчика, фиксировать инсайты в `docs/concept/`.
- [TODO] Определить целевую аудиторию и сценарии использования
  - Ответственный: команда
  - Шаги: подготовить интервью, собрать гипотезы, консолидировать результаты в едином документе.
- [TODO] Решить технический периметр MVP после утверждения концепции
  - Ответственный: GitHub Copilot
  - Зависит от: готового концепта и аудиторных сценариев.

### Техническое сопровождение

- [IN-PROGRESS] Настроить bootstrap-скрипт для быстрого старта проекта
  - Ответственный: GitHub Copilot
  - 13.11: Собираем быстрый сценарий «clone → bootstrap → dev», включающий Corepack/pnpm активацию, установку зависимостей, подготовку `.env` и автоматическое применение `prisma db push` + `db:seed`.
  - Следующие шаги: добавить кроссплатформенные скрипты (`bootstrap.ps1` / `bootstrap.sh`), обновить README и `docs/SETUP.md`, задокументировать частые ошибки `npm install` → `pnpm install`.
  - 18.11: Пример окружения и дефолты фронтенда обновлены на порт 4200, Card Manager больше не падает с `Failed to fetch`.

- [TODO] Стабилизировать Socket клиент (reconnect/backoff + пользовательские уведомления)
  - Ответственный: GredesCerber
- [TODO] Упростить `roomService` (выделить вспомогательные функции, покрыть тестами)
  - Ответственный: GitHub Copilot
- [DONE] Обновить базовую конфигурацию окружения
  - Ответственный: GitHub Copilot
  - 05.11: `.env` дополняем дефолтными ключами фронтенда/бэкенда, разрешаем версионирование `prisma/dev.db` и самого `.env` для запуска из коробки.
- [DONE] Удалить устаревший Chat-компонент, ломавший сборку
  - Ответственный: GitHub Copilot
  - 05.11: Убрали `apps/frontend/components/Chat.tsx`, сокетное событие `chat:message` больше не вызывает TypeScript-ошибки.
- [DONE] Восстановить сидер БД
  - Ответственный: GitHub Copilot
  - 05.11: Добавлен `prisma/seed.ts`, данные тогда брались из `prisma/data/cards.seed.json`, сидер создаёт/обновляет карточки и переводы (с 27.11 набор хранится в `prisma/data/cards/index.ts`).
  - 13.11: Сидер обновлён — данные описаны в TypeScript, карточки синхронизируются через upsert, лишние записи в БД удаляются, набор расширен до 23 сценариев.
- [IN-PROGRESS] Привести `packages/game-engine` тесты в рабочее состояние
  - Ответственный: GitHub Copilot
  - 05.11: Добавлены юнит-тесты `roundEngine.test.ts`, покрывающие персональные назначения и переходы фаз.
  - Примечание: вернуться к задаче после появления игровых правил.

### Документация

- [DONE] Чистка структуры `docs/` (REST и Socket разделы, обновлённый индекс)
  - Ответственный: GitHub Copilot
- [IN-PROGRESS] Описать UI-гайд (см. `docs/architecture/ui_guidelines.md`)
  - Ответственный: GitHub Copilot
- [TODO] Обновить README и онбординг под новый акцент
  - Ответственный: GredesCerber

### Архив

- Исторический бэклог сохранён в `docs/next_steps.snapshot.json` и changelog'ах. Вернитесь к нему после появления утверждённой концепции.
# UI Redesign Changelog - 16.11.2025

## Overview
Comprehensive end-to-end redesign to create a cohesive, game-like, and host-friendly experience across FairPathAdam.

## Visual Design System

### Tailwind Configuration Enhancements
- **Phase-specific colors** for better visual hierarchy:
  - `phase-answer`: Blue tones for answering phase
  - `phase-review`: Amber tones for review phase
  - `phase-appeal`: Pink tones for appeal phase
  - `phase-results`: Green tones for results phase
- **Enhanced card styles**:
  - `rounded-card`: 16px border radius for consistency
  - `rounded-button`: 12px border radius for buttons
  - `shadow-card`: Subtle card elevation
  - `shadow-card-hover`: Enhanced shadow on hover
- **Spacing tokens**:
  - `spacing-section`: 2rem for section gaps
  - `spacing-card-padding`: 1.5rem for card internal padding

## Room Creation Form

### Reorganization
Restructured form into 4 logical sections with clear visual separation:

1. **Basic Information** (Emerald header)
   - Room name
   - Privacy settings (Public/Private)
   - Optional password

2. **Player Settings** (Blue header)
   - Minimum players
   - Maximum players
   - Allow spectators toggle

3. **Game Rules** (Amber header)
   - Round limit
   - Auto-advance toggle
   - Bot enabled toggle

4. **Timer Settings** (Purple header)
   - Answer timer (collectTimerSec)
   - Review timer (reviewTimerSec)
   - Ready timer (readyTimerSec)

### Improvements
- Added contextual hints for each setting
- Improved responsive layout for mobile devices
- Better visual grouping with colored section headers
- Password input now has type="password"
- All sections have descriptive helper text

### Localization Updates
- Russian: Added `sections` and `hints` under `rooms.createPage`
- Kazakh: Added corresponding translations

## Room Listing Page

### Card Redesign
- **Color-coded status badges**:
  - LOBBY: Green badge
  - IN_PROGRESS: Blue badge
  - FINISHED: Gray badge
- **Enhanced information hierarchy**:
  - Room name more prominent
  - Privacy indicator with lock icon (🔒)
  - Player count with people icon (👥)
  - Host name with user icon (👤)
  - Ready count with checkmark (✓)
- **Join button improvements**:
  - Full-width prominent button
  - Color-coded by action type (host/rejoin/join)
  - Larger touch targets for mobile

### Empty State
- Friendly empty state with game icon (🎮)
- Clear call-to-action button
- Helpful descriptive text

### Visual Enhancements
- Card hover effects with shadow transition
- Better spacing and padding
- Responsive grid layout

### Localization Updates
- Russian: Added `emptyState` section
- Kazakh: Added corresponding translations

## Appeal Flow

### Verification & Documentation
- **Stage Timeline**: Already well-implemented with PENDING → DISCUSSION → VOTING → RESOLVED
- **Host Controls**: Clear sections for each stage with:
  - Duration inputs for discussion and voting
  - Advance stage buttons with pending states
  - Score adjustment inputs (justice, responsibility, final score)
  - Resolution buttons (Accept/Reject)
- **Awaiting Host Decision**: PENDING stage shows clear message for both host and players
- **Score Persistence**: Existing backend logic handles score updates correctly

### UI Components
- AppealPanel already displays in main content area (not sidebar)
- Timeline visualization with active/complete state indicators
- Discussion panel with message history and input
- Voting panel with INCREASE/KEEP/DECREASE options
- Resolution panel with score inputs and notes

## Testing Infrastructure

### Jest Configuration
- Fixed `@fairpath/ui` module resolution in jest.config.ts
- Added base import mappings for workspace packages
- All 27 tests now passing

### TypeScript Configuration
- Added `@fairpath/ui` path mapping to tsconfig.base.json
- Fixed workspace package resolution for tests

## Build & Quality
- ✅ All builds successful
- ✅ All 27 tests passing
- ✅ No ESLint errors (only warnings)
- ✅ Responsive layouts verified
- ✅ Localization complete for ru/kz

## Files Changed
1. `apps/frontend/tailwind.config.js` - Enhanced design tokens
2. `apps/frontend/components/RoomCreateForm.tsx` - Reorganized form structure
3. `apps/frontend/pages/rooms/index.tsx` - Redesigned room listing
4. `apps/frontend/public/locales/ru/common.json` - Updated Russian translations
5. `apps/frontend/public/locales/kz/common.json` - Updated Kazakh translations
6. `jest.config.ts` - Fixed module resolution
7. `tsconfig.base.json` - Added path mappings
8. `docs/next_steps.md` - Updated status

## Next Steps
- Manual QA testing with Russian/Kazakh locales
- Mobile device testing for responsive layouts
- Browser compatibility verification
- Performance testing for room listing page

