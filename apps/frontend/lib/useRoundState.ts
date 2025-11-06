import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AnswerSubmittedPayload,
  RoundAppealSubmittedPayload,
  RoundAppealUpdatedPayload,
  GameRoundResultsEventPayload,
  RoundAssignmentsPayload,
  RoundPhaseChangedPayload,
  RoundResultsPayload,
  RoundState,
  SyncBundlePayload,
  VotesUpdatedPayload,
} from '@fairpath/shared';
import socketClient from './socket';

type SocketAckSuccess<T> = { ok: true; data: T };
type SocketAckError = { ok: false; error: { code: string; message?: string } };
type SocketAck<T> = SocketAckSuccess<T> | SocketAckError | undefined;

function isRoundStateAck(
  ack: SocketAck<unknown>,
): ack is SocketAckSuccess<RoundState> {
  return Boolean(ack && ack.ok === true);
}

export function useRoundState(roomId?: string | null) {
  const [state, setState] = useState<RoundState | null>(null);
  const [assignmentsState, setAssignmentsState] =
    useState<RoundAssignmentsPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const activeRoomId = useRef<string | null>(null);
  const latestRoundId = useRef<string | null>(null);
  const assignmentsRef = useRef<RoundAssignmentsPayload | null>(null);

  const updateAssignments = useCallback(
    (next: RoundAssignmentsPayload | null) => {
      setAssignmentsState((prev) => {
        if (
          prev?.roomId === next?.roomId &&
          prev?.roundId === next?.roundId &&
          prev?.issuedAt === next?.issuedAt &&
          prev?.phaseVersion === next?.phaseVersion
        ) {
          return prev;
        }
        assignmentsRef.current = next ?? null;
        return next ?? null;
      });
    },
    [],
  );

  useEffect(() => {
    if (!roomId) {
      activeRoomId.current = null;
      latestRoundId.current = null;
      setState(null);
      setError(null);
      setLoading(false);
      updateAssignments(null);
      return () => {};
    }

    activeRoomId.current = roomId;
    setLoading(true);
    setError(null);

    const handleRoundState = (payload: RoundState) => {
      if (payload.roomId !== activeRoomId.current) {
        return;
      }
      latestRoundId.current = payload.roundId;
      setState(payload);
      setLoading(false);

      const metadataAssignments = payload.metadata?.assignments;
      if (metadataAssignments && Object.keys(metadataAssignments).length > 0) {
        const issuedAt =
          typeof payload.metadata?.assignmentsIssuedAt === 'string'
            ? payload.metadata.assignmentsIssuedAt
            : payload.updatedAt;
        updateAssignments({
          roomId: payload.roomId,
          roundId: payload.roundId,
          phaseVersion: payload.phaseVersion,
          assignments: metadataAssignments,
          issuedAt,
        });
      } else if (
        assignmentsRef.current &&
        assignmentsRef.current.roundId !== payload.roundId
      ) {
        updateAssignments(null);
      }
    };

    const handleVotesUpdated = (payload: VotesUpdatedPayload) => {
      if (
        payload.roomId !== activeRoomId.current ||
        payload.roundId !== latestRoundId.current
      ) {
        return;
      }
      setState((prev) => {
        if (!prev || prev.roundId !== payload.roundId) {
          return prev;
        }
        return {
          ...prev,
          votes: payload.votes,
        };
      });
    };

    const handlePhaseChanged = (payload: RoundPhaseChangedPayload) => {
      if (payload.roomId !== activeRoomId.current) {
        return;
      }
      latestRoundId.current = payload.roundId;
      setState((prev) => {
        if (!prev || prev.roundId !== payload.roundId) {
          return prev;
        }
        return {
          ...prev,
          phase: payload.phase,
          phaseStartedAt: payload.phaseStartedAt,
          phaseEndsAt: payload.phaseEndsAt ?? undefined,
        };
      });
    };

    const handleAnswerSubmitted = (payload: AnswerSubmittedPayload) => {
      if (
        payload.roomId !== activeRoomId.current ||
        payload.roundId !== latestRoundId.current
      ) {
        return;
      }
      setState((prev) => {
        if (!prev || prev.roundId !== payload.roundId) {
          return prev;
        }
        const existingIndex = prev.answers.findIndex(
          (answer) => answer.id === payload.answer.id,
        );
        const answers = [...prev.answers];
        if (existingIndex >= 0) {
          answers[existingIndex] = payload.answer;
        } else {
          answers.push(payload.answer);
        }
        return {
          ...prev,
          answers,
        };
      });
    };

    const handleRoundResults = (
      payload: RoundResultsPayload | GameRoundResultsEventPayload,
    ) => {
      if (!('roundId' in payload)) {
        return;
      }

      if (
        payload.roomId !== activeRoomId.current ||
        payload.roundId !== latestRoundId.current
      ) {
        return;
      }
      setState((prev) => {
        if (!prev || prev.roundId !== payload.roundId) {
          return prev;
        }
        return {
          ...prev,
          summary: payload.summary,
          answers: payload.answers,
        };
      });
    };

    const handleAppealSubmitted = (
      payload: RoundAppealSubmittedPayload | RoundAppealUpdatedPayload,
    ) => {
      if (
        payload.roomId !== activeRoomId.current ||
        payload.roundId !== latestRoundId.current
      ) {
        return;
      }
      setState((prev) => {
        if (!prev || prev.roundId !== payload.roundId) {
          return prev;
        }
        const appeals = Array.isArray(prev.appeals) ? [...prev.appeals] : [];
        const existingIndex = appeals.findIndex(
          (appeal) => appeal.id === payload.appeal.id,
        );
        if (existingIndex >= 0) {
          appeals[existingIndex] = payload.appeal;
        } else {
          appeals.push(payload.appeal);
        }
        return {
          ...prev,
          appeals,
        };
      });
    };

    const handleError = (payload: { code: string; message?: string }) => {
      if (
        !payload.code.startsWith('round_') &&
        !payload.code.startsWith('answer_') &&
        !payload.code.startsWith('vote_')
      ) {
        return;
      }
      setError(payload.message ?? payload.code);
      setLoading(false);
    };

    const handleAssignments = (payload: RoundAssignmentsPayload) => {
      if (payload.roomId !== activeRoomId.current) {
        return;
      }
      latestRoundId.current = payload.roundId;
      updateAssignments(payload);
      setLoading(false);
    };

    socketClient.on('round:state', handleRoundState);
    socketClient.on('round:votes-updated', handleVotesUpdated);
    socketClient.on('round:phase-changed', handlePhaseChanged);
    socketClient.on('round:answer-submitted', handleAnswerSubmitted);
    socketClient.on('round:results', handleRoundResults);
    socketClient.on('round:assignments', handleAssignments);
    socketClient.on('round:appeal-submitted', handleAppealSubmitted);
    socketClient.on('round:appeal-updated', handleAppealSubmitted);
    socketClient.on('error', handleError);

    const roundId = latestRoundId.current;
    if (roundId) {
      socketClient.emit(
        'round:sync',
        { roomId, roundId },
        (ack: SocketAck<RoundState>) => {
          if (ack && isRoundStateAck(ack)) {
            handleRoundState(ack.data);
            return;
          }
          if (ack?.error) {
            setError(ack.error.message ?? ack.error.code);
          }
          setLoading(false);
        },
      );
    } else {
      socketClient.emit(
        'sync:request',
        { roomId },
        (ack: SocketAck<SyncBundlePayload>) => {
          if (ack && ack.ok) {
            if (ack.data.round) {
              handleRoundState(ack.data.round);
            }
            if (ack.data.roundAssignments) {
              handleAssignments(ack.data.roundAssignments);
            }
            setLoading(false);
            return;
          }
          if (ack?.error) {
            setError(ack.error.message ?? ack.error.code);
          }
          setLoading(false);
        },
      );
    }

    return () => {
      socketClient.off('round:state', handleRoundState);
      socketClient.off('round:votes-updated', handleVotesUpdated);
      socketClient.off('round:phase-changed', handlePhaseChanged);
      socketClient.off('round:answer-submitted', handleAnswerSubmitted);
      socketClient.off('round:results', handleRoundResults);
      socketClient.off('round:assignments', handleAssignments);
      socketClient.off('round:appeal-submitted', handleAppealSubmitted);
      socketClient.off('round:appeal-updated', handleAppealSubmitted);
      socketClient.off('error', handleError);
    };
  }, [roomId, updateAssignments]);

  const refresh = useCallback(() => {
    const room = activeRoomId.current;
    if (!room) {
      return;
    }
    const roundId = latestRoundId.current;
    if (roundId) {
      socketClient.emit('round:sync', { roomId: room, roundId }, () => {});
    } else {
      socketClient.emit('sync:request', { roomId: room }, () => {});
    }
  }, []);

  return {
    state,
    assignments: assignmentsState,
    loading,
    error,
    refresh,
  } as const;
}
