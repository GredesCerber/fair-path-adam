import { useCallback, useEffect, useRef, useState } from 'react';
import type { RoomStatePayload } from '@fairpath/shared';
import { getSocket, connectSocket } from './socket';

type SocketAck<T> =
  | { ok: true; data: T }
  | { ok: false; error?: { code?: string } }
  | undefined;

export type ActionResult = { ok: boolean; error?: string };

export interface RoomConfig {
  roundLimit?: number;
  maxPlayers?: number;
  turnTimerSec?: number;
  reviewTimerSec?: number;
  botEnabled?: boolean;
}

export interface UseRoomStateReturn {
  state: RoomStatePayload | null;
  loading: boolean;
  /** Server error code; translate with `errorText`. */
  error: string | null;
  /** Set while the room wants a password; `error` is why the last one failed. */
  passwordPrompt: { error: string | null } | null;
  joinRoom: (password?: string) => Promise<ActionResult>;
  leaveRoom: () => void;
  startGame: () => Promise<ActionResult>;
  updateConfig: (config: Partial<RoomConfig>) => Promise<ActionResult>;
}

function request(event: string, payload: object): Promise<SocketAck<unknown>> {
  return new Promise((resolve) => {
    // The event names and payloads are typed on the server side.
    (getSocket().emit as (...args: unknown[]) => void)(event, payload, resolve);
  });
}

export function useRoomState(roomId?: string | null): UseRoomStateReturn {
  const [state, setState] = useState<RoomStatePayload | null>(null);
  const [loading, setLoading] = useState(Boolean(roomId));
  const [error, setError] = useState<string | null>(null);
  const [passwordPrompt, setPasswordPrompt] =
    useState<UseRoomStateReturn['passwordPrompt']>(null);
  const activeRoomId = useRef<string | null>(null);

  const joinRoom = useCallback(
    async (password?: string): Promise<ActionResult> => {
      if (!roomId) return { ok: false, error: 'room_not_found' };
      setError(null);
      connectSocket();
      const ack = await request('room:join', { roomId, password });
      setLoading(false);
      if (ack?.ok) {
        setPasswordPrompt(null);
        setState(ack.data as RoomStatePayload);
        return { ok: true };
      }
      const code = ack?.error?.code ?? 'join_failed';
      if (code === 'password_required') {
        setPasswordPrompt({ error: null });
      } else if (
        password &&
        (code === 'invalid_password' || code === 'too_many_attempts')
      ) {
        setPasswordPrompt({ error: code });
      } else {
        setPasswordPrompt(null);
        setError(code);
      }
      return { ok: false, error: code };
    },
    [roomId],
  );

  const leaveRoom = useCallback(() => {
    if (!roomId) return;
    getSocket().emit('room:leave', { roomId }, () => undefined);
    activeRoomId.current = null;
    setState(null);
    setError(null);
  }, [roomId]);

  const act = useCallback(
    async (
      event: string,
      payload: object,
      fallback: string,
    ): Promise<ActionResult> => {
      const ack = await request(event, payload);
      return ack?.ok
        ? { ok: true }
        : { ok: false, error: ack?.error?.code ?? fallback };
    },
    [],
  );

  const startGame = useCallback(
    () => act('room:start', { roomId }, 'start_failed'),
    [act, roomId],
  );
  const updateConfig = useCallback(
    (config: Partial<RoomConfig>) =>
      act(
        'room:config:update',
        { roomId, patch: config },
        'config_update_failed',
      ),
    [act, roomId],
  );

  useEffect(() => {
    activeRoomId.current = roomId ?? null;
    setState(null);
    setError(null);
    setPasswordPrompt(null);
    setLoading(Boolean(roomId));
    if (!roomId) return;

    const socket = getSocket();
    connectSocket();

    const handleRoomState = (payload: RoomStatePayload) => {
      if (activeRoomId.current !== payload.room.id) return;
      setState(payload);
      setLoading(false);
    };
    const handleDeleted = () => {
      setState(null);
      setError('room_deleted');
    };
    // Join now and again after every reconnection (reload, network drop).
    const rejoin = () => {
      void joinRoom();
    };

    const handleOffline = () => {
      setLoading(false);
      setError('network');
    };

    socket.on('connect_error', handleOffline);
    socket.on('disconnect', handleOffline);
    socket.on('room:state', handleRoomState);
    socket.on('room:deleted', handleDeleted);
    socket.on('connect', rejoin);
    if (socket.connected) rejoin();

    return () => {
      socket.off('connect_error', handleOffline);
      socket.off('disconnect', handleOffline);
      socket.off('room:state', handleRoomState);
      socket.off('room:deleted', handleDeleted);
      socket.off('connect', rejoin);
      // The connection outlives the page, so the server has to be told; after
      // "Leave" it already knows, and a lost connection says it by itself.
      if (activeRoomId.current === roomId && socket.connected) {
        socket.emit('room:away', { roomId });
      }
      activeRoomId.current = null;
    };
  }, [roomId, joinRoom]);

  return {
    state,
    loading,
    error,
    passwordPrompt,
    joinRoom,
    leaveRoom,
    startGame,
    updateConfig,
  };
}
