# Status

Updated 2026-12-22.

## Goal

Bring the project to portfolio level without new features or a redesign. Work is on branch `chore/portfolio` (draft pull request).

## Audit findings (clean install, before the fixes)

- The game page showed hard-coded data: answers were only logged to the console and scores were invented. The client also connected a different socket from the one it listened on, so the room page did not load.
- The server accepted a user id claimed without a token, fell back to a built-in JWT secret, let outsiders read and drive rooms, let the bot account be signed in to with a default password, and a single malformed acknowledgement could crash it.
- `build` and `typecheck` failed until `prisma generate` was run; 42 tests passed after it.

All of these are fixed, with tests in `apps/backend/src/__tests__/security.socket.test.ts` and `apps/backend/src/server/__tests__/reviewAssignment.test.ts`. The game page now uses the existing round screens with the server's `GameManager` flow.

## Next steps (owner's decisions)

1. Licence: none. Co-authors wrote part of the code, so choosing one needs their agreement.
2. The earlier round engine, board game, appeals and `packages/plugins`, `packages/ui`, `packages/game-engine` are not reachable from the app. Delete them or wire them in.
3. Upgrade Next.js 14 and the other dependencies with open advisories (needs migration).
4. Check `.env.example` by hand: it was not read or changed during the clean-up. The README uses `pnpm run setup` instead.
5. Ideas not done: password prompt for private rooms, Kazakh strings on the round screens, saving running games, rate limiting, token revocation, an administrator role in the database.

## Before making this public

- The old repository `GredesCerber/FairPathAdam` keeps the old history, including SQLite databases with accounts and password hashes. It must never be made public. Publish only from this repository.
- In this repository's history, database files are gone and commit e-mails are GitHub noreply addresses. Still present in history: `.turbo/cookies/*.cookie` and a `.turbo/daemon/*.log` (build-tool leftovers that may show local machine paths) and `prisma/backup-cards.json` (card texts). Look through them before publishing.
- Co-authors' names and commits become public; ask them first and settle the licence.
- Old documents deleted in this branch remain readable in history.
- The security limits listed in the README still apply: do not deploy it on the open internet as it is.

## Decisions

- 2026-12-22: new private repository with a clean history; the old one is left untouched.
- 2026-12-22: `GameManager` is the only live game flow; events of the earlier engine answer `not_supported`.
