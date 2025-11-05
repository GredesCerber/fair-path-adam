# FairPathAdam

FairPathAdam — это обучающая интерактивная игра, где игрок проходит жизненные ситуации, делая выбор между честностью и выгодой. За справедливые поступки он получает очки ответственности. Игра создана для развития у молодежи ценностей справедливости, честности и гражданской ответственности в духе проекта «Адал азамат».

## Настройка базы данных

- Добавьте переменную окружения `DATABASE_URL` в `.env` (по умолчанию используем SQLite: `file:./prisma/dev.db`).
- Выполните команду `pnpm prisma db push` или миграции `pnpm prisma migrate dev`, затем заполните стартовые карточки `pnpm db:seed`.
- Для продакшена поменяйте провайдер и строку подключения в `prisma/schema.prisma` на PostgreSQL.

## Quick start (dev)

Run these commands in PowerShell from repository root to start local development:

```pwsh
npm install           # prepares pnpm via Corepack and Husky hooks
pnpm install          # installs all workspace dependencies
pnpm run dev:all      # builds packages and starts backend + frontend
```

Both servers will start automatically:

- Backend (Express + Socket.IO): http://localhost:4000
- Frontend (Next.js): http://localhost:3000

For detailed setup instructions, see [docs/SETUP.md](./docs/SETUP.md).

### Database Setup (Optional)

```pwsh
# Prepare database (SQLite dev) and seed data
pnpm -w prisma db push
pnpm db:seed
```
