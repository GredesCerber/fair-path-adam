import { useEffect, useRef, useState } from 'react';
import type { GameStatePayload } from '@fairpath/shared';
import socketClient from './socket';

type SocketAckSuccess<T> = { ok: true; data: T };
type SocketAckError = { ok: false; error: { code: string; message?: string } };
type GameAck = SocketAckSuccess<GameStatePayload> | SocketAckError | undefined;

function isGameAck(ack: GameAck): ack is SocketAckSuccess<GameStatePayload> {
  return Boolean(ack && ack.ok === true);
}

export function useGameSession(roomId?: string | null) {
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
      return () => {};
    }

    activeRoomId.current = roomId;
    setLoading(true);
    setError(null);

    const handleGameState = (payload: GameStatePayload) => {
      if (activeRoomId.current !== payload.roomId) {
        return;
      }
      setState(payload.state);
      setLoading(false);
    };

    const handleError = (payload: { code: string; message?: string }) => {
      if (!payload.code.startsWith('game_')) {
        return;
      }

      if (payload.code === 'game_not_started') {
        setError(null);
        setLoading(false);
        return;
      }

      setError(payload.message ?? payload.code);
      setLoading(false);
    };

    socketClient.on('game:state', handleGameState);
    socketClient.on('error', handleError);

    socketClient.emit('game:sync', { roomId }, (ack: GameAck) => {
      if (ack && isGameAck(ack)) {
        handleGameState(ack.data);
        return;
      }
      if (ack?.error) {
        if (ack.error.code === 'game_not_started') {
          setError(null);
          setState(null);
        } else {
          setError(ack.error.message ?? ack.error.code);
        }
      }
      setLoading(false);
    });

    return () => {
      socketClient.off('game:state', handleGameState);
      socketClient.off('error', handleError);
    };
  }, [roomId]);

  return {
    state,
    loading,
    error,
  } as const;
}
