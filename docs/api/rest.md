# REST API Reference

All REST routes are mounted under `/api` on the backend service. Keep this document in sync with controllers in `apps/backend/src/routes` and DTOs under `@fairpath/shared`.

## Conventions

- **Base URL (local)**: `http://localhost:4000/api`
- **Auth**: JWT via `Authorization: Bearer <token>` header. Browser flows may rely on an `accessToken` cookie issued by `/auth/login`.
- **Content Type**: `application/json` unless noted; auth routes also accept `application/x-www-form-urlencoded`.
- **Errors**: `{ "error": "code", "message"?: string }`
- **Success**: Wrap payloads in descriptive keys (`{ "user": ... }`, `{ "room": ... }`).

## Authentication & Session

| Method | Path             | Description                                  | Error Codes                         |
| ------ | ---------------- | -------------------------------------------- | ----------------------------------- |
| `POST` | `/auth/register` | Create user & issue access token.            | `email_in_use`, `validation_failed` |
| `POST` | `/auth/login`    | Authenticate existing account.               | `invalid_credentials`               |
| `POST` | `/auth/refresh`  | Exchange refresh token / cookie for new JWT. | `unauthorized`, `token_expired`     |

### Example — Register

```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "mentor@example.org",
  "password": "Secret123",
  "displayName": "Mentor"
}
```

## Profile

| Method | Path                | Description                                               | Error Codes                                                                       |
| ------ | ------------------- | --------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `GET`  | `/profile`          | Fetch authenticated profile.                              | `unauthorized`                                                                    |
| `PUT`  | `/profile`          | Update display name, nickname, avatar, bio, age category. | `display_name_required`, `nickname_taken`, `bio_too_long`, `invalid_age_category` |
| `PUT`  | `/profile/email`    | Change email (requires current password).                 | `email_and_password_required`, `invalid_password`, `email_in_use`, `same_email`   |
| `PUT`  | `/profile/password` | Update password (requires current password).              | `password_required`, `password_too_short`, `invalid_password`                     |

## Rooms

| Method | Path                                           | Description                                        | Auth     |
| ------ | ---------------------------------------------- | -------------------------------------------------- | -------- |
| `GET`  | `/rooms`                                       | List recent rooms (public + joined).               | Optional |
| `POST` | `/rooms`                                       | Create room with optional config patch.            | Required |
| `GET`  | `/rooms/:roomId`                               | Fetch summary (config, players, status).           | Member   |
| `GET`  | `/rooms/:roomId/state`                         | Retrieve cached `RoomStatePayload`.                | Member   |
| `POST` | `/rooms/:roomId/join`                          | Join by id or invite code.                         | Required |
| `POST` | `/rooms/:roomId/leave`                         | Leave room; returns updated room or `null`.        | Required |
| `POST` | `/rooms/:roomId/ready`                         | Toggle ready flag.                                 | Player   |
| `POST` | `/rooms/:roomId/start`                         | Start game when ready threshold met.               | Host     |
| `POST` | `/rooms/:roomId/pause`                         | Pause active game.                                 | Host     |
| `POST` | `/rooms/:roomId/resume`                        | Resume paused game.                                | Host     |
| `POST` | `/rooms/:roomId/end`                           | End current round/game, persist snapshot.          | Host     |
| `POST` | `/rooms/:roomId/config`                        | Update room config (limits, timers, privacy, bot). | Host     |
| `POST` | `/rooms/:roomId/delete`                        | Soft-delete room (mirrors socket event).           | Host     |
| `GET`  | `/rooms/:roomId/snapshots`                     | List stored snapshots.                             | Host     |
| `POST` | `/rooms/:roomId/snapshots`                     | Persist snapshot of current state.                 | Host     |
| `POST` | `/rooms/:roomId/snapshots/:snapshotId/restore` | Restore snapshot; invalidates caches.              | Host     |

### Join Example

```http
POST /api/rooms/room_123/join
Authorization: Bearer <token>
Content-Type: application/json

{
  "displayName": "Player One",
  "password": "secret",   // optional for private rooms
  "role": "PLAYER"
}
```

Possible errors: `room_not_found`, `room_full`, `password_required`, `invalid_password`, `spectators_not_allowed`.

## Round Fallback Endpoints

Socket transport is primary; use these REST fallbacks when websockets are unavailable.

| Method | Path                          | Description                               | Error Codes                                                              |
| ------ | ----------------------------- | ----------------------------------------- | ------------------------------------------------------------------------ |
| `POST` | `/rooms/:roomId/round/ensure` | Ensure a live `RoundSession` (host only). | `room_not_found`, `forbidden`                                            |
| `POST` | `/rooms/:roomId/round/answer` | Submit answer (`text`, attachments).      | `round_not_started`, `round_not_accepting_answers`, `player_not_in_room` |
| `POST` | `/rooms/:roomId/round/vote`   | Submit vote (`answerId`, `value`).        | `invalid_vote_value`, `round_not_accepting_votes`, `self_vote_forbidden` |
| `POST` | `/rooms/:roomId/round/phase`  | Manually advance/override phase.          | `round_transition_invalid`, `forbidden`                                  |

Responses mirror socket payloads defined in `packages/shared/src/types/rooms` and `.../round`.

## Cards & Content

| Method | Path             | Description                                    | Auth                   |
| ------ | ---------------- | ---------------------------------------------- | ---------------------- |
| `GET`  | `/cards`         | Query cards (filters: locale, category, tags). | Optional               |
| `GET`  | `/cards/:cardId` | Fetch card with choices.                       | Optional               |
| `POST` | `/cards`         | Create or update card (moderator role).        | Requires elevated role |

## Health & Diagnostics

| Method | Path      | Description                |
| ------ | --------- | -------------------------- |
| `GET`  | `/health` | Liveness + build metadata. |

## Shared Error Codes

Common error codes used across domains:

`unauthorized`, `forbidden`, `room_not_found`, `player_not_in_room`, `room_full`, `not_enough_players`, `room_not_in_lobby`, `room_not_active`, `validation_failed`, `invalid_player_limits`, `round_not_started`, `round_mismatch`, `round_transition_invalid`, `answer_id_required`, `vote_already_cast`.

Document new codes here whenever backend services emit them.
