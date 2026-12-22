**English** | [Русский](README.ru.md)

# FairPathAdam

A multiplayer browser game about honest choices, made for the "Adal Azamat" (honest citizen) values programme. Every player gets an everyday dilemma, writes what they would do, and then rates another player's answer for honesty, justice and responsibility. The interface is in Russian, with Kazakh translations for the menus and lobby.

![A three-player game seen from the host's screen](docs/demo/demo-ru.gif)

*A real two-round game in three browser contexts, recorded from the host's screen; waiting time is cut. All names and answers are fictional.*

| Lobby | Rating an answer |
| --- | --- |
| ![Lobby](docs/screenshots/lobby.png) | ![Review](docs/screenshots/review.png) |

| Round results | Final table |
| --- | --- |
| ![Results](docs/screenshots/results.png) | ![Final](docs/screenshots/final.png) |

## Features

- Rooms: public or password-protected, 1–20 rounds, optional bot player.
- Rounds with server-side timers: answer → rate → results → final table.
- Each player receives only what they may see: nobody else's answer while writing, only their own ratings while reviewing.
- Play as a guest or with an account; a profile collects statistics across games.
- 23 situation cards in Russian and Kazakh, seeded into the database; administrators can manage cards.

## Stack and layout

TypeScript throughout. Next.js 14 (pages router), Tailwind CSS and next-i18next; Express, Socket.IO and Prisma on SQLite; pnpm workspaces with Turborepo; Jest.

```
apps/frontend       web client
apps/backend        HTTP API, Socket.IO server, game manager
packages/shared     types shared by client and server
packages/game-engine, packages/plugins, packages/ui
prisma/             database schema and card seed
scripts/            environment generator, demo recorder, CI
```

How a round travels between browser and server: [docs/architecture.md](docs/architecture.md).

## Quick start

Requires Node.js 22 (see `.nvmrc`). The package manager is pnpm 10.23.0, pinned in `package.json`.

**Get pnpm.** If `corepack` is available: `corepack enable pnpm`. On Windows this may need an elevated terminal; without it, either prefix every command with `corepack` (`corepack pnpm install`) or point the shim at a folder on your PATH: `corepack enable --install-directory "$env:APPDATA\npm" pnpm`. If there is no `corepack`: `npm install -g pnpm@10.23.0`. The build tool calls `pnpm` itself, so `pnpm` must end up on PATH.

The same commands work on Windows (PowerShell) and Linux:

```sh
pnpm install --frozen-lockfile
pnpm run setup      # creates .env with a random secret, the database and the cards
pnpm run dev:all    # web on http://localhost:3200, API on http://localhost:4200
```

Open the site in two browser profiles (or one normal and one private window) to get two players.

`pnpm run setup` never overwrites an existing `.env`. The database is a local SQLite file and is not part of the repository.

## Tests

```sh
pnpm exec prisma generate   # once after install
pnpm test                   # Jest: game logic, services, Socket.IO and REST security
pnpm typecheck
pnpm lint
```

`scripts/record-demo.mjs` plays a full game in three browsers and fails if a step breaks; see the header of the file for how to run it.

## Honest limitations

- If the host loses the connection, the round screens wait for them to return (the role moves on only when they press Leave).
- The server keeps running games in memory. Restarting it leaves unfinished games stuck; there is no recovery.
- One server instance only.
- No appeals in the interface. An earlier round engine, a board-game mode and appeal logic are still in the code with their unit tests, but the server refuses their events.
- The round screens (answer, rating, results, final) are written in Russian only; the Kazakh interface covers menus and lobby. There is no English interface and no language switcher (Kazakh is under `/kz/`).
- A private room can be entered by its creator; the interface has no password prompt for others.
- No rate limiting, no e-mail verification, tokens cannot be revoked. An administrator is whoever owns an address listed in `ADMIN_EMAILS`, so register it before exposing the server.
- Dependencies still have known advisories that need a major upgrade, Next.js 14 first of all. Do not treat this as ready for the public internet.

## Team

| GitHub | Contribution, as git history shows it |
| --- | --- |
| [GredesCerber](https://github.com/GredesCerber) | Author of the project: backend, rooms and game flow, card manager, frontend (77 commits). |
| [Jumalinova](https://github.com/Jumalinova) | Husky hook update, task list and dependency maintenance (2 commits, one of them a merge). |
| GitHub Copilot agent | AI assistant: 73 commits, including the card manager pages, a frontend rewrite and documentation. |

A later clean-up and security pass was done with Claude Code.

## License

No license has been chosen, so all rights are reserved by the authors.
