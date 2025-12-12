import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  GameAppealDiscussionEventPayload,
  GameAppealResolvedEventPayload,
  GameAppealSessionPayload,
  GameAppealStageEventPayload,
  GameAppealVoteEventPayload,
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
  GameStatsCommittedPayload,
  RoundAppeal,
} from '@fairpath/shared';
import socketClient from '../lib/socket';
import { emitProfileRefreshSignal } from '../lib/profileSync';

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
  const activeAppeal = round.activeAppeal ?? null;
  if (phase === 'appealPhase' && activeAppeal) {
    if (activeAppeal.stage === 'DISCUSSION') {
      return activeAppeal.discussionEndsAt ?? null;
    }
    if (activeAppeal.stage === 'VOTING') {
      return activeAppeal.votingEndsAt ?? null;
    }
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

function normalizePhase(
  phase: GameFlowPhase,
  round: GameRoundSnapshot | null | undefined,
): GameFlowPhase {
  const appealStage = round?.activeAppeal?.stage ?? null;
  const appealActive = appealStage === 'DISCUSSION' || appealStage === 'VOTING';

  if (appealActive) {
    return 'appealPhase';
  }

  if (!appealStage || appealStage === 'PENDING' || appealStage === 'RESOLVED') {
    return phase === 'appealPhase' ? 'resultsPhase' : phase;
  }

  return phase;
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
          statsCommittedAt: null,
          startedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        const next = producer(base);
        const normalizedPhase = normalizePhase(next.phase, next.currentRound);
        return {
          ...next,
          phase: normalizedPhase,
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
      const receivedState = payload.state;
      const normalizedPhase = normalizePhase(
        receivedState.phase,
        receivedState.currentRound,
      );
      const nextState =
        normalizedPhase === receivedState.phase
          ? receivedState
          : { ...receivedState, phase: normalizedPhase };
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
        currentRound,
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
        currentRound,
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
        statsCommittedAt: null,
      }));
      setDeadline(null);
    };

    const handleStatsCommitted = (payload: GameStatsCommittedPayload) => {
      if (payload.roomId !== roomRef.current) {
        return;
      }
      ensureState(payload.roomId, (draft) => ({
        ...draft,
        statsCommittedAt: payload.committedAt,
      }));
      emitProfileRefreshSignal();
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

    const updateRoundState = (
      room: string,
      roundNumber: number,
      reducer: (round: GameRoundSnapshot) => GameRoundSnapshot,
      after?: (
        draft: GameFlowState,
        updatedRound: GameRoundSnapshot | null,
      ) => GameFlowState,
    ): boolean => {
      let applied = false;
      let updatedRound: GameRoundSnapshot | null = null;

      const applyReducer = (round: GameRoundSnapshot): GameRoundSnapshot => {
        applied = true;
        const next = reducer(round);
        updatedRound = next;
        return next;
      };

      ensureState(room, (draft) => {
        let currentRound = draft.currentRound;
        if (currentRound && currentRound.roundNumber === roundNumber) {
          currentRound = applyReducer(currentRound);
        }

        const completedRounds = draft.completedRounds.map((round) =>
          round.roundNumber === roundNumber ? applyReducer(round) : round,
        );

        const activeAppealStage = currentRound?.activeAppeal?.stage ?? null;
        const shouldEnterAppealPhase =
          activeAppealStage === 'DISCUSSION' || activeAppealStage === 'VOTING';

        let nextPhase = draft.phase;
        if (shouldEnterAppealPhase && draft.phase !== 'finalPhase') {
          nextPhase = 'appealPhase';
        } else if (!shouldEnterAppealPhase && draft.phase === 'appealPhase') {
          nextPhase = 'resultsPhase';
        }

        let nextState: GameFlowState = {
          ...draft,
          phase: nextPhase,
          currentRound,
          completedRounds,
        };

        if (after) {
          nextState = after(nextState, updatedRound);
        }

        return nextState;
      });

      if (applied && updatedRound) {
        roundsRef.current.set(roundNumber, updatedRound);
      }

      if (applied) {
        const nextStateSnapshot = stateRef.current;
        if (nextStateSnapshot) {
          setDeadline(
            resolveDeadline(
              nextStateSnapshot.currentRound,
              nextStateSnapshot.phase,
            ),
          );
        }
      }

      return applied;
    };

    const updateAppealById = (
      room: string,
      roundNumber: number,
      appealId: string,
      mutator: (appeal: RoundAppeal) => RoundAppeal,
    ) => {
      let touched = false;

      const applied = updateRoundState(room, roundNumber, (round) => {
        let activeAppeal = round.activeAppeal;
        let changed = false;

        if (activeAppeal && activeAppeal.id === appealId) {
          touched = true;
          const nextAppeal = mutator(activeAppeal);
          if (nextAppeal !== activeAppeal) {
            activeAppeal = nextAppeal;
            changed = true;
          }
        }

        let historyChanged = false;
        const appealHistory = round.appealHistory.map((entry) => {
          if (entry.id !== appealId) {
            return entry;
          }
          touched = true;
          const nextEntry = mutator(entry);
          if (nextEntry !== entry) {
            historyChanged = true;
            return nextEntry;
          }
          return entry;
        });

        const currentQueue = Array.isArray(round.appealQueue)
          ? round.appealQueue
          : [];
        let queueChanged = false;
        const appealQueue = currentQueue.map((entry) => {
          if (entry.id !== appealId) {
            return entry;
          }
          touched = true;
          const nextEntry = mutator(entry);
          if (nextEntry !== entry) {
            queueChanged = true;
            return nextEntry;
          }
          return entry;
        });

        if (!changed && !historyChanged && !queueChanged) {
          return round;
        }

        const normalizedQueue = queueChanged
          ? appealQueue.map((entry, index) => ({
              ...entry,
              queuePosition: index + 1,
            }))
          : appealQueue;

        return {
          ...round,
          activeAppeal,
          appealHistory,
          appealQueue: normalizedQueue,
        };
      });

      if (!applied || !touched) {
        requestSync(room);
      }
    };

    const handleAppealSession = (payload: GameAppealSessionPayload) => {
      if (payload.roomId !== roomRef.current) {
        return;
      }

      const applied = updateRoundState(payload.roomId, payload.roundNumber, (round) => {
        const filteredHistory = round.appealHistory.filter(
          (entry) => entry.id !== payload.appeal.id,
        );
        const currentQueue = Array.isArray(round.appealQueue)
          ? round.appealQueue
          : [];

        let activeAppeal = round.activeAppeal;
        let nextQueue = currentQueue;

        if (!activeAppeal || activeAppeal.id === payload.appeal.id) {
          activeAppeal = payload.appeal;
          nextQueue = currentQueue.filter(
            (entry) => entry.id !== payload.appeal.id,
          );
        } else {
          const queueIndex = currentQueue.findIndex(
            (entry) => entry.id === payload.appeal.id,
          );
          if (queueIndex >= 0) {
            nextQueue = currentQueue.map((entry) =>
              entry.id === payload.appeal.id ? payload.appeal : entry,
            );
          } else {
            nextQueue = [...currentQueue, payload.appeal];
          }
        }

        const normalizedQueue = nextQueue.map((entry, index) => ({
          ...entry,
          queuePosition: index + 1,
        }));

        return {
          ...round,
          activeAppeal,
          appealQueue: normalizedQueue,
          appealHistory: filteredHistory,
        };
      });

      if (!applied) {
        requestSync(payload.roomId);
      }
    };

    const handleAppealDiscussion = (
      payload: GameAppealDiscussionEventPayload,
    ) => {
      if (payload.roomId !== roomRef.current) {
        return;
      }

      updateAppealById(
        payload.roomId,
        payload.roundNumber,
        payload.appealId,
        (appeal) => {
          const alreadyExists = appeal.discussion.some(
            (message) => message.id === payload.message.id,
          );
          if (alreadyExists) {
            return appeal;
          }
          return {
            ...appeal,
            discussion: [...appeal.discussion, payload.message],
          };
        },
      );
    };

    const handleAppealVote = (payload: GameAppealVoteEventPayload) => {
      if (payload.roomId !== roomRef.current) {
        return;
      }

      updateAppealById(
        payload.roomId,
        payload.roundNumber,
        payload.appealId,
        (appeal) => {
          const votes = appeal.votes.filter(
            (vote) => vote.voterId !== payload.vote.voterId,
          );
          return {
            ...appeal,
            votes: [...votes, payload.vote],
            voteSummary: payload.summary,
          };
        },
      );
    };

    const handleAppealStage = (payload: GameAppealStageEventPayload) => {
      if (payload.roomId !== roomRef.current) {
        return;
      }

      updateAppealById(
        payload.roomId,
        payload.roundNumber,
        payload.appealId,
        (appeal) => {
          const discussionEndsAt =
            payload.discussionEndsAt !== undefined
              ? payload.discussionEndsAt ?? null
              : appeal.discussionEndsAt ?? null;
          const votingEndsAt =
            payload.votingEndsAt !== undefined
              ? payload.votingEndsAt ?? null
              : appeal.votingEndsAt ?? null;

          return {
            ...appeal,
            stage: payload.stage,
            discussionEndsAt,
            votingEndsAt,
          };
        },
      );
    };

    const handleAppealResolved = (
      payload: GameAppealResolvedEventPayload,
    ) => {
      if (payload.roomId !== roomRef.current) {
        return;
      }

      const applied = updateRoundState(
        payload.roomId,
        payload.roundNumber,
        (round) => {
          const filteredHistory = round.appealHistory.filter(
            (entry) => entry.id !== payload.appeal.id,
          );
          const currentQueue = Array.isArray(round.appealQueue)
            ? round.appealQueue
            : [];
          const remainingQueue = currentQueue.filter(
            (entry) => entry.id !== payload.appeal.id,
          );
          const [nextActiveEntry, ...restQueue] = remainingQueue;
          const normalizedQueue = restQueue.map((entry, index) => ({
            ...entry,
            queuePosition: index + 1,
          }));

          return {
            ...round,
            activeAppeal: nextActiveEntry
              ? { ...nextActiveEntry, queuePosition: null }
              : null,
            appealQueue: normalizedQueue,
            appealHistory: [...filteredHistory, payload.appeal],
            scores: payload.roundScoreboard,
          };
        },
        (draft) => ({
          ...draft,
          scoreboard:
            payload.scoreboard && payload.scoreboard.length > 0
              ? payload.scoreboard
              : draft.scoreboard,
        }),
      );

      if (!applied) {
        requestSync(payload.roomId);
      }
    };

    socketClient.on('game:flowState', handleFlowState);
    socketClient.on('round:start', handleRoundStart);
    socketClient.on('round:collecting', handleRoundCollecting);
    socketClient.on('round:review', handleRoundReview);
    socketClient.on('round:results', handleRoundResults);
    socketClient.on('game:finalResults', handleFinalResults);
    socketClient.on('game:statsCommitted', handleStatsCommitted);
  socketClient.on('game:appeal-session', handleAppealSession);
  socketClient.on('game:appeal-commented', handleAppealDiscussion);
  socketClient.on('game:appeal-voted', handleAppealVote);
  socketClient.on('game:appeal-stage', handleAppealStage);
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
      socketClient.off('game:statsCommitted', handleStatsCommitted);
  socketClient.off('game:appeal-session', handleAppealSession);
  socketClient.off('game:appeal-commented', handleAppealDiscussion);
  socketClient.off('game:appeal-voted', handleAppealVote);
  socketClient.off('game:appeal-stage', handleAppealStage);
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
            const normalizedPhase = normalizePhase(
              payload.state.phase,
              payload.state.currentRound,
            );
            const nextState =
              normalizedPhase === payload.state.phase
                ? payload.state
                : { ...payload.state, phase: normalizedPhase };
            stateRef.current = nextState;
            setState(nextState);
            setDeadline(
              resolveDeadline(nextState.currentRound, nextState.phase),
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
