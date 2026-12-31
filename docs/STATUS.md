# Status

Updated 2027-01-01. The project is at its finish line: only new breakage gets fixed.

## Goal

A finished-looking portfolio product in three languages (EN, RU, KK), usable on a phone, with the known functional gaps closed. Done and merged into `main`.

## UX problems found (ranked)

Found by reading the code and the committed 1280 px screenshots before any change.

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

## Fixes after the review of 31 December (merged, #8)

- Every answer is assigned a reviewer, and the reviews are shared evenly; players who are connected are preferred (#3). An answer can still stay unrated when its only reviewer leaves or does not rate.
- `db:seed` never deletes a card and rewrites the supplied ones only with `--force` (#4).
- The rating time set by the host is the one the game uses; the default is 90 seconds (#5).
- A host who opens another page of the app is replaced after the same pause as one who disconnects; the room itself stays while that tab is connected. Presence is also right with two tabs (#6).
- From #7: players left over after a restart, saving a card with its texts, a game without points has no winner in the statistics and on the final screen, the "Sign in" link, `JWT_SECRET` in `.env.example`.

Checked with `pnpm build`, `typecheck`, `lint` and `test` (120 tests). `docs/demo` and the screenshots were not recorded again.

## The rest of #7 (merged, #9)

- `game:finalize` can repeat a failed statistics write, and a repeat never counts a game twice or changes its duration. A request during a running save gets the result of that save. The web client has no button for it.
- Every player sees the scores of the last round and opens the final table with a button. The statistics are still saved when the round ends; a game of one round goes straight to the table.
- The profile no longer shows Level and Experience, which no game changes. The database columns and the API fields stay.
- `.env.example` lists only settings that the code reads.
- The lobby shows FairBot with the "Bot" label.

Checked with `pnpm build`, `typecheck`, `lint` and `test` (129 tests), not in a browser. The demo recorder presses the new button, but the demo and the screenshots were not recorded again.

## A round that could not be started (merged, #10)

- When the cards of the next round cannot be loaded, the finished round stays on the screen and the host's "Next round" works again. The round is counted once and the game keeps its results.
- The room leaves the lobby only together with a running first round, so a "Start" that fails before the room is saved can be pressed again.
- A second press of "Start" or "Next round" while a round is starting gets the result of that start.
- When the room was saved but could not be read back, the host sees an error and the page still shows the lobby, although the game runs. The next "Start" answers that the game has already started and sends the current room to everyone.

Checked with `pnpm build`, `typecheck`, `lint` and `test` (136 tests), not in a browser.

## The last round of fixes

- When a player answers and drops out before the rating, the connected authors rate one another, and a connected player without an answer still stands in. The answer of the absent player can stay unrated. In a game of two, the answer of the one who stayed stays unrated too, because nobody else can rate it.
- What this costs: a player who is offline at the moment the rating starts gets no points for that round, even if they come back seconds later. Before, it was a player who stayed who could lose the points. The exceptions are a connected player without an answer, who can take that answer, and several absent authors who come back and rate one another.
- The win in the statistics goes to the highest total as it was scored, before rounding, like on the final screen. Equal totals still share the win.
- When the first request for a guest identity fails, the page repeats it after a pause and then recognises the player without a reload. Meanwhile it shows "No connection to the server". The pause doubles up to 30 seconds while the requests fail. A browser that cannot store the guest token uses it until a reload.
- Left as it is: when the cards run out in the middle of a game (an administrator deleted them), the host can only try again. Ending the game early needs a new button and text.

Checked with `pnpm build`, `typecheck`, `lint` and `test` (153 tests), not in a browser.

## Next

Nothing is planned for the agent. These wait for the owner:

- Ask a Kazakh speaker to read the texts.
- An existing local database needs `pnpm exec prisma db push`, `pnpm run db:seed` (with `-- --force` to replace the texts of the supplied cards, for example if it still has the old `kz` ones), and `pnpm run admin:grant -- <email>` for the card manager (`ADMIN_EMAILS` is no longer read).

## Audit findings (clean install, before the fixes)

- The game page showed hard-coded data: answers were only logged to the console and scores were invented. The client also connected a different socket from the one it listened on, so the room page did not load.
- The server accepted a user id claimed without a token, fell back to a built-in JWT secret, let outsiders read and drive rooms, let the bot account be signed in to with a default password, and a single malformed acknowledgement could crash it.
- `build` and `typecheck` failed until `prisma generate` was run; 42 tests passed after it.

All of these are fixed, with tests in `apps/backend/src/__tests__/security.socket.test.ts` and `apps/backend/src/server/__tests__/reviewAssignment.test.ts`. The game page now uses the existing round screens with the server's `GameManager` flow.

## Open decisions of the owner

1. Licence: none. Co-authors wrote part of the code, so choosing one needs their agreement.
2. The earlier round engine, board game, appeals and `packages/plugins`, `packages/ui`, `packages/game-engine` are not reachable from the app. Delete them or wire them in.
3. Clear the React Compiler lint hints (`react-hooks/set-state-in-effect`, seven places) and move to React 19; Next.js 16 and the dependency advisories are done.
4. Ideas not done: saving running games, token revocation.

## Deployment

The security limits listed in the README apply: do not deploy it on the open internet as it is.

## Decisions

- 2026-12-22: the Kazakh locale code is `kk` (was `kz`); English is the default for unknown languages.
- 2026-12-23: the full CI (`scripts/ci.sh`) runs in GitHub Actions on pull requests and on `main`.
- 2026-12-22: `GameManager` is the only live game flow; events of the earlier engine answer `not_supported`.
