import { useEffect, useRef, useState } from 'react';
import type { GameStatePayload } from '@fairpath/shared';
import { getSocket, connectSocket } from './socket';

type SocketAckSuccess<T> = { ok: true; data: T };
type SocketAckError = { ok: false; error: { code: string; message?: string } };
type GameAck = SocketAckSuccess<GameStatePayload> | SocketAckError | undefined;

export interface UseGameSessionReturn {
  state: GameStatePayload['state'] | null;
  loading: boolean;
  error: string | null;
}

export function useGameSession(roomId?: string | null): UseGameSessionReturn {
  const [state, setState] = useState<GameStatePayload['state'] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const activeRoomId = useRef<string | null>(null);

  useEffect(() => {
    if (!roomId) {
      activeRoomId.current = null;
      setState(null);
      setError(null);
      setLoading(false);
      return;
    }

    activeRoomId.current = roomId;
    setLoading(true);
    setError(null);

    const socket = getSocket();
    connectSocket();

    const handleGameState = (payload: GameStatePayload) => {
      if (activeRoomId.current !== payload.roomId) return;
      setState(payload.state);
      setLoading(false);
    };

    const handleError = (payload: { code: string; message?: string }) => {
      if (!payload.code.startsWith('game_')) return;

      if (payload.code === 'game_not_started') {
        setError(null);
        setLoading(false);
        return;
      }

      setError(payload.message ?? payload.code);
      setLoading(false);
    };

    socket.on('game:state', handleGameState);
    socket.on('error', handleError);

    // Sync game state on mount
    socket.emit('game:sync', { roomId }, (ack: GameAck) => {
      if (ack && ack.ok && ack.data) {
        handleGameState(ack.data);
      } else if (ack && !ack.ok) {
        const errorAck = ack as { ok: false; error: { code: string; message?: string } };
        if (errorAck.error.code === 'game_not_started') {
          setError(null);
          setState(null);
        } else {
          setError(errorAck.error.message ?? errorAck.error.code);
        }
      }
      setLoading(false);
    });

    return () => {
      socket.off('game:state', handleGameState);
      socket.off('error', handleError);
    };
  }, [roomId]);

  return {
    state,
    loading,
    error,
  };
}
