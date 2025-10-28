import type http from 'http';
import { Server, Socket } from 'socket.io';
import type {
  ClientToServerEvents,
  InterServerEvents,
  ServerToClientEvents,
  SocketAck,
  SocketErrorPayload
} from '@fairpath/shared';
import type {
  RoomConfigChangedPayload,
  RoomPhaseChangedPayload,
  RoomStatePayload,
  RoundState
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
  syncRoomRoundPhase,
  applyRoundOutcome
} from '../services/roomService';
import {
  getGameState,
  hasGameSession,
  rollDiceForRoom,
  startGameSession,
  submitChoiceForRoom
} from '../services/gameSessionService';
import {
  ensureRoundSession,
  getRoundState as getRoundSessionState,
  submitAnswer as submitRoundAnswer,
  submitVote as submitRoundVote,
  advanceRoundPhase as advanceRoundPhaseSession,
  resolveNextHost
} from '../services/roundSessionService';

type SocketData = {
  userId?: string;
};

type TypedServer = Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>;
type TypedSocket = Socket<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>;

// Socket.IO server handlers for room lifecycle events. Emits room state snapshots and provides
// structured acknowledgements/errors matching shared socket types.
export function registerSocketServer(server: http.Server) {
  const io: TypedServer = new Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>(server, {
    cors: {
      origin: process.env.FRONTEND_URL ?? 'http://localhost:3000',
      credentials: true
    }
  });

  io.on('connection', (socket) => {
    hydrateSocketIdentity(socket);

    socket.on('room:create', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        const room = await createRoom({ name: payload.name, config: payload.config, hostUserId: userId });
        socket.join(room.id);
        const state = await emitRoomState(io, room.id);
        sendAck(ack, state);
      } catch (err) {
        handleSocketError(socket, ack, err, 'create_failed');
      }
    });

    socket.on('room:join', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        const room = await joinRoom({
          roomId: payload.roomId,
          code: payload.code,
          role: payload.role,
          password: payload.password,
          displayName: payload.displayName,
          userId
        });
        socket.join(room.id);
        const state = await emitRoomState(io, room.id);
        emitGameState(io, room.id);
    emitRoundState(io, room.id, socket);
        sendAck(ack, state);
      } catch (err) {
        handleSocketError(socket, ack, err, 'join_failed');
      }
    });

    socket.on('room:leave', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        const room = await leaveRoom({ roomId: payload.roomId, userId });
        if (room) {
          socket.leave(room.id);
          await emitRoomState(io, room.id);
          emitGameState(io, room.id);
        }
        sendAckVoid(ack);
      } catch (err) {
        handleSocketError(socket, ack, err, 'leave_failed');
      }
    });

    socket.on('room:ready', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        const room = await toggleReady({ roomId: payload.roomId, userId, ready: payload.ready });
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
          phase: (room.phase ?? 'PROMPT') as RoomPhaseChangedPayload['phase']
        };
        io.to(room.id).emit('room:phase-changed', phasePayload);
        try {
          let roundState = getRoundSessionState(room.id);
          if (!roundState) {
            roundState = await ensureRoundSession(room.id);
          }
          emitRoundState(io, room.id, undefined, roundState);
        } catch (roundError) {
          handleSocketError(socket, ack, roundError, 'round_start_failed');
          return;
        }
        try {
          const gameState = await startGameSession(room.id);
          io.to(room.id).emit('game:state', gameState);
        } catch (error) {
          handleSocketError(socket, ack, error, 'game_start_failed');
          return;
        }
        sendAckVoid(ack);
      } catch (err) {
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
        const room = await updateRoomConfig({ roomId: payload.roomId, patch: payload.patch, userId });
        const state = await emitRoomState(io, room.id);
        if (!state.room.config) {
          throw Object.assign(new Error('config_unavailable'), { code: 'config_unavailable' });
        }
        const configPayload: RoomConfigChangedPayload = {
          roomId: room.id,
          config: state.room.config as RoomConfigChangedPayload['config']
        };
        io.to(room.id).emit('room:config-changed', configPayload);
        sendAck(ack, configPayload);
      } catch (err) {
        handleSocketError(socket, ack, err, 'config_update_failed');
      }
    });

    socket.on('answer:submit', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        await assertPlayerMembership(payload.roomId, userId, payload.playerId);
        const state = getRoundSessionState(payload.roomId);
        if (!state) {
          throw Object.assign(new Error('round_not_started'), { statusCode: 409, code: 'round_not_started' });
        }
        if (state.roundId !== payload.roundId) {
          throw Object.assign(new Error('round_mismatch'), { statusCode: 409, code: 'round_mismatch' });
        }
        const submission = submitRoundAnswer(payload.roomId, payload);
        emitRoundState(io, payload.roomId);
        io.to(payload.roomId).emit('round:answer-submitted', submission);
        sendAck(ack, submission);
      } catch (err) {
        handleSocketError(socket, ack, err, 'answer_submit_failed');
      }
    });

    socket.on('vote:submit', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        await assertPlayerMembership(payload.roomId, userId, payload.playerId);
        const state = getRoundSessionState(payload.roomId);
        if (!state) {
          throw Object.assign(new Error('round_not_started'), { statusCode: 409, code: 'round_not_started' });
        }
        if (state.roundId !== payload.roundId) {
          throw Object.assign(new Error('round_mismatch'), { statusCode: 409, code: 'round_mismatch' });
        }
        const update = submitRoundVote(payload.roomId, payload);
        emitRoundState(io, payload.roomId);
        io.to(payload.roomId).emit('round:votes-updated', update);
        sendAck(ack, update);
      } catch (err) {
        handleSocketError(socket, ack, err, 'vote_submit_failed');
      }
    });

    socket.on('round:phase:advance', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        await assertHostUser(payload.roomId, userId);
        const result = advanceRoundPhaseSession(payload.roomId, payload);
        await syncRoomRoundPhase(payload.roomId, result.state, payload.reason ?? null);
        io.to(payload.roomId).emit('round:phase-changed', result.phase);
        if (result.votes) {
          io.to(payload.roomId).emit('round:votes-updated', result.votes);
        }
        emitRoundState(io, payload.roomId, undefined, result.state);
        if (result.results) {
          io.to(payload.roomId).emit('round:results', result.results);
        }
        if (result.summary) {
          try {
            await applyRoundOutcome(payload.roomId, result.summary, result.results ?? null);
          } catch (persistError) {
            handleSocketError(socket, ack, persistError, 'round_persist_failed');
            return;
          }
        }
        await emitRoomState(io, payload.roomId);
        if (result.state.phase === 'COMPLETE') {
          io.to(payload.roomId).emit('round:next-host', resolveNextHost(result.state));
        }
        sendAck(ack, result.phase);
      } catch (err) {
        handleSocketError(socket, ack, err, 'round_phase_advance_failed');
      }
    });

    socket.on('round:sync', (payload, ack) => {
      try {
        const state = getRoundSessionState(payload.roomId);
        if (!state) {
          throw Object.assign(new Error('round_not_started'), { statusCode: 409, code: 'round_not_started' });
        }
        sendAck(ack, state);
      } catch (err) {
        handleSocketError(socket, ack, err, 'round_sync_failed');
      }
    });

    socket.on('game:roll', (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        const result = rollDiceForRoom(payload.roomId, userId);
        io.to(payload.roomId).emit('game:state', result.state);
        sendAck(ack, { roomId: payload.roomId, value: result.value, state: result.state });
      } catch (err) {
        handleSocketError(socket, ack, err, 'dice_roll_failed');
      }
    });

    socket.on('game:submit-choice', (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        const state = submitChoiceForRoom(payload.roomId, userId, payload.choiceId);
        io.to(payload.roomId).emit('game:state', state);
        sendAck(ack, { roomId: payload.roomId, state });
      } catch (err) {
        handleSocketError(socket, ack, err, 'submit_choice_failed');
      }
    });

    socket.on('game:sync', (payload, ack) => {
      try {
        const state = getGameState(payload.roomId);
        if (!state) {
          throw Object.assign(new Error('game_not_started'), { statusCode: 404, code: 'game_not_started' });
        }
        sendAck(ack, { roomId: payload.roomId, state });
      } catch (err) {
        handleSocketError(socket, ack, err, 'game_sync_failed');
      }
    });

    socket.on('sync:request', async (payload, ack) => {
      try {
        const state = await emitRoomState(io, payload.roomId);
        emitGameState(io, payload.roomId);
        emitRoundState(io, payload.roomId);
        sendAck(ack, state);
      } catch (err) {
        handleSocketError(socket, ack, err, 'sync_failed');
      }
    });
  });
}

