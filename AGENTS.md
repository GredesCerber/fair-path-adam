# FairPathAdam

Multiplayer game about honest choices. Co-authored student project; the repository is private.

## Run and test

Node 22, pnpm 10.23.0. See README for first setup.

- `pnpm run setup`, `pnpm run dev:all` (web 3200, API 4200)
- `pnpm exec prisma generate`, then `pnpm test`, `pnpm typecheck`, `pnpm lint`
- Full CI locally: `bash scripts/ci.sh`
- End-to-end game and demo recording: `scripts/record-demo.mjs`

## Where things are

See [docs/architecture.md](docs/architecture.md). State and next steps: [docs/STATUS.md](docs/STATUS.md).

## Conventions

- Conventional Commits, English.
- A bug or security fix comes with a test.
- The server identifies users only by signed tokens, and sends round data per player (`server/visibility.ts`). Keep both.
- No committed databases, `.env` files or real people's data.

## Ask the owner first

Visibility or licence changes, merging into `main`, deployment, history rewriting, deleting branches. The licence is undecided because there are co-authors.
