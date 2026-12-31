import type http from 'http';
import { Server, Socket } from 'socket.io';
import type {
  ClientToServerEvents,
  InterServerEvents,
  ServerToClientEvents,
  SocketAck,
  SocketErrorPayload,
  RoomConfigChangedPayload,
  RoomPhaseChangedPayload,
  RoomStatePayload,
  GameRoundLifecycleEventPayload,
  GameRoundResultsEventPayload,
  GameStatsCommittedPayload,
} from '@fairpath/shared';
import {
  createRoom,
  joinRoom,
  leaveRoom,
  toggleReady,
  startRoom,
  getRoomState,
  updateRoomConfig,
  listRooms,
  deleteRoom,
  commitFinalScoreboard,
  markPlayerDisconnected,
  setAwayCheck,
  touchDisconnectedPlayer,
  transferHost,
} from '../services/roomService';
import {
  commitGameFlowFinalResults,
  endGameFlowRound,
  getFlowPlayerId,
  getFlowState,
  nextGameFlowRound,
  onGameFlowEvent,
  setPresenceCheck,
  startGameFlowRound,
  submitGameFlowAnswer,
  submitGameFlowRating,
  syncGameFlowState,
} from '../services/gameFlowService';
import { projectRound, projectState } from '../server/visibility';
import { extractAccessTokenFromHeaders, verifyAccessToken } from '../lib/jwt';
import type { AccessTokenClaims } from '../lib/jwt';
import { frontendOrigin } from '../config/origin';
import {
  LIMITS,
  clearAttempts,
  refundAttempt,
  takeAttempt,
} from '../lib/rateLimit';

type SocketData = {
  userId?: string;
  email?: string;
  sessionId?: string | null;
  roles?: string[];
  lastHeartbeatAt?: number;
  /** Rooms whose page this tab has closed without leaving them. */
  awayFrom?: Set<string>;
};

type TypedServer = Server<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;
type TypedSocket = Socket<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;

const MAX_ANSWER_LENGTH = 500;

// Events of the earlier round engine, board game and appeals. The web client
// does not use them, so they are refused instead of being left open.
const UNSUPPORTED_EVENTS = [
  'auth:refresh',
  'answer:submit',
  'answer:retract',
  'vote:submit',
  'round:appeal',
  'round:appeal:resolve',
  'round:appeal:comment',
  'round:appeal:vote',
  'round:appeal:advance',
  'round:phase:advance',
  'round:sync',
  'round:timer:override',
  'room:transfer-host',
  'game:appeal',
  'game:appeal:start',
  'game:appeal:comment',
  'game:appeal:vote',
  'game:appeal:advance',
  'game:appeal:resolve',
  'game:submit-choice',
  'game:sync',
  'sync:request',
] as const;

