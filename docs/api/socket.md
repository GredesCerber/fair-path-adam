# Socket.IO Contract

Latest agreed socket contract between frontend and backend. Keep it aligned with `packages/shared/src/types/socket.ts` and backend socket handlers.

## Connection & Auth

- Namespace: `/game` (default). Clients connect via `io(BASE_URL, { auth: { token, userId? } })`.
- Backend verifies JWT, resolves `userId`, and stores it in `socket.data.userId`.
- Optional `sessionId` may be supplied to aid reconnect logic.
- Token refresh happens through `auth:refresh` without reconnecting; server updates `socket.auth.token`.
- On auth failure, server emits `{ code: 'unauthorized' }` and disconnects.

## Ack Shape

All client → server events use the same acknowledgement envelope:

```ts
type Ack<T> = { ok: true; data: T } | { ok: false; error: SocketErrorPayload };
```

Server also emits `error` events with the same payload for out-of-band failures.

## Client → Server Events

### Room Management

| Event                | Payload                       | Success Ack                |
| -------------------- | ----------------------------- | -------------------------- |
| `room:create`        | `CreateRoomCommand`           | `RoomStatePayload`         |
| `room:join`          | `JoinRoomCommand`             | `RoomStatePayload`         |
| `room:leave`         | `LeaveRoomCommand`            | `void`                     |
| `room:list`          | `{ filter?: RoomListFilter }` | `RoomListPayload`          |
| `room:ready`         | `ToggleReadyCommand`          | `void`                     |
| `room:start`         | `StartRoomCommand`            | `RoomStatePayload`         |
| `room:config:update` | `UpdateRoomConfigCommand`     | `RoomConfigChangedPayload` |
| `room:transfer-host` | `TransferHostCommand`         | `void`                     |
| `room:delete`        | `DeleteRoomCommand`           | `RoomDeletedPayload`       |

### Round & Voting

| Event                  | Payload                    | Success Ack                |
| ---------------------- | -------------------------- | -------------------------- |
| `round:sync`           | `RoundSyncRequest`         | `RoundState`               |
| `round:phase:advance`  | `AdvanceRoundPhaseCommand` | `RoundPhaseChangedPayload` |
| `round:timer:override` | `OverrideTimerCommand`     | `void`                     |
| `answer:submit`        | `SubmitAnswerCommand`      | `AnswerSubmittedPayload`   |
| `answer:retract`       | `RetractAnswerCommand`     | `void`                     |
| `vote:submit`          | `SubmitVoteCommand`        | `VotesUpdatedPayload`      |

### Game Engine

| Event                | Payload               | Success Ack        |
| -------------------- | --------------------- | ------------------ |
| `game:sync`          | `GameSyncRequest`     | `GameStatePayload` |
| `game:submit-choice` | `SubmitChoiceRequest` | `GameStatePayload` |

### Sync & Utility

| Event            | Payload                    | Success Ack                           |
| ---------------- | -------------------------- | ------------------------------------- |
| `sync:request`   | `SyncRequestPayload`       | `SyncBundlePayload`                   |
| `auth:refresh`   | `AuthRefreshCommand`       | `void`                                |
| `heartbeat:ping` | `{ lastEventId?: string }` | `{ now: string; latencyMs?: number }` |

Common error codes: `unauthorized`, `room_not_found`, `player_not_in_room`, `room_full`, `round_not_started`, `round_transition_invalid`, `validation_failed`.

## Server → Client Events

| Event                    | Payload                                     | Channel                                 |
| ------------------------ | ------------------------------------------- | --------------------------------------- |
| `room:state`             | `RoomStatePayload`                          | `room:<roomId>`                         |
| `room:timeline`          | `RoomTimelineEvent[]`                       | `room:<roomId>`                         |
| `room:config-changed`    | `RoomConfigChangedPayload`                  | `room:<roomId>`                         |
| `room:player-joined`     | `RoomPlayerEventPayload`                    | `room:<roomId>`                         |
| `room:player-status`     | `RoomPlayerStatusPayload`                   | `room:<roomId>`                         |
| `room:deleted`           | `RoomDeletedPayload`                        | `room:<roomId>` + host personal channel |
| `round:state`            | `RoundState`                                | `round:<roomId>:<roundId>`              |
| `round:phase-changed`    | `RoundPhaseChangedPayload`                  | `room:<roomId>`                         |
| `round:answer-submitted` | `AnswerSubmittedPayload`                    | `round:<roomId>:<roundId>`              |
| `round:votes-updated`    | `VotesUpdatedPayload`                       | `round:<roomId>:<roundId>`              |
| `round:results`          | `RoundResultsPayload`                       | `room:<roomId>`                         |
| `round:next-host`        | `RoundNextHostPayload`                      | `room:<roomId>`                         |
| `game:state`             | `GameStatePayload`                          | `room:<roomId>`                         |
| `game:finished`          | `GameFinishedPayload`                       | `room:<roomId>`                         |
| `system:notice`          | `RoomConfigSnapshot` or other notifications | `user:<userId>`                         |
| `error`                  | `SocketErrorPayload`                        | Direct to socket                        |

## Sync Bundle

`sync:request` returns the canonical bundle for clients recovering from reconnects:

```ts
interface SyncBundlePayload {
  room: RoomStatePayload;
  round?: RoundState;
  game?: GameStatePayload;
  timeline?: RoomTimelineEvent[]; // events after provided lastEventId
  pendingTimers: RoomTimerInfo[]; // mirrors server timers
  automation?: RoundAutomationSnapshot[]; // queued bot actions
}
```

Clients should cache `RoomStatePayload.lastEventId` and supply it via `SyncRequestPayload.lastEventId` so the server can stream only new timeline entries.

## Room Cleanup Metadata

- `RoomStatePayload.cleanup` (optional) surfaces the current auto-cleanup rules so Room UI V2 can warn hosts before a stale room is purged.
- Fields:
  - `enabled`: mirrors `ROOM_AUTOCLEAN_ENABLED` flag.
  - `idleTimeoutMinutes` / `idleTimeoutMs`: effective inactivity window applied by the backend.
  - `humanCount` / `activeHumanCount`: number of non-bot participants and how many are currently ACTIVE (not LEFT/DISCONNECTED).
  - `lastHumanActivityAt`: timestamp of the last human action seen by the server.
  - `inactiveSince`: populated when all humans are idle/disconnected (the reference timestamp used for cleanup checks).
  - `expiresAt`: when the room becomes eligible for automatic deletion if no new human activity happens (null when humans are active or cleanup disabled).
- Clients can treat `cleanup.expiresAt` as a soft deadline to prompt reconnections or user activity; backend still enforces final deletion through `roomCleanupService`.

## Versioning & Compatibility

- Socket version guarded by constant in `packages/shared/src/config/socketVersion.ts`.
- Backend rejects connections with mismatched version via ack `{ ok: false, error: { code: 'version_mismatch' } }`.
- Update this document and shared types together when introducing new events or changing payloads.

## Diagnostics

- `heartbeat:ping` is used both for latency tracking and presence. Frontend should send it every 30 seconds.
- All errors are logged with `roomId`, `userId`, `event`, `payload` for observability.
- When a client detects repeated `forbidden`/`unauthorized`, surface a logout action in the UI.
