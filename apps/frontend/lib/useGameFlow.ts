import { useCallback, useEffect, useState } from 'react';
import type { GameFlowState } from '@fairpath/shared';
import { connectSocket, getSocket } from './socket';

export interface RatingValues {
  honesty: number;
  justice: number;
  responsibility: number;
}

type Ack = { ok: boolean; error?: { code?: string } };

// The round itself: the server pushes the state (filtered for this player) after
// every change and after each (re)join, so the client only has to listen.
export function useGameFlow(roomId: string | null) {
  const [flow, setFlow] = useState<GameFlowState | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setFlow(null);
    setError(null);
    if (!roomId) return;
    const socket = getSocket();
    const handleState = (payload: {
      roomId: string;
      state: GameFlowState;
    }) => {
      if (payload.roomId === roomId) setFlow(payload.state);
    };
    socket.on('game:flowState', handleState);
    connectSocket();
    return () => {
      socket.off('game:flowState', handleState);
    };
  }, [roomId]);

  const send = useCallback((event: string, payload: object) => {
    setError(null);
    // The event names and payloads are typed on the server side.
    (getSocket().emit as (...args: unknown[]) => void)(
      event,
      payload,
      (ack: Ack) => {
        if (!ack.ok) setError(ack.error?.code ?? 'unknown');
      },
    );
  }, []);

  const submitAnswer = useCallback(
    (playerId: string, text: string) =>
      send('game:submitAnswer', { roomId, playerId, text }),
    [roomId, send],
  );

  const submitRating = useCallback(
    (reviewerId: string, answerId: string, values: RatingValues) =>
      send('game:submitRating', { roomId, reviewerId, answerId, ...values }),
    [roomId, send],
  );

  const nextRound = useCallback(
    () => send('game:nextRound', { roomId }),
    [roomId, send],
  );

  const clearError = useCallback(() => setError(null), []);

  return { flow, error, clearError, submitAnswer, submitRating, nextRound };
}