// Socket.IO handlers for the room lifecycle and the game round.
export function registerSocketServer(server: http.Server) {
  const io: TypedServer = new Server<
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData
  >(server, {
    cors: { origin: frontendOrigin(), credentials: true },
    maxHttpBufferSize: 100_000,
  });

  // Every player gets their own view of the round, so nothing is broadcast.
  onGameFlowEvent('game:flowState', ({ roomId }) => {
    const state = getFlowState(roomId);
    if (!state) return;
    for (const id of io.sockets.adapter.rooms.get(roomId) ?? []) {
      const socket = io.sockets.sockets.get(id);
      const userId = socket?.data.userId;
      if (!socket || !userId) continue;
      socket.emit('game:flowState', {
        roomId,
        state: projectState(state, getFlowPlayerId(roomId, userId)),
      });
    }
  });

  onGameFlowEvent('game:finalResults', ({ roomId, results }) => {
    void commitResults(io, roomId, results.scoreboard).catch((error) => {
      console.error('[socket] failed to commit final results', error);
    });
  });

  setAwayCheck((roomId, userId) =>
    [...io.sockets.sockets.values()].some(
      ({ data }) => data.userId === userId && data.awayFrom?.has(roomId),
    ),
  );

  // A host who drops out would leave the others waiting: after a pause long
  // enough for a page reload, the role passes to a player who is still here.
  const hostChecks = new Map<string, NodeJS.Timeout>();
  const connectedUsers = (roomId: string) =>
    new Set(
      [...(io.sockets.adapter.rooms.get(roomId) ?? [])].flatMap(
        (id) => io.sockets.sockets.get(id)?.data.userId ?? [],
      ),
    );
  setPresenceCheck((roomId, userId) => connectedUsers(roomId).has(userId));
  const scheduleHostCheck = (roomId: string) => {
    clearTimeout(hostChecks.get(roomId));
    const timer = setTimeout(
      () => {
        hostChecks.delete(roomId);
        void transferHost(roomId, connectedUsers(roomId))
          .then(async (changed) => {
            if (changed) await emitRoomState(io, roomId);
          })
          .catch((error) => {
            console.warn('[socket] host transfer failed', error);
          });
      },
      Number(process.env.HOST_GRACE_MS) || 15_000,
    );
    timer.unref();
    hostChecks.set(roomId, timer);
  };

  // The joins, page exits and disconnections of one person take effect one
  // after another, in all their tabs: otherwise a tab that is just entering a
  // room could be overlooked when another one leaves it.
  const turns = new Map<string, Promise<void>>();
  const takeTurn = async (socket: TypedSocket): Promise<() => void> => {
    const key = socket.data.userId ?? socket.id;
    const previous = turns.get(key);
    let endTurn!: () => void;
    const turn = new Promise<void>((resolve) => {
      endTurn = resolve;
    });
    turns.set(key, turn);
    await previous;
    // A request that hangs must not hold up the next ones for good.
    const limit = setTimeout(
      endTurn,
      Number(process.env.TURN_LIMIT_MS) || 10_000,
    );
    limit.unref();
    return () => {
      clearTimeout(limit);
      endTurn();
      if (turns.get(key) === turn) turns.delete(key);
    };
  };

  io.on('connection', (socket) => {
    hydrateSocketIdentity(socket);

    // The player is gone from a room unless another tab of theirs is still in it.
    const markAbsent = async (roomId: string) => {
      const userId = socket.data.userId;
      if (!userId) return;
      const otherTab = [...(io.sockets.adapter.rooms.get(roomId) ?? [])].some(
        (id) =>
          id !== socket.id &&
          io.sockets.sockets.get(id)?.data.userId === userId,
      );
      if (otherTab) return;
      try {
        if (!(await markPlayerDisconnected(roomId, userId))) return;
        const { room } = await emitRoomState(io, roomId);
        if (room.hostId === userId) scheduleHostCheck(roomId);
      } catch (error) {
        console.warn('[socket] disconnect handler failed', error);
      }
    };

    // 'disconnecting', not 'disconnect': the socket is still in its rooms here.
    socket.on('disconnecting', async () => {
      const rooms = [...socket.rooms].filter((id) => id !== socket.id);
      const endTurn = await takeTurn(socket);
      try {
        for (const roomId of rooms) await markAbsent(roomId);
        const { userId, awayFrom } = socket.data;
        for (const roomId of awayFrom ?? []) {
          if (userId) await touchDisconnectedPlayer(roomId, userId);
        }
      } catch (error) {
        console.warn('[socket] disconnect handler failed', error);
      } finally {
        endTurn();
      }
    });

    // The page of the room was closed, but the tab keeps its connection.
    socket.on('room:away', async (payload, ack) => {
      const endTurn = await takeTurn(socket);
      try {
        const { roomId } = payload;
        if (socket.rooms.has(roomId) && roomId !== socket.id) {
          await socket.leave(roomId);
          (socket.data.awayFrom ??= new Set()).add(roomId);
          await markAbsent(roomId);
        }
        sendAckVoid(ack);
      } catch (err) {
        handleSocketError(socket, ack, err, 'away_failed');
      } finally {
        endTurn();
      }
    });

    socket.on('heartbeat:ping', (_payload, ack) => {
      const now = Date.now();
      socket.data.lastHeartbeatAt = now;
      sendAck(ack, { now: new Date(now).toISOString() });
    });

    for (const event of UNSUPPORTED_EVENTS) {
      (socket.on as (name: string, fn: (...args: unknown[]) => void) => void)
        .call(socket, event, (...args: unknown[]) => {
          handleSocketError(
            socket,
            args[args.length - 1] as SocketAck<unknown>,
            unsupportedOperationError('not_supported'),
            'not_supported',
          );
        });
    }

    socket.on('room:create', async (payload, ack) => {
      try {
        const hostUserId = requireUserId(socket);
        const room = await createRoom({
          name: String(payload.name ?? '').trim().slice(0, 60) || 'Room',
          config: payload.config,
          hostUserId,
        });
        socket.join(room.id);
        const state = await emitRoomState(io, room.id);
        if (state.timeline) {
          socket.emit('room:timeline', state.timeline);
        }
        sendAck(ack, state);
      } catch (err) {
        handleSocketError(socket, ack, err, 'create_failed');
      }
    });

    socket.on('room:join', async (payload, ack) => {
      const endTurn = await takeTurn(socket);
      try {
        const userId = requireUserId(socket);
        // lookupRoom ignores the case of a code, so the counter must too.
        const target = String(payload.roomId || payload.code || '')
          .trim()
          .toUpperCase();
        const address = socket.handshake.address;
        const attempt = payload.password ? `${address} ${target}` : null;
        if (
          attempt &&
          (!takeAttempt(LIMITS.roomPasswordAddress, address) ||
            !takeAttempt(LIMITS.roomPassword, attempt))
        ) {
          throw new Error('too_many_attempts');
        }
        const room = await joinRoom({
          roomId: payload.roomId,
          code: payload.code,
          role: payload.role,
          password: payload.password,
          displayName: payload.displayName?.slice(0, 40),
          userId,
        });
        if (attempt) {
          refundAttempt(LIMITS.roomPasswordAddress, address);
          clearAttempts(LIMITS.roomPassword, attempt);
        }
        socket.join(room.id);
        socket.data.awayFrom?.delete(room.id);
        // The connection may have closed while the join was under way.
        if (!socket.connected) await markAbsent(room.id);
        const state = await emitRoomState(io, room.id);
        if (state.timeline) {
          socket.emit('room:timeline', state.timeline);
        }
        await sendFlowState(socket, room.id);
        sendAck(ack, state);
        const { hostId } = state.room;
        if (hostId && !connectedUsers(room.id).has(hostId)) {
          scheduleHostCheck(room.id);
        }
      } catch (err) {
        handleSocketError(socket, ack, err, 'join_failed');
      } finally {
        endTurn();
      }
    });

    socket.on('room:leave', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        const result = await leaveRoom({ roomId: payload.roomId, userId });
        socket.data.awayFrom?.delete(payload.roomId);
        if (result.deleted) {
          io.to(payload.roomId).emit('room:deleted', result.deleted);
          io.in(payload.roomId).socketsLeave(payload.roomId);
          socket.leave(payload.roomId);
        } else if (result.room) {
          socket.leave(result.room.id);
          await emitRoomState(io, result.room.id);
        }
        sendAckVoid(ack);
      } catch (err) {
        handleSocketError(socket, ack, err, 'leave_failed');
      }
    });

    socket.on('room:delete', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        const result = await deleteRoom({ roomId: payload.roomId, userId });
        io.to(payload.roomId).emit('room:deleted', result);
        io.in(payload.roomId).socketsLeave(payload.roomId);
        sendAck(ack, result);
      } catch (err) {
        handleSocketError(socket, ack, err, 'delete_failed');
      }
    });

    socket.on('room:ready', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        const room = await toggleReady({
          roomId: payload.roomId,
          userId,
          ready: payload.ready,
        });
        await emitRoomState(io, room.id);
        sendAckVoid(ack);
      } catch (err) {
        handleSocketError(socket, ack, err, 'ready_failed');
      }
    });

    socket.on('room:start', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        const room = await startRoom({ roomId: payload.roomId, userId });
        const state = await emitRoomState(io, room.id);
        const phasePayload: RoomPhaseChangedPayload = {
          roomId: room.id,
          phase: state.room.phase as RoomPhaseChangedPayload['phase'],
          phaseVersion: state.phaseVersion,
          timers: state.timers,
        };
        io.to(room.id).emit('room:phase-changed', phasePayload);
        sendAck(ack, state);
      } catch (err) {
        // The players may have missed the state of a room that already runs.
        if ((err as Error).message === 'room_already_started') {
          await emitRoomState(io, payload.roomId).catch((error) => {
            console.warn('[socket] room state not sent', error);
          });
        }
        handleSocketError(socket, ack, err, 'start_failed');
      }
    });

    socket.on('room:list', async (_payload, ack) => {
      try {
        const rooms = await listRooms();
        sendAck(ack, { rooms });
      } catch (err) {
        handleSocketError(socket, ack, err, 'list_failed');
      }
    });

    socket.on('room:config:update', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        const room = await updateRoomConfig({
          roomId: payload.roomId,
          patch: payload.patch,
          userId,
        });
        const state = await emitRoomState(io, room.id);
        if (!state.room.config) {
          throw Object.assign(new Error('config_unavailable'), {
            code: 'config_unavailable',
          });
        }
        const isPrivate = Boolean(
          typeof state.room.isPrivate === 'boolean'
            ? state.room.isPrivate
            : state.room.config?.privacy === 'PRIVATE',
        );
        const passwordChanged = Boolean(
          payload?.patch &&
            Object.prototype.hasOwnProperty.call(payload.patch, 'password'),
        );
        const configPayload: RoomConfigChangedPayload = {
          roomId: room.id,
          config: state.room.config as RoomConfigChangedPayload['config'],
          isPrivate,
          passwordChanged,
        };
        io.to(room.id).emit('room:config-changed', configPayload);
        sendAck(ack, configPayload);
      } catch (err) {
        handleSocketError(socket, ack, err, 'config_update_failed');
      }
    });

    socket.on('game:startRound', async (payload, ack) => {
      try {
        await assertHostUser(payload.roomId, requireUserId(socket));
        await assertInProgress(payload.roomId);
        const result = await startGameFlowRound(payload.roomId);
        sendAck(ack, viewFor(socket, result));
      } catch (err) {
        handleSocketError(socket, ack, err, 'game_start_round_failed');
      }
    });

    socket.on('game:endRound', async (payload, ack) => {
      try {
        await assertHostUser(payload.roomId, requireUserId(socket));
        const result = endGameFlowRound(payload.roomId);
        const response: GameRoundResultsEventPayload =
          'roundScoreboard' in result
            ? result
            : {
                roomId: result.roomId,
                round: result.round,
                scoreboard: result.scoreboard,
                roundScoreboard: result.round.scores ?? [],
              };
        sendAck(ack, viewFor(socket, response));
      } catch (err) {
        handleSocketError(socket, ack, err, 'game_end_round_failed');
      }
    });

    socket.on('game:nextRound', async (payload, ack) => {
      try {
        await assertHostUser(payload.roomId, requireUserId(socket));
        const result = await nextGameFlowRound(payload.roomId);
        sendAck(
          ack as SocketAck<GameRoundLifecycleEventPayload | null> | undefined,
          result ? viewFor(socket, result) : null,
        );
      } catch (err) {
        handleSocketError(socket, ack, err, 'game_next_round_failed');
      }
    });

    socket.on('game:submitAnswer', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        await assertPlayerMembership(payload.roomId, userId, payload.playerId);
        const text = typeof payload.text === 'string' ? payload.text.trim() : '';
        if (!text || text.length > MAX_ANSWER_LENGTH) {
          throw Object.assign(new Error('invalid_answer'), {
            code: 'invalid_answer',
          });
        }
        const result = submitGameFlowAnswer(
          payload.roomId,
          payload.playerId,
          text,
        );
        sendAck(ack, viewFor(socket, result));
      } catch (err) {
        handleSocketError(socket, ack, err, 'game_submit_answer_failed');
      }
    });

    socket.on('game:submitRating', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        await assertPlayerMembership(
          payload.roomId,
          userId,
          payload.reviewerId,
        );
        const result = submitGameFlowRating(payload);
        sendAck(ack, viewFor(socket, result));
      } catch (err) {
        handleSocketError(socket, ack, err, 'game_submit_rating_failed');
      }
    });

    // Results are committed automatically when the last round ends; this is
    // only a retry for the host and fails once they have been committed.
    socket.on('game:finalize', async (payload, ack) => {
      try {
        await assertHostUser(payload.roomId, requireUserId(socket));
        const state = getFlowState(payload.roomId);
        const committed = await commitResults(
          io,
          payload.roomId,
          state?.finalResults?.scoreboard ?? [],
        );
        sendAck(
          ack as SocketAck<GameStatsCommittedPayload> | undefined,
          committed,
        );
      } catch (err) {
        handleSocketError(socket, ack, err, 'game_finalize_failed');
      }
    });

    socket.on('game:syncFlow', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        assertJoined(socket, payload.roomId);
        const { roomId, state } = await syncGameFlowState(payload.roomId);
        sendAck(ack, {
          roomId,
          state: projectState(state, getFlowPlayerId(roomId, userId)),
        });
      } catch (err) {
        handleSocketError(socket, ack, err, 'game_sync_flow_failed');
      }
    });
  });

  return io;
}

