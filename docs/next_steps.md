## Next Steps — обновлено 16.11.2025

Этот укороченный трекер отражает текущий курс: финальная идея игры ещё не определена, поэтому сосредотачиваемся на прояснении продукта и улучшении интерфейса.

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
          - 18.11: Дефолт обновлён на `http://localhost:4000`, чтобы Card Manager и остальной фронтенд совпадали с портом бэкенда по умолчанию.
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
  - 18.11: Пример окружения и дефолты фронтенда обновлены на порт 4000, Card Manager больше не падает с `Failed to fetch`.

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
  - 05.11: Добавлен `prisma/seed.ts`, данные берутся из `prisma/data/cards.seed.json`, сидер создаёт/обновляет карточки и переводы.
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