async function emitRoomState(io: TypedServer, roomId: string): Promise<RoomStatePayload> {
  const state = await getRoomState(roomId);
  if (!state) {
    throw Object.assign(new Error('room_not_found'), { statusCode: 404, code: 'room_not_found' });
  }
  io.to(roomId).emit('room:state', state);
  return state;
}

function emitGameState(io: TypedServer, roomId: string) {
  if (!hasGameSession(roomId)) {
    return null;
  }
  const gameState = getGameState(roomId);
  if (gameState) {
    io.to(roomId).emit('game:state', gameState);
  }
  return gameState;
}

function emitRoundState(
  io: TypedServer,
  roomId: string,
  target?: TypedSocket,
  provided?: RoundState
): RoundState | null {
  const state = provided ?? getRoundSessionState(roomId);
  if (!state) {
    return null;
  }

  if (target) {
    target.emit('round:state', state);
  } else {
    io.to(roomId).emit('round:state', state);
  }

  return state;
}

async function requireRoomState(roomId: string): Promise<RoomStatePayload> {
  const state = await getRoomState(roomId);
  if (!state) {
    throw Object.assign(new Error('room_not_found'), { statusCode: 404, code: 'room_not_found' });
  }
  return state;
}

async function assertPlayerMembership(roomId: string, userId: string, playerId: string): Promise<void> {
  const state = await requireRoomState(roomId);
  const player = state.room.players.find((item) => item.userId === userId);
  if (!player) {
    throw Object.assign(new Error('player_not_in_room'), { statusCode: 403, code: 'player_not_in_room' });
  }

  if (player.id !== playerId) {
    throw Object.assign(new Error('player_mismatch'), { statusCode: 403, code: 'player_mismatch' });
  }

  if (player.status === 'LEFT') {
    throw Object.assign(new Error('player_inactive'), { statusCode: 409, code: 'player_inactive' });
  }
}