async function commitResults(
  io: TypedServer,
  roomId: string,
  scoreboard: Parameters<typeof commitFinalScoreboard>[1],
): Promise<GameStatsCommittedPayload> {
  // Throws when already committed, so statistics are counted once.
  const committed = await commitGameFlowFinalResults(roomId, (committedAt) =>
    commitFinalScoreboard(roomId, scoreboard, committedAt),
  );
  await emitRoomState(io, roomId);
  return committed;
}

async function sendFlowState(socket: TypedSocket, roomId: string) {
  const userId = socket.data.userId;
  const state = getFlowState(roomId);
  if (!userId || !state) return;
  socket.emit('game:flowState', {
    roomId,
    state: projectState(state, getFlowPlayerId(roomId, userId)),
  });
}

function viewFor<
  T extends { roomId: string; round: GameRoundResultsEventPayload['round'] },
>(socket: TypedSocket, payload: T): T {
  const viewer = socket.data.userId
    ? getFlowPlayerId(payload.roomId, socket.data.userId)
    : null;
  return { ...payload, round: projectRound(payload.round, viewer) };
}

function assertJoined(socket: TypedSocket, roomId: string): void {
  // Sockets enter a room only through create/join, which check the password.
  if (!socket.rooms.has(roomId)) {
    throw Object.assign(new Error('forbidden'), {
      statusCode: 403,
      code: 'forbidden',
    });
  }
}

