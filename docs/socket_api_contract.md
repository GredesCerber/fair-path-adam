# Socket.IO API Contract (Draft)

This draft captures the real-time contract between the frontend client and the backend Socket.IO gateway. The goal is to keep the payloads aligned with the shared TypeScript types stored in `@fairpath/shared` and to support deterministic handling of game-room lifecycle events.

## 1. Connection & Authentication

| Step | Direction | Event / Action | Payload | Notes |
| --- | --- | --- | --- | --- |
| 1 | client → server | `auth` handshake | `{
  accessToken: string; // JWT from REST login
  reconnectToken?: string; // optional session token from previous connection
}` | Sent immediately after `connect`. Session is rejected if token is invalid. |
| 2 | server → client | `auth:ok` | `{
  user: AuthenticatedUserSnapshot;
  sessionId: string;
  reconnectToken?: string;
}` | Confirms authentication and communicates the active session ID. |
| 3 | server → client | `auth:error` | `SocketErrorPayload` | Emitted when JWT is invalid/expired. Server also disconnects the socket. |

- **Acknowledgements**: Client should wait for either `auth:ok` or `auth:error` before emitting room/game events.
- **Replay**: When `reconnectToken` is provided, subsequent connections can skip JWT if the token is still valid (server must verify it against Redis state).

## 2. Room Lifecycle

### Client → Server

| Event | Payload | Ack |
| --- | --- | --- |
| `room:join` | `{
  roomId?: string;
  code?: string;
  role?: "PLAYER" | "SPECTATOR";
  displayName?: string;
  password?: string | null;
}` | `SocketAck<{ room: Room; state: RoomStatePayload; }>` |
| `room:leave` | `{
  roomId: string;
}` | `SocketAck<{ roomId: string; }>` |
| `room:ready` | `{
  roomId: string;
  ready: boolean;
}` | `SocketAck<{ room: Room; }>` |
| `room:start` | `{
  roomId: string;
}` | `SocketAck<{ room: Room; timeline: RoomTimelineEvent[]; }>` |
| `room:config:update` | `{
  roomId: string;
  patch: RoomConfigPatch;
}` | `SocketAck<{ room: Room; }>` |
| `room:sync` | `{
  roomId: string;
  lastEventId?: string;
}` | `SocketAck<{ state: RoomStatePayload; }>` |

### Server → Client Broadcasts

| Event | Payload |
| --- | --- |
| `room:state` | `RoomStatePayload` |
| `room:timeline:event` | `RoomTimelineEvent` |
| `room:player:joined` | `RoomPlayerEventPayload` |
| `room:player:left` | `RoomPlayerEventPayload` |
| `room:phase` | `RoomPhaseChangedPayload` |
| `room:config` | `RoomConfigChangedPayload` |
| `room:error` | `SocketErrorPayload & { roomId: string; }` |

- Timeline events now cover `room_created`, `player_joined`, `player_left`, `config_updated`, `response_submitted`, `vote_submitted`, `score_applied`, `room_finished`, `snapshot_restored`, `round_finished`, `room_paused`, and `room_resumed`.

- **Ordering**: Events carry a monotonically increasing `lastEventId`. Clients should persist it and request missed entries via `room:sync`.
- **Room membership**: Server maintains socket rooms keyed by `room:<roomId>` to scope broadcasts.

## 3. Gameplay Loop

### Client → Server

| Event | Payload | Ack |
| --- | --- | --- |
| `game:response:submit` | `{
  roomId: string;
  responseText: string;
  attachments?: string[];
}` | `SocketAck<{ answerId: string; submittedAt: string; }>` |
| `game:vote:submit` | `{
  roomId: string;
  answerId: string;
  value: "APPROVE" | "REJECT";
  comment?: string | null;
}` | `SocketAck<{ tally: VoteTally; }>` |
| `game:move:apply` | `{
  roomId: string;
  moveId: string;
}` | `SocketAck<{ state: RoomStatePayload; }>` |
| `game:move:rollback` | `{
  roomId: string;
  moveId: string;
  reason?: string;
}` | `SocketAck<{ state: RoomStatePayload; }>` |

### Server → Client Broadcasts

| Event | Payload |
| --- | --- |
| `game:turn` | `TurnAssignedPayload` |
| `game:response` | `ResponseReceivedPayload` |
| `game:vote` | `RoomVoteUpdatedPayload` |
| `game:score` | `RoundScoredPayload` |
| `game:finished` | `GameFinishedPayload` |
| `game:error` | `SocketErrorPayload & { roomId: string; }` |

- **Debounce**: Server coalesces repeated votes before broadcasting `game:vote` updates (to avoid flooding clients).
- **Snapshots**: After `game:score`, backend persists a `GameSnapshot` and emits `room:timeline:event` of type `score_applied`.

## 4. Error Handling

All acknowledgements follow `SocketAck<T>` convention from `@fairpath/shared`:

```ts
// on client
socket.emit('room:join', payload, (ack: SocketAckSuccess | SocketAckError) => {
  if (!ack.ok) {
    handleError(ack.error);
    return;
  }
  hydrateRoom(ack.data.room);
});
```

| Error Code | HTTP Parity | Meaning | Recommended Client Action |
| --- | --- | --- | --- |
| `unauthorized` | 401 | JWT missing/invalid | Redirect to login, drop reconnect token |
| `room_not_found` | 404 | Target room missing | Show modal "Комната не найдена" |
| `room_full` | 409 | Room reached capacity | Offer to spectate or create new room |
| `vote_closed` | 409 | Voting window expired | Refresh room state |
| `rate_limited` | 429 | Too many requests | Backoff using `retryAfterMs` |
| `server_error` | 500 | Unexpected failure | Display toast and prompt to retry |

## 5. Presence & Heartbeats

| Direction | Event | Payload | Interval |
| --- | --- | --- | --- |
| server → client | `presence:ping` | `{ timestamp: number; }` | every 20s |
| client → server | `presence:pong` | `{ timestamp: number; latencyMs?: number; }` | immediately after ping |

If the server misses 3 consecutive `pong` responses, the socket is marked offline and a `room:player:left` broadcast is emitted with `status = "DISCONNECTED"`.

## 6. Versioning

- Include `socket.io` namespace version via query parameter `?v=1`.
- Increment version whenever payloads change. Server should reject mismatched versions with `auth:error` (`code = "client_outdated"`).

## 7. Open Questions

1. Do moderators require separate events (e.g. `room:moderate`)?
2. Should reconnect tokens expire after a fixed TTL or be invalidated on logout? 
3. How does the game engine expose deterministic RNG seeds over the socket (part of `game:turn` payload or separate event)?

Feedback from backend, frontend, and UX teams is requested before moving the contract to `docs/api_overview.md`.
