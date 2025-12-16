import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'next-i18next';
import type { RoomStatePayload, RoomTimelineEvent } from '@fairpath/shared';
import { getSocket, connectSocket } from './socket';

type SocketAckSuccess<T> = { ok: true; data: T };
type SocketAckError = { ok: false; error: { code: string; message?: string } };
type SocketAck<T> = SocketAckSuccess<T> | SocketAckError | undefined;

export interface UseRoomStateReturn {
  state: RoomStatePayload | null;
  timeline: RoomTimelineEvent[];
  loading: boolean;
  error: string | null;
  joinRoom: (password?: string) => Promise<{ ok: boolean; error?: string }>;
  leaveRoom: () => void;
  startGame: () => Promise<{ ok: boolean; error?: string }>;
  updateConfig: (config: Partial<RoomConfig>) => Promise<{ ok: boolean; error?: string }>;
}

export interface RoomConfig {
  roundLimit?: number;
  maxPlayers?: number;
  turnTimerSec?: number;
  voteTimerSec?: number;
  botEnabled?: boolean;
}

export function useRoomState(roomId?: string | null): UseRoomStateReturn {
  const { t } = useTranslation('common');
  const [state, setState] = useState<RoomStatePayload | null>(null);
  const [timeline, setTimeline] = useState<RoomTimelineEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const activeRoomId = useRef<string | null>(null);

  const joinRoom = useCallback(
    async (password?: string): Promise<{ ok: boolean; error?: string }> => {
      if (!roomId) {
        return { ok: false, error: 'No room ID provided' };
      }

      setLoading(true);
      setError(null);

      return new Promise((resolve) => {
        const socket = getSocket();
        connectSocket();

        socket.emit(
          'room:join',
          { roomId, password },
          (ack: SocketAck<RoomStatePayload>) => {
            if (ack && ack.ok && ack.data) {
              setState(ack.data);
              setLoading(false);
              resolve({ ok: true });
            } else {
              const errorAck = ack as { ok: false; error?: { message?: string } };
              const errorMessage = errorAck?.error?.message || t('rooms.errors.joinFailed');
              setError(errorMessage);
              setLoading(false);
              resolve({ ok: false, error: errorMessage });
            }
          }
        );
      });
    },
    [roomId, t]
  );

  const leaveRoom = useCallback(() => {
    if (!roomId) return;

    const socket = getSocket();
    socket.emit('room:leave', { roomId });
    setState(null);
    setTimeline([]);
    setError(null);
  }, [roomId]);

  const startGame = useCallback(
    async (): Promise<{ ok: boolean; error?: string }> => {
      if (!roomId) {
        return { ok: false, error: 'No room ID' };
      }

      return new Promise((resolve) => {
        const socket = getSocket();
        socket.emit('room:start', { roomId }, (ack: SocketAck<unknown>) => {
          if (ack && ack.ok) {
            resolve({ ok: true });
          } else {
            const errorAck = ack as { ok: false; error?: { message?: string } };
            const errorMessage = errorAck?.error?.message || t('rooms.errors.startFailed');
            setError(errorMessage);
            resolve({ ok: false, error: errorMessage });
          }
        });
      });
    },
    [roomId, t]
  );

  const updateConfig = useCallback(
    async (config: Partial<RoomConfig>): Promise<{ ok: boolean; error?: string }> => {
      if (!roomId) {
        return { ok: false, error: 'No room ID' };
      }

      return new Promise((resolve) => {
        const socket = getSocket();
        socket.emit('room:config:update', { roomId, patch: config }, (ack: SocketAck<unknown>) => {
          if (ack && ack.ok) {
            // Config update triggers room:state event from server
            resolve({ ok: true });
          } else {
            const errorAck = ack as { ok: false; error?: { message?: string } };
            const errorMessage = errorAck?.error?.message || t('rooms.errors.updateFailed');
            setError(errorMessage);
            resolve({ ok: false, error: errorMessage });
          }
        });
      });
    },
    [roomId, t]
  );

  useEffect(() => {
    if (!roomId) {
      activeRoomId.current = null;
      setState(null);
      setTimeline([]);
      setError(null);
      setLoading(false);
      return;
    }

    activeRoomId.current = roomId;
    setLoading(true);
    const socket = getSocket();
    connectSocket();

    // Handle room state updates
    const handleRoomState = (payload: RoomStatePayload) => {
      if (activeRoomId.current !== payload.room.id) return;
      setState(payload);
      setLoading(false);
    };

    // Handle timeline events
    const handleTimeline = (events: RoomTimelineEvent[]) => {
      setTimeline((prev) => [...prev, ...events]);
    };

    // Handle errors
    const handleError = (payload: { code: string; message?: string }) => {
      if (payload.code.startsWith('room_')) {
        setError(payload.message || payload.code);
        setLoading(false);
      }
    };

    socket.on('room:state', handleRoomState);
    socket.on('room:timeline', handleTimeline);
    socket.on('error', handleError);

    // Auto-join on mount - socket might already be joined if coming from room:create
    const waitForConnection = () => {
      if (socket.connected) {
        joinRoom();
      } else {
        socket.once('connect', () => {
          joinRoom();
        });
      }
    };
    
    waitForConnection();

    return () => {
      socket.off('room:state', handleRoomState);
      socket.off('room:timeline', handleTimeline);
      socket.off('error', handleError);
    };
  }, [roomId, joinRoom]);

  return {
    state,
    timeline,
    loading,
    error,
    joinRoom,
    leaveRoom,
    startGame,
    updateConfig,
  };
}
