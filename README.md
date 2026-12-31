**English** | [Русский](README.ru.md)

# FairPathAdam

A multiplayer browser game about honest choices, made for the "Adal Azamat" (honest citizen) values programme. Every player gets an everyday dilemma, writes what they would do, and then rates another player's answer for honesty, justice and responsibility. The whole game is in English, Russian and Kazakh.

![A three-player game seen from the host's screen](docs/demo/demo-en.gif)

*A real two-round game in three browser contexts, recorded from the host's screen; waiting time is cut. All names and answers are fictional.*

| Lobby | Rating an answer |
| --- | --- |
| ![Lobby](docs/screenshots/lobby-en.png) | ![Review](docs/screenshots/review-en.png) |

| Round results | Final table |
| --- | --- |
| ![Results](docs/screenshots/results-en.png) | ![Final](docs/screenshots/final-en.png) |

## Features

- Rooms: public or password-protected, 1–20 rounds, optional bot player.
- Rounds with server-side timers: answer → rate → results → final table. Each screen says what to do now and who is still busy.
- Each player receives only what they may see: nobody else's answer while writing, only their own ratings while reviewing.
- If the host drops out for more than 15 seconds, the role passes to a connected player.
- Play as a guest or with an account; a profile collects statistics across games.
- 23 situation cards in three languages, seeded into the database; administrators can manage cards.
- Light and dark theme; works on a 360 px phone and with a keyboard.

## Languages

English, Russian and Kazakh, switched in the header. The first visit follows the browser language (English for any other), and the choice is remembered. Every player sees the interface, the situation card and the bot's answer in their own language, also inside one game; what players type is shown as written. Addresses carry the language (`/ru/...`, `/kk/...`).

**The Kazakh text has not been checked by a native speaker.**

A test (`apps/frontend/__tests__/i18n.test.ts`) fails on a missing key or plural form, on hard-coded interface text and on a server error code without a translation.

## Stack and layout

TypeScript throughout. Next.js 16 (pages router), Tailwind CSS and next-i18next; Express, Socket.IO and Prisma on SQLite; pnpm workspaces with Turborepo; Jest.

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

`pnpm run setup` never overwrites an existing `.env`. The database is a local SQLite file and is not part of the repository. After an update that changes the schema or the cards, run `pnpm exec prisma db push` and `pnpm run db:seed` again.

`pnpm run db:seed` adds the supplied cards that are missing and leaves every existing card as it is, including the ones added or edited at `/cards`. `pnpm run db:seed -- --force` also puts the original text back into the supplied cards; edits to those are lost, cards you added stay.

To let an account manage cards (at `/cards`), register it and then run:

```sh
pnpm run admin:grant -- someone@example.com            # add --revoke to take it back
```

## Tests

```sh
pnpm exec prisma generate   # once after install
pnpm test                   # Jest: game logic, services, Socket.IO and REST security
pnpm typecheck
pnpm lint
```

`scripts/record-demo.mjs` plays a full game in three browsers and fails if a step breaks; `--audit` also checks every screen at 360, 768 and 1280 px in both themes. See the header of the file for how to run it.

## Honest limitations

- The server keeps running games in memory. Restarting it leaves unfinished games stuck; there is no recovery.
- One server instance only, and the attempt limits live in its memory. Behind a reverse proxy, configure Express `trust proxy`, or all visitors share one address.
- No appeals in the interface. An earlier round engine, a board-game mode and appeal logic are still in the code with their unit tests, but the server refuses their events.
- No e-mail verification; tokens cannot be revoked.
- The known advisories in the dependencies are closed (December 2026), but because of the limits above do not treat this as ready for the public internet.

## Team

| GitHub | Contribution, as git history shows it |
| --- | --- |
| [GredesCerber](https://github.com/GredesCerber) | Author of the project: backend, rooms and game flow, card manager, frontend (77 commits). |
| [Jumalinova](https://github.com/Jumalinova) | Husky hook update, task list and dependency maintenance (2 commits, one of them a merge). |
| GitHub Copilot agent | AI assistant: 73 commits, including the card manager pages, a frontend rewrite and documentation. |

A later clean-up and security pass was done with Claude Code.

## License

No license has been chosen, so all rights are reserved by the authors.
