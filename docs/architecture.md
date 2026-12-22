# Architecture

## Parts

- `apps/frontend` — Next.js client. `lib/socket.ts` holds the single Socket.IO connection, `lib/identity.ts` the signed token, `lib/useRoomState.ts` the lobby, `lib/useGameFlow.ts` the round, `components/game-flow/stages` the four round screens.
- `apps/backend` — Express (`app.ts`, `routes/`) and Socket.IO (`socket/server.ts`). Rooms and players are stored through Prisma (`services/roomService.ts`). The running game lives in memory in `server/gameLogic.ts` (`GameManager`); `server/visibility.ts` decides what each player may see.

## Identity

The server trusts only a signed JWT (`Authorization: Bearer …` or the Socket.IO `auth.token`). Accounts get one from `/api/auth/register` or `/api/auth/login`; everyone else from `POST /api/auth/guest`, where the server picks the id. `JWT_SECRET` is mandatory.

## Socket events

Client to server (each takes an acknowledgement callback):

| Event | Who | Effect |
| --- | --- | --- |
| `room:create` | anyone with a token | new room, caller is host |
| `room:join` | anyone with a token; password for private rooms | join or rejoin |
| `room:leave` | member | leave; the host role moves on |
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
