# FairPathAdam

FairPathAdam — это обучающая интерактивная игра, где игрок проходит жизненные ситуации, делая выбор между честностью и выгодой. За справедливые поступки он получает очки ответственности. Игра создана для развития у молодежи ценностей справедливости, честности и гражданской ответственности в духе проекта «Адал азамат».

## Настройка базы данных

- Добавьте переменную окружения `DATABASE_URL` в `.env` (по умолчанию используем SQLite: `file:./prisma/dev.db`).
- Выполните команду `pnpm prisma db push` или миграции `pnpm prisma migrate dev`, затем заполните стартовые карточки `pnpm db:seed`.
- Для продакшена поменяйте провайдер и строку подключения в `prisma/schema.prisma` на PostgreSQL.

## Quick start (dev)

The fastest way to prepare a fresh clone is to run the bootstrap script — it installs pnpm via Corepack, restores dependencies, prepares the database and (optionally) launches both servers.

### Windows (PowerShell)

```pwsh
pwsh -NoProfile -ExecutionPolicy Bypass ./scripts/bootstrap.ps1 --start
```

### macOS / Linux (bash/zsh)

```bash
chmod +x scripts/bootstrap.sh
./scripts/bootstrap.sh --start
```

Use `--start` to launch the dev servers immediately; omit it if you prefer to run them later with:

```pwsh
pnpm run dev:all
```

The dev stack listens on:

- Backend (Express + Socket.IO): http://localhost:4000
- Frontend (Next.js): http://localhost:3000

For detailed setup instructions and troubleshooting notes, see [docs/SETUP.md](./docs/SETUP.md).

### Database Setup (Optional)

The bootstrap script already runs `pnpm -w prisma db push` and `pnpm db:seed`. Run the commands below only if you skipped those steps or need to reapply them manually:

```pwsh
# Prepare database (SQLite dev) and seed data
pnpm -w prisma db push
pnpm db:seed
```
