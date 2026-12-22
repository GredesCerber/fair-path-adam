# Status

Updated 2026-12-22.

## Goal

A finished-looking portfolio product in three languages (EN, RU, KK), usable on a phone, with the known functional gaps closed. Branch `feat/ui-i18n`, one draft pull request; merging needs the owner's yes.

## UX problems found (ranked)

Found by reading the code and the committed 1280 px screenshots before any change (no free memory for a browser at that moment).

1. No English and no language switch; round screens, rules, room settings and errors are Russian only.
2. The layout is swapped by JavaScript at 768 px, which remounts the page: a typed answer is lost on rotating or resizing.
3. Tailwind cannot apply opacity to the `var()` colours, so selected rows, the active menu item and hover states render with no colour.
4. Ratings 0-3 are sliders: hard to hit on a phone and they look set when nothing was chosen.
5. The round does not say what to do now, who is still answering or rating, or what the virtues mean.
6. A private room shows a bare error instead of asking for the password.
7. Emoji serve as icons; "pts" appears in Russian text; the rules page states a wrong scoring formula.
8. Registration drops the chosen name and accepts passwords the server refuses; sign-in errors are English "Login failed".
9. White text on the primary colour is below AA contrast in both themes; small buttons are under 44 px; inputs are not linked to their labels.
10. Long empty areas: a 64 px blank header bar, sparse result screens.

## Done

- Functional gaps, each with a test that failed first: private-room password, host transfer after a 15 s grace period, attempt limits, administrator role in the database. Server errors are codes.
- EN / RU / KK on every screen, the cards and the bot's answers; detection, switcher, dictionary tests.
- The ten UX problems above; checked in the browser at 360, 768 and 1280 px in both themes (`record-demo.mjs --audit`).
- READMEs, screenshots, GIFs (EN, RU). Security, React and accessibility reviews; their findings fixed.

## Next

- Owner: merge the draft pull request after a look; ask a Kazakh speaker to read the texts.
- After merging, an existing local database needs `pnpm exec prisma db push`, `pnpm run db:seed`, and `pnpm run admin:grant -- <email>` for the card manager (`ADMIN_EMAILS` is no longer read).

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
5. Ideas not done: saving running games, token revocation.

## Before making this public

- The old repository `GredesCerber/FairPathAdam` keeps the old history, including SQLite databases with accounts and password hashes. It must never be made public. Publish only from this repository.
- In this repository's history, database files are gone and commit e-mails are GitHub noreply addresses. Still present in history: `.turbo/cookies/*.cookie` and a `.turbo/daemon/*.log` (build-tool leftovers that may show local machine paths) and `prisma/backup-cards.json` (card texts). Look through them before publishing.
- Co-authors' names and commits become public; ask them first and settle the licence.
- Old documents deleted in this branch remain readable in history.
- The security limits listed in the README still apply: do not deploy it on the open internet as it is.

## Decisions

- 2026-12-22: new private repository with a clean history; the old one is left untouched.
- 2026-12-22: the Kazakh locale code is `kk` (was `kz`); English is the default for unknown languages.
- 2026-12-22: GitHub Actions does not start in private repositories (billing), so the full CI runs locally in WSL.
- 2026-12-22: `GameManager` is the only live game flow; events of the earlier engine answer `not_supported`.
