# FairPathAdam Documentation

Этот индекс помогает быстро найти нужную информацию — как разработчикам, так и ИИ-агентам.

## Быстрый старт
- [`SETUP.md`](SETUP.md) — как поднять проект локально (env, миграции, сидирование).
- [`next_steps.md`](next_steps.md) — единый бэклог задач с пометками `[TODO]/[IN-PROGRESS]/[DONE]`.
- [`next_steps.snapshot.json`](next_steps.snapshot.json) — машинно-читаемая версия трекера для автоматизации.

## Архитектура и игровой поток
- [`architecture/rooms_and_rounds.md`](architecture/rooms_and_rounds.md) — жизненный цикл комнат и раундов, таймеры, распределение карточек.
- [`architecture/ui_guidelines.md`](architecture/ui_guidelines.md) — каркас UI для лендинга, лобби и игрового экрана.
- [`concept/`](concept/) — черновики идей и сценариев, когда прорабатываем новые гипотезы.

## Контракты и интеграции
- [`api/rest.md`](api/rest.md) — REST API по доменам с примерами payload/ошибок.
- [`api/socket.md`](api/socket.md) — Socket.IO события, ack-протокол и структура данных.
- Общие типы: см. пакет `packages/shared` (экспортируется в `@fairpath/shared`).

## Фичи и доменные описания
- [`CARD_MANAGER.md`](CARD_MANAGER.md) и [`CARD_MANAGER_UI.md`](CARD_MANAGER_UI.md) — документация администратора карточек.
- [`CARD_MANAGER_SUMMARY.md`](CARD_MANAGER_SUMMARY.md) — краткая выжимка по менеджеру карточек.
- Дополнительные материалы лежат в подпапках `backlog/` и `ai_tasks/`.

## История и архив
- Устаревшие отчёты и хронология перенесены в [`history/`](history/).
- Файлы вида `*-session-*.md` в корне содержат только ссылки на архив ради совместимости.

> Добавляя новую документацию, держите её рядом с соответствующим доменом: архитектура → `architecture/`, API → `api/`, процессы → `next_steps.md`. Если документ перестал быть актуальным, перемещайте его в `history/` или заменяйте заметкой, чтобы ссылки не ломались.
