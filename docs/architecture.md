# Architecture

## Parts

- `apps/frontend` — Next.js client. `lib/socket.ts` holds the single Socket.IO connection, `lib/identity.ts` the signed token, `lib/useRoomState.ts` the lobby, `lib/useGameFlow.ts` the round, `components/game-flow/stages` the four round screens.
- `apps/backend` — Express (`app.ts`, `routes/`) and Socket.IO (`socket/server.ts`). Rooms and players are stored through Prisma (`services/roomService.ts`). The running game lives in memory in `server/gameLogic.ts` (`GameManager`); `server/visibility.ts` decides what each player may see.

## Identity

The server trusts only a signed JWT (`Authorization: Bearer …` or the Socket.IO `auth.token`). Accounts get one from `/api/auth/register` or `/api/auth/login`; everyone else from `POST /api/auth/guest`, where the server picks the id. `JWT_SECRET` is mandatory.

Sign-in, registration, guest tokens and room passwords are rate limited in memory (`lib/rateLimit.ts`). The administrator role is `User.isAdmin`, granted with `scripts/grant-admin.mjs`.

## Languages

The client owns the texts (`apps/frontend/public/locales/{en,ru,kk}`); `proxy.ts` picks the language of an address without a prefix from the `NEXT_LOCALE` cookie or `Accept-Language`. The server sends error codes, every translation of a card, and the bot's answer in all three languages, so each player of one game reads their own.

A host whose connection stays lost for `HOST_GRACE_MS` (15 s), or who stays away from the room's page that long, is replaced by a connected player. A room where nobody is present is deleted after five idle minutes (`ROOM_AUTOCLEAN_IDLE_MINUTES`); a player who is on another page of the app with the tab still connected keeps it.

## Socket events

Client to server (each takes an acknowledgement callback):

| Event | Who | Effect |
| --- | --- | --- |
| `room:create` | anyone with a token | new room, caller is host |
| `room:join` | anyone with a token; password for private rooms | join or rejoin |
| `room:leave` | member | leave; the host role moves on |
| `room:away` | member | the room's page was closed: counts as a lost connection until the next `room:join` |
| `room:ready`, `room:list` | member / anyone | readiness, public rooms |
| `room:config:update`, `room:delete` | host | settings, deletion |
| `room:start` | host, lobby only | starts round 1 |
| `game:submitAnswer` | the player themselves | one answer per round, up to 500 characters |
| `game:submitRating` | the assigned reviewer | rates one answer, capped by its card |
| `game:endRound`, `game:nextRound`, `game:startRound` | host | move the game on |
| `game:finalize` | host | retry of the automatic statistics commit |
| `game:syncFlow` | member | current state |

Server to client: `room:state`, `room:timeline`, `room:deleted`, `room:phase-changed`, `room:config-changed`, `error` and `game:flowState`. The last one is sent to each socket separately, filtered for that player.

Events of the earlier round engine, board game and appeals answer `not_supported`.

## REST

`/api/health`; `/api/auth/{guest,register,login,refresh,me}`; `/api/rooms` (public list) and `/api/rooms/:id[/state]` (members only); `/api/profile`; `/api/cards` (reading is public, changes need an administrator); `/api/feedback`.
