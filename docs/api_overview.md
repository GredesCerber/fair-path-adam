# FairPathAdam API Overview

This document summarizes the public REST endpoints that the frontend and external clients can consume. All endpoints are mounted under the `/api` prefix on the backend service.

## Base Conventions

- **Base URL**: `http://localhost:4000/api` during local development.
- **Authentication**: Supply a JWT via the `Authorization: Bearer <token>` header or an `accessToken` cookie (set on successful login). Authenticated endpoints are marked as such below.
- **Content Types**: Requests use `application/json`. The backend also accepts `application/x-www-form-urlencoded` payloads for auth forms.
- **Error Shape**: Failures return an HTTP status code plus a JSON body of the form `{ "error": "error_code" }`. Known codes include `invalid_credentials`, `unauthorized`, `room_not_found`, `room_full`, `invalid_category`, etc.
- **Success Shape**: Successful responses wrap data inside top-level objects, e.g. `{ "user": {...} }`, `{ "rooms": [...] }`.

## Endpoint Summary

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/health` | No | Service liveness probe. |
| POST | `/auth/register` | No | Create a new user account. |
| POST | `/auth/login` | No | Authenticate and obtain an access token. |
| POST | `/auth/refresh` | Yes | Issue a new access token for the current user. |
| GET | `/profile` | Yes | Fetch the authenticated user profile. |
| PUT | `/profile` | Yes | Update profile fields (display name, nickname, avatar, bio, age category). |
| PUT | `/profile/email` | Yes | Change email after verifying current password. |
| PUT | `/profile/password` | Yes | Update password using current password verification. |
| GET | `/rooms` | No | List the most recent rooms. |
| POST | `/rooms` | Yes | Create a room (optionally private, password-protected). |
| GET | `/rooms/:roomId` | Yes | Fetch a specific room summary. |
| GET | `/rooms/:roomId/state` | Yes | Retrieve the cached real-time state snapshot for a room. |
| POST | `/rooms/:roomId/join` | Yes | Join a room by ID or invite code. |
| POST | `/rooms/:roomId/leave` | Yes | Leave the current room. |
| POST | `/rooms/:roomId/ready` | Yes | Toggle ready status. |
| POST | `/rooms/:roomId/start` | Yes | Start the game (host only). |
| POST | `/rooms/:roomId/end` | Yes | Finish the current round (host only). |
| POST | `/rooms/:roomId/pause` | Yes | Pause the room (host only). |
| POST | `/rooms/:roomId/resume` | Yes | Resume a paused room (host only). |
| POST | `/rooms/:roomId/config` | Yes | Update room configuration (host only). |
| GET | `/rooms/:roomId/snapshots` | Yes | List persisted snapshots for the room. |
| POST | `/rooms/:roomId/snapshots` | Yes | Create a new snapshot payload. |
| POST | `/rooms/:roomId/snapshots/:snapshotId/restore` | Yes | Restore room state from a snapshot (host only). |
| GET | `/cards` | No | List prompt cards (filter by locale/category). |
| GET | `/cards/:cardId` | No | Fetch a single card. |
| POST | `/cards` | Yes | Create a new card (admin/moderator flow). |

## Authentication

### POST `/auth/register`

Creates a user record and returns an access token.

```json
// request body
{
  "email": "student@example.org",
  "password": "Secret123",
  "displayName": "Student"
}
```

```json
// success response 201
{
  "user": {
    "id": "clxyz...",
    "email": "student@example.org",
    "displayName": "Student",
    "nickname": null,
    "avatarUrl": null,
    "honestyPoints": 0,
    "fairnessPoints": 0,
    "responsibilityPoints": 0,
    "createdAt": "2025-10-27T09:15:00.000Z",
    "updatedAt": "2025-10-27T09:15:00.000Z",
    "lastLoginAt": null,
    "level": 1,
    "experiencePoints": 0,
    "gamesPlayed": 0,
    "gamesWon": 0,
    "roundsPlayed": 0,
    "reputation": 0
  },
  "accessToken": "<jwt>"
}
```

Returns `400` with `{ "error": "email and password are required" }` if mandatory fields are missing, and `409` with `{ "error": "email_in_use" }` if the email already exists.

### POST `/auth/login`

Authenticates an existing user.

```json
{
  "email": "student@example.org",
  "password": "Secret123"
}
```

`200 OK` response mirrors the register payload (user profile + `accessToken`). Fails with `401` and `{ "error": "invalid_credentials" }` when credentials mismatch.

### POST `/auth/refresh`

Requires authentication. Issues a fresh `accessToken` for the session:

```json
{
  "accessToken": "<jwt>"
}
```

## Profile

### GET `/profile`

Authenticated route returning the current profile:

```json
{
  "profile": {
    "id": "clxyz...",
    "email": "student@example.org",
    "displayName": "Student",
    "nickname": "mentor",
    "avatarUrl": "https://...",
    "bio": "",
    "ageCategory": "YOUNG_ADULT",
    "level": 3,
    "experiencePoints": 420,
    "gamesPlayed": 12,
    "honestyPoints": 18,
    "fairnessPoints": 12,
    "responsibilityPoints": 21,
    "reputation": 2,
    "lastLoginAt": "2025-10-23T20:55:00.000Z",
    "createdAt": "2025-08-14T07:31:00.000Z",
    "updatedAt": "2025-10-23T20:55:00.000Z"
  }
}
```

`404` if the user record is missing.

### PUT `/profile`

Allows updating `displayName`, `nickname`, `avatarUrl`, `bio`, `ageCategory`.

```json
{
  "displayName": "Mentor",
  "bio": "Helping others play fair",
  "ageCategory": "ADULT"
}
```

Returns `200` with the updated `profile`. Validation errors include `display_name_required`, `nickname_too_short`, `nickname_taken`, `bio_too_long`, and `invalid_age_category`.

### PUT `/profile/email`

Changes the email after verifying the current password.

```json
{
  "email": "mentor@example.org",
  "currentPassword": "Secret123"
}
```

Responses: `200` with updated `profile`; `400` (`email_and_password_required`, `same_email`), `401` (`invalid_password`), `409` (`email_in_use`).

### PUT `/profile/password`

Updates the password.

```json
{
  "currentPassword": "Secret123",
  "newPassword": "EvenMoreSecret456"
}
```

Returns `204 No Content` on success. Errors: `400` (`password_required`, `password_too_short`), `401` (`invalid_password`).

## Rooms

### GET `/rooms`

Lists recent rooms without authentication. Supports pagination in the future; currently returns the latest rooms ordered by creation time.

```json
{
  "rooms": [
    {
      "id": "clroom...",
      "code": "ABCD12",
      "name": "Saturday Session",
      "status": "LOBBY",
      "phase": "LOBBY",
      "playersCount": 4,
      "maxPlayers": 6,
      "minPlayers": 3,
      "isPrivate": false,
      "hostId": "cluser_host...",
      "hostDisplayName": "Mentor",
      "readyCount": 3,
      "readyThreshold": 3,
      "isReadyToStart": true,
      "updatedAt": "2025-10-27T09:10:00.000Z"
    }
  ]
}
```

`readyCount` считает игроков, отметивших готовность (хост засчитывается автоматически), `readyThreshold` соответствует минимальному числу готовых участников для старта, а `isReadyToStart` сигнализирует фронтенду, что хост может запускать игру прямо из списка комнат.

### POST `/rooms`

Creates a room; requires auth.

```json
{
  "name": "Saturday Session",
  "config": {
    "maxPlayers": 6,
    "roundLimit": 5,
    "privacy": "PRIVATE",
    "password": "riddle"
  }
}
```

Returns `201` with `{ "room": Room }`. The `Room` object includes config, players, and metadata. Missing `name` yields `400 { "error": "name required" }`.

### GET `/rooms/:roomId`

Requires auth. Returns `{ "room": Room }`. `404` if the room is missing.

### GET `/rooms/:roomId/state`

Requires auth. Returns `{ "state": RoomStatePayload }` pulled from Redis/in-memory snapshot. `404` when the room does not exist.

### POST `/rooms/:roomId/join`

```json
{
  "code": "ABCD12",
  "displayName": "Player One",
  "password": "riddle",
  "role": "PLAYER"
}
```

Either `roomId` (from URL) or `code` must identify the room. The response is `{ "room": Room }`. Errors: `room_not_found`, `password_required`, `invalid_password`, `room_full`, `spectators_not_allowed`.

### POST `/rooms/:roomId/leave`

Removes the player from the room and returns `{ "room": Room }` (or `null` if the room disappeared).

### POST `/rooms/:roomId/ready`

Toggle readiness.

```json
{
  "ready": true
}
```

Returns `{ "room": Room }`. Validation error when `ready` is not boolean.

### POST `/rooms/:roomId/start`

Host-only action that transitions the room to the first game phase. Response `{ "room": Room }`. Errors: `room_not_found`, `forbidden`, `players_not_ready` (future), etc.

### POST `/rooms/:roomId/end`

Hosted endpoint that marks the active round as finished. The service advances the round counter, rotates the active player when needed, appends a `round_finished` timeline event, and persists the updated snapshot.

```json
POST /rooms/clroom.../end
```

Response `{ "room": Room }`. Errors: `room_not_found`, `forbidden`, and `round_not_started` when the room never entered a live round.

### POST `/rooms/:roomId/pause`

Host-only route that pauses gameplay. Timers are stopped, the room status changes to `PAUSED`, and a `room_paused` timeline entry is recorded.

```json
POST /rooms/clroom.../pause
```

Response `{ "room": Room }`. Errors mirror the end endpoint plus `room_not_active` when the game is not running.

### POST `/rooms/:roomId/resume`

Resumes a paused room. The backend restarts timers, flips status back to `IN_PROGRESS`, and logs a `room_resumed` timeline event.

```json
POST /rooms/clroom.../resume
```

Response `{ "room": Room }`. Errors include `room_not_found`, `forbidden`, and `room_not_paused`.

### POST `/rooms/:roomId/config`

Allows the host to change configuration fields using a `RoomConfigPatch`:

```json
{
  "maxPlayers": 5,
  "turnTimerSec": 90,
  "privacy": "PUBLIC"
}
```

Response `{ "room": Room }`. Invalid patches (including wrong password formats) surface as `400` or `403` errors.

### GET `/rooms/:roomId/snapshots`

Authenticated route returning previously saved snapshots. Query parameter `limit` (default `10`, max `50`).

```json
GET /rooms/clroom.../snapshots?limit=5
```

Response:

```json
{
  "snapshots": [
    {
      "id": "clsnap...",
      "roomId": "clroom...",
      "phase": "RESPONSE_SUBMISSION",
      "roundIndex": 2,
      "state": { ... },
      "createdById": "cluser...",
      "createdAt": "2025-10-27T09:20:00.000Z"
    }
  ]
}
```

### POST `/rooms/:roomId/snapshots`

Persists an arbitrary game state snapshot.

```json
{
  "state": { "room": { ... } },
  "phase": "RESPONSE_SUBMISSION",
  "roundIndex": 2
}
```

Returns `201` with `{ "snapshot": Snapshot }`. Missing `state` yields `400 { "error": "state required" }`.

### POST `/rooms/:roomId/snapshots/:snapshotId/restore`

Host-only action that rehydrates the room to a previously saved snapshot.

```json
POST /rooms/clroom.../snapshots/clsnap.../restore
```

Success response:

```json
{
  "snapshot": {
    "id": "clsnap...",
    "roomId": "clroom...",
    "phase": "RESPONSE_SUBMISSION",
    "roundIndex": 2,
    "state": { "room": { ... }, "timeline": [...] },
    "createdById": "cluser...",
    "createdAt": "2025-10-27T09:20:00.000Z"
  },
  "state": {
    "room": { ... },
    "timeline": [...],
    "timers": { ... },
    "lastEventId": "..."
  },
  "version": 12,
  "persistedAt": "2025-10-27T09:45:00.000Z"
}
```

Errors: `403 { "error": "forbidden" }` when a non-host attempts to restore, `404 { "error": "snapshot_not_found" }` for unknown snapshots, `409 { "error": "snapshot_room_mismatch" }` if the snapshot references a different room.

## Cards

### GET `/cards`

Supports optional query parameters `locale` (string, lowercase) and `category` (`HONESTY`, `FAIRNESS`, `RESPONSIBILITY`). Returns `{ "cards": Card[] }` sorted by creation time.

### GET `/cards/:cardId`

Returns `{ "card": Card }` or `404 { "error": "card_not_found" }`.

### POST `/cards`

Authenticated creation endpoint.

```json
{
  "title": "Helping a friend",
  "body": "Your classmate forgot homework...",
  "locale": "ru",
  "category": "HONESTY",
  "difficulty": 2,
  "impactHonesty": 2,
  "impactFairness": 1,
  "impactResponsibility": 1,
  "tags": "school,friendship",
  "payload": {
    "hints": ["Подскажи честно", "Обсуди последствия"]
  }
}
```

Returns `201 { "card": Card }`. Errors: `missing_required_fields`, `invalid_category`.

## Healthcheck

### GET `/health`

Public endpoint for infrastructure probes. Returns:

```json
{
  "status": "ok"
}
```

## Socket Channels

Real-time interactions (room lifecycle, gameplay, votes) are handled over Socket.IO. Refer to `docs/socket_api_contract.md` for detailed event names, payloads, and acknowledgement semantics.