async function assertInProgress(roomId: string): Promise<void> {
  const state = await requireRoomState(roomId);
  if (state.room.status !== 'IN_PROGRESS') {
    throw Object.assign(new Error('room_not_started'), {
      statusCode: 409,
      code: 'room_not_started',
    });
  }
}

async function emitRoomState(
  io: TypedServer,
  roomId: string,
): Promise<RoomStatePayload> {
  const state = await getRoomState(roomId);
  if (!state) {
    throw Object.assign(new Error('room_not_found'), {
      statusCode: 404,
      code: 'room_not_found',
    });
  }
  io.to(roomId).emit('room:state', state);
  io.to(roomId).emit('room:timeline', state.timeline ?? []);
  return state;
}

async function requireRoomState(roomId: string): Promise<RoomStatePayload> {
  const state = await getRoomState(roomId);
  if (!state) {
    throw Object.assign(new Error('room_not_found'), {
      statusCode: 404,
      code: 'room_not_found',
    });
  }
  return state;
}

async function assertPlayerMembership(
  roomId: string,
  userId: string,
  playerId: string,
): Promise<void> {
  const state = await requireRoomState(roomId);
  const player = state.room.players.find((item) => item.userId === userId);
  if (!player) {
    throw Object.assign(new Error('player_not_in_room'), {
      statusCode: 403,
      code: 'player_not_in_room',
    });
  }

  if (player.id !== playerId) {
    throw Object.assign(new Error('player_mismatch'), {
      statusCode: 403,
      code: 'player_mismatch',
    });
  }

  if (player.status === 'LEFT') {
    throw Object.assign(new Error('player_inactive'), {
      statusCode: 409,
      code: 'player_inactive',
    });
  }
}

