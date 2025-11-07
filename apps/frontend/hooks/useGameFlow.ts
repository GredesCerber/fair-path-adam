import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  GameFinalResultsEventPayload,
  GameFlowPhase,
  GameFlowState,
  GameFlowStatePayload,
  GameRoundCollectingEventPayload,
  GameRoundLifecycleEventPayload,
  GameRoundResultsEventPayload,
  GameRoundReviewEventPayload,
  GameRoundSnapshot,
  GameScoreboardEntry,
  GameRoundScore,
  RoundAppeal,
} from '@fairpath/shared';
import socketClient from '../lib/socket';

type SocketAckSuccess<T> = { ok: true; data: T };
type SocketAckError = { ok: false; error: { code: string; message?: string } };
type SocketAck<T> = SocketAckSuccess<T> | SocketAckError | undefined;

const FALLBACK_CONFIG = {
  totalRounds: 3,
  answerDurationSec: 60,
  reviewDurationSec: 45,
  locale: 'ru',
} as const;

function toRemainingMs(deadline: string | null): number {
  if (!deadline) {
    return 0;
  }
  const endsAt = new Date(deadline).getTime();
  if (Number.isNaN(endsAt)) {
    return 0;
  }
  return Math.max(0, endsAt - Date.now());
}

function isGameRoundResultsPayload(
  payload: unknown,
): payload is GameRoundResultsEventPayload {
  if (!payload || typeof payload !== 'object') {
    return false;
  }
  return 'round' in payload && 'scoreboard' in payload;
}

function resolveDeadline(round: GameRoundSnapshot | null | undefined, phase: GameFlowPhase | null | undefined): string | null {
  if (!round) {
    return null;
  }
  const inReviewPhase = phase === 'reviewPhase' || round.phase === 'review';
  if (inReviewPhase && round.reviewDeadline) {
    return round.reviewDeadline;
  }
  const inAnswerPhase = phase === 'answerPhase' || round.phase === 'answer';
  if (inAnswerPhase && round.answerDeadline) {
    return round.answerDeadline;
  }
  return null;
}

