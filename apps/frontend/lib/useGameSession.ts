import { useEffect, useRef, useState } from 'react';
import type { GameStatePayload, SocketAckError, SocketAckSuccess } from '@fairpath/shared';
import socketClient from './socket';

type GameAck = SocketAckSuccess<GameStatePayload> | SocketAckError;

function isGameAck(ack: GameAck): ack is SocketAckSuccess<GameStatePayload> {
  return ack.ok === true;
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

    const handleGameState = (payload: GameStatePayload['state']) => {
      if (activeRoomId.current !== payload.room.id) {
        return;
      }
      setState(payload);
      setLoading(false);
    };

    const handleError = (payload: { code: string; message?: string }) => {
      if (payload.code.startsWith('game_')) {
        setError(payload.message ?? payload.code);
        setLoading(false);
      }
    };

    socketClient.on('game:state', handleGameState);
    socketClient.on('error', handleError);

    socketClient.emit('game:sync', { roomId }, (ack: GameAck) => {
      if (isGameAck(ack)) {
        handleGameState(ack.data.state);
        return;
      }
      if (ack.error) {
        setError(ack.error.message ?? ack.error.code);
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
    error
  } as const;
}