async function assertHostUser(roomId: string, userId: string): Promise<void> {
  const state = await requireRoomState(roomId);
  if (state.room.hostId !== userId) {
    throw Object.assign(new Error('forbidden'), {
      statusCode: 403,
      code: 'forbidden',
    });
  }
}

// A client may send anything in place of the acknowledgement callback.
function reply<T>(
  ack: SocketAck<T> | undefined,
  response: Parameters<SocketAck<T>>[0],
) {
  if (typeof ack === 'function') ack(response);
}

function sendAck<T>(ack: SocketAck<T> | undefined, data: T) {
  reply(ack, { ok: true, data });
}

function sendAckVoid<T>(ack: SocketAck<T> | undefined) {
  reply(ack, { ok: true, data: undefined as T });
}

// The client translates codes, so only a code leaves the server: the thrown
// error's code or message when it is one of ours, otherwise the fallback.
const CODE_PATTERN = /^[a-z][a-z0-9_]*$/;

function mapError(err: unknown, fallbackCode: string): SocketErrorPayload {
  const anyError = (err ?? {}) as { message?: unknown; code?: unknown };
  const code =
    [anyError.code, anyError.message].find(
      (value): value is string =>
        typeof value === 'string' && CODE_PATTERN.test(value),
    ) ?? fallbackCode;
  if (code === fallbackCode) {
    console.warn(`[socket] ${fallbackCode}`, err);
  }
  return { code, message: code };
}

