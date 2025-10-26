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
pnpm run dev:all      # starts backend + frontend with Turbo in parallel

# Optional: run individual packages in separate terminals
pnpm --filter backend dev
pnpm --filter frontend dev

# Prepare database (SQLite dev) and seed data
pnpm -w prisma db push
pnpm db:seed
```

If you see HMR / hot-update 404s from Next.js occasionally, a full reload is harmless — try clearing `.next` and restarting the frontend.