async function assertHostUser(roomId: string, userId: string): Promise<void> {
  const state = await requireRoomState(roomId);
  if (state.room.hostId !== userId) {
    throw Object.assign(new Error('forbidden'), { statusCode: 403, code: 'forbidden' });
  }
}

function sendAck<T>(ack: SocketAck<T> | undefined, data: T) {
  ack?.({ ok: true, data });
}

function sendAckVoid(ack: SocketAck | undefined) {
  ack?.({ ok: true, data: undefined });
}

function mapError(err: unknown, fallbackCode: string): SocketErrorPayload {
  if (!err || typeof err !== 'object') {
    return { code: fallbackCode, message: 'unknown_error' };
  }

  const anyError = err as { message?: string; code?: string; statusCode?: number };
  const code = anyError.code ?? fallbackCode;
  let message = anyError.message ?? fallbackCode;
  if (anyError.statusCode === 404 && !anyError.message) {
    message = 'not_found';
  }
  return {
    code,
    message
  };
}

function handleSocketError(socket: TypedSocket, ack: SocketAck<any> | undefined, err: unknown, fallbackCode: string) {
  const payload = mapError(err, fallbackCode);
  ack?.({ ok: false, error: payload });
  socket.emit('error', payload);
}

function requireUserId(socket: TypedSocket): string {
  const userId = socket.data?.userId;
  if (!userId) {
    throw Object.assign(new Error('unauthorized'), { statusCode: 401, code: 'unauthorized' });
  }
  return userId;
}

function hydrateSocketIdentity(socket: TypedSocket) {
  if (socket.data?.userId) {
    return;
  }

  const fromAuth = socket.handshake.auth?.userId;
  const fromQuery = socket.handshake.query?.userId;
  const candidate = typeof fromAuth === 'string' && fromAuth.trim().length > 0 ? fromAuth : typeof fromQuery === 'string' ? fromQuery : null;
  if (candidate) {
    socket.data = socket.data ?? {};
    socket.data.userId = candidate;
  }
}