function handleSocketError(
  socket: TypedSocket,
  ack: SocketAck<any> | undefined,
  err: unknown,
  fallbackCode: string,
) {
  const payload = mapError(err, fallbackCode);
  reply(ack, { ok: false, error: payload });
  socket.emit('error', payload);
}

function unsupportedOperationError(code: string): Error {
  return Object.assign(new Error(code), { statusCode: 501, code });
}

function applySocketIdentity(
  socket: TypedSocket,
  claims: AccessTokenClaims,
  sessionId: string | null,
): void {
  socket.data = socket.data ?? {};
  socket.data.userId = claims.userId;
  socket.data.email = claims.email;
  socket.data.sessionId = sessionId;
  socket.data.roles = Array.isArray(claims.roles) ? claims.roles : [];
}

function resolveSocketToken(socket: TypedSocket): string | null {
  const authToken = socket.handshake.auth?.token;
  if (typeof authToken === 'string' && authToken.trim().length > 0) {
    return authToken;
  }

  const authorization = normalizeHeaderValue(
    socket.handshake.headers?.authorization,
  );
  const cookie = normalizeHeaderValue(socket.handshake.headers?.cookie);

  return extractAccessTokenFromHeaders({ authorization, cookie });
}

function normalizeHeaderValue(value?: string | string[]): string | undefined {
  if (!value) {
    return undefined;
  }
  if (Array.isArray(value)) {
    return value.find(
      (item) => typeof item === 'string' && item.trim().length > 0,
    );
  }
  return value;
}

function requireUserId(socket: TypedSocket): string {
  const userId = socket.data?.userId;
  if (!userId) {
    throw Object.assign(new Error('unauthorized'), {
      statusCode: 401,
      code: 'unauthorized',
    });
  }
  return userId;
}

function hydrateSocketIdentity(socket: TypedSocket) {
  if (socket.data?.userId) {
    return;
  }

  const token = resolveSocketToken(socket);
  if (!token) {
    return;
  }

  try {
    const claims = verifyAccessToken(token);
    applySocketIdentity(socket, claims, claims.sessionId ?? null);
  } catch (error) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn('[socket] failed to hydrate identity', error);
    }
  }
}
