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
  RoomStatePayload
} from '@fairpath/shared';
import {
  createRoom,
  joinRoom,
  leaveRoom,
  toggleReady,
  startRoom,
  getRoomState,
  updateRoomConfig,
  listRooms
} from '../services/roomService';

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

    socket.on('turn:submit-response', (_payload, ack) => {
      const error = Object.assign(new Error('not_implemented'), { code: 'not_implemented', statusCode: 501 });
      handleSocketError(socket, ack, error, 'response_submit_failed');
    });

    socket.on('vote:submit', (_payload, ack) => {
      const error = Object.assign(new Error('not_implemented'), { code: 'not_implemented', statusCode: 501 });
      handleSocketError(socket, ack, error, 'vote_submit_failed');
    });

    socket.on('sync:request', async (payload, ack) => {
      try {
        const state = await emitRoomState(io, payload.roomId);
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