export function useGameFlow(roomId?: string | null) {
  const [state, setState] = useState<GameFlowState | null>(null);
  const [deadline, setDeadline] = useState<string | null>(null);
  const [remainingMs, setRemainingMs] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const roundsRef = useRef<Map<number, GameRoundSnapshot>>(new Map());
  const stateRef = useRef<GameFlowState | null>(null);
  const roomRef = useRef<string | null>(null);

  const applyState = useCallback(
    (updater: (prev: GameFlowState | null) => GameFlowState | null) => {
      setState((prev) => {
        const next = updater(prev);
        stateRef.current = next;
        return next;
      });
    },
    [],
  );

  const ensureState = useCallback(
    (room: string, producer: (draft: GameFlowState) => GameFlowState) => {
      applyState((prev) => {
        const source = prev ?? stateRef.current;
        const base: GameFlowState = source ?? {
          roomId: room,
          hostId: '',
          phase: 'idle',
          config: { ...FALLBACK_CONFIG },
          currentRound: null,
          completedRounds: [],
          scoreboard: [],
          finalResults: null,
          startedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        const next = producer(base);
        return {
          ...next,
          roomId: next.roomId ?? room,
          updatedAt: new Date().toISOString(),
        };
      });
    },
    [applyState],
  );

  const reset = useCallback(() => {
    roundsRef.current.clear();
    stateRef.current = null;
    setState(null);
    setDeadline(null);
    setRemainingMs(0);
    setError(null);
  }, []);

  useEffect(() => {
    roomRef.current = roomId ?? null;
    if (!roomId) {
      reset();
      setLoading(false);
      return () => {};
    }

    setLoading(true);
    setError(null);

    const storeRound = (snapshot: GameRoundSnapshot) => {
      roundsRef.current.set(snapshot.roundNumber, snapshot);
      return [...roundsRef.current.values()].sort(
        (a, b) => a.roundNumber - b.roundNumber,
      );
    };

    const handleFlowState = (payload: GameFlowStatePayload) => {
      if (payload.roomId !== roomRef.current) {
        return;
      }
      const nextState = payload.state;
      roundsRef.current.clear();
      payload.state.completedRounds.forEach((round) =>
        roundsRef.current.set(round.roundNumber, round),
      );
      if (payload.state.currentRound) {
        roundsRef.current.set(
          payload.state.currentRound.roundNumber,
          payload.state.currentRound,
        );
      }
      stateRef.current = nextState;
      setState(nextState);
      setDeadline(resolveDeadline(nextState.currentRound, nextState.phase));
      setLoading(false);
    };

    const updateFromLifecycle = (
      payload: GameRoundLifecycleEventPayload,
      phase: GameFlowPhase,
      nextDeadline: string | null,
    ) => {
      storeRound(payload.round);
      const allRounds = [...roundsRef.current.values()].sort(
        (a, b) => a.roundNumber - b.roundNumber,
      );
      const completedRounds = allRounds.filter(
        (round) => round.phase === 'results' || round.phase === 'complete',
      );
      const currentRound = allRounds.at(-1) ?? payload.round;
      ensureState(payload.roomId, (draft) => ({
        ...draft,
        phase,
        currentRound: currentRound.phase === 'complete' ? null : currentRound,
        completedRounds,
        scoreboard: payload.scoreboard ?? draft.scoreboard,
      }));
      const derivedDeadline = nextDeadline ?? resolveDeadline(currentRound, phase);
      setDeadline(derivedDeadline);
    };

    const handleRoundStart = (payload: GameRoundLifecycleEventPayload) => {
      if (payload.roomId !== roomRef.current) {
        return;
      }
      updateFromLifecycle(
        payload,
        'answerPhase',
        payload.round.answerDeadline ?? null,
      );
    };

    const handleRoundCollecting = (
      payload: GameRoundCollectingEventPayload,
    ) => {
      if (payload.roomId !== roomRef.current) {
        return;
      }
      updateFromLifecycle(payload, 'answerPhase', payload.deadline ?? null);
    };

    const handleRoundReview = (payload: GameRoundReviewEventPayload) => {
      if (payload.roomId !== roomRef.current) {
        return;
      }
      updateFromLifecycle(payload, 'reviewPhase', payload.deadline ?? null);
    };

    const handleRoundResults = (payload: unknown) => {
      if (
        !isGameRoundResultsPayload(payload) ||
        payload.roomId !== roomRef.current
      ) {
        return;
      }
      storeRound(payload.round);
      const allRounds = [...roundsRef.current.values()].sort(
        (a, b) => a.roundNumber - b.roundNumber,
      );
      const completedRounds = allRounds.filter(
        (round) => round.phase === 'results' || round.phase === 'complete',
      );
      const currentRound = allRounds.at(-1) ?? payload.round;
      ensureState(payload.roomId, (draft) => ({
        ...draft,
        phase: 'resultsPhase',
        currentRound: currentRound.phase === 'complete' ? null : currentRound,
        completedRounds,
        scoreboard: payload.scoreboard ?? draft.scoreboard,
      }));
      setDeadline(null);
    };

    const handleFinalResults = (payload: GameFinalResultsEventPayload) => {
      if (payload.roomId !== roomRef.current) {
        return;
      }
      payload.results.rounds.forEach((round) =>
        roundsRef.current.set(round.roundNumber, round),
      );
      ensureState(payload.roomId, (draft) => ({
        ...draft,
        phase: 'finalPhase',
        finalResults: payload.results,
        scoreboard: payload.results.scoreboard,
        completedRounds: payload.results.rounds,
        currentRound: null,
      }));
      setDeadline(null);
    };

    const handleAppealSession = (payload: {
      roomId: string;
      roundNumber: number;
      appeal: RoundAppeal;
    }) => {
      if (payload.roomId !== roomRef.current) {
        return;
      }
      // Update the current round with the active appeal
      ensureState(payload.roomId, (draft) => {
        if (draft.currentRound && draft.currentRound.roundNumber === payload.roundNumber) {
          return {
            ...draft,
            currentRound: {
              ...draft.currentRound,
              activeAppeal: payload.appeal,
            },
          };
        }
        return draft;
      });
    };

    const handleAppealUpdate = (payload: {
      roomId: string;
      roundNumber: number;
      appeal: RoundAppeal;
    }) => {
      if (payload.roomId !== roomRef.current) {
        return;
      }
      // Update the current round with the updated appeal
      ensureState(payload.roomId, (draft) => {
        if (draft.currentRound && draft.currentRound.roundNumber === payload.roundNumber) {
          return {
            ...draft,
            currentRound: {
              ...draft.currentRound,
              activeAppeal: payload.appeal,
            },
          };
        }
        return draft;
      });
    };

    const handleAppealResolved = (payload: {
      roomId: string;
      roundNumber: number;
      appeal: RoundAppeal;
      scoreboard: GameScoreboardEntry[];
      roundScoreboard: GameRoundScore[];
    }) => {
      if (payload.roomId !== roomRef.current) {
        return;
      }
      // Move appeal to history and clear active appeal
      ensureState(payload.roomId, (draft) => {
        if (draft.currentRound && draft.currentRound.roundNumber === payload.roundNumber) {
          return {
            ...draft,
            currentRound: {
              ...draft.currentRound,
              activeAppeal: null,
              appealHistory: [...(draft.currentRound.appealHistory || []), payload.appeal],
              scores: payload.roundScoreboard,
            },
            scoreboard: payload.scoreboard.length > 0 ? payload.scoreboard : draft.scoreboard,
          };
        }
        return draft;
      });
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

    const requestSync = (room: string) => {
      socketClient.emit(
        'game:syncFlow',
        { roomId: room },
        (ack: SocketAck<GameFlowStatePayload>) => {
          if (ack && ack.ok) {
            handleFlowState(ack.data);
            return;
          }
          if (ack?.error) {
            if (ack.error.code === 'game_not_started') {
              setError(null);
            } else {
              setError(ack.error.message ?? ack.error.code);
            }
          }
          setLoading(false);
        },
      );
    };

    socketClient.on('game:flowState', handleFlowState);
    socketClient.on('round:start', handleRoundStart);
    socketClient.on('round:collecting', handleRoundCollecting);
    socketClient.on('round:review', handleRoundReview);
    socketClient.on('round:results', handleRoundResults);
    socketClient.on('game:finalResults', handleFinalResults);
    socketClient.on('game:appeal-session', handleAppealSession);
    socketClient.on('game:appeal-commented', handleAppealUpdate);
    socketClient.on('game:appeal-voted', handleAppealUpdate);
    socketClient.on('game:appeal-stage', handleAppealUpdate);
    socketClient.on('game:appeal-resolved', handleAppealResolved);
    socketClient.on('error', handleError);

    requestSync(roomId);

    return () => {
      socketClient.off('game:flowState', handleFlowState);
      socketClient.off('round:start', handleRoundStart);
      socketClient.off('round:collecting', handleRoundCollecting);
      socketClient.off('round:review', handleRoundReview);
      socketClient.off('round:results', handleRoundResults);
      socketClient.off('game:finalResults', handleFinalResults);
      socketClient.off('game:appeal-session', handleAppealSession);
      socketClient.off('game:appeal-commented', handleAppealUpdate);
      socketClient.off('game:appeal-voted', handleAppealUpdate);
      socketClient.off('game:appeal-stage', handleAppealUpdate);
      socketClient.off('game:appeal-resolved', handleAppealResolved);
      socketClient.off('error', handleError);
    };
  }, [ensureState, reset, roomId]);

  useEffect(() => {
    if (!deadline) {
      setRemainingMs(0);
      return () => {};
    }
    const update = () => setRemainingMs(toRemainingMs(deadline));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [deadline]);

  const phase: GameFlowPhase = state?.phase ?? 'idle';
  const remainingSeconds = useMemo(
    () => Math.max(0, Math.ceil(remainingMs / 1000)),
    [remainingMs],
  );

  const refresh = useCallback(() => {
    const room = roomRef.current;
    if (!room) {
      return;
    }
    socketClient.emit(
      'game:syncFlow',
      { roomId: room },
      (ack: SocketAck<GameFlowStatePayload>) => {
        if (ack && ack.ok) {
          const payload = ack.data;
          if (payload.roomId === roomRef.current) {
            stateRef.current = payload.state;
            setState(payload.state);
            setDeadline(
              resolveDeadline(payload.state.currentRound, payload.state.phase),
            );
          }
        } else if (ack?.error) {
          if (ack.error.code === 'game_not_started') {
            setError(null);
          } else {
            setError(ack.error.message ?? ack.error.code);
          }
        }
        setLoading(false);
      },
    );
  }, []);

  return {
    state,
    phase,
    deadline,
    remainingMs,
    remainingSeconds,
    loading,
    error,
    refresh,
  } as const;
}
