import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import type {
  AnswerSubmittedPayload,
  Card,
  PlayerState,
  RoomConfigChangedPayload,
  SocketAckError,
  SocketAckSuccess,
  VotesUpdatedPayload
} from '@fairpath/shared';
import { socketClient, socketUserId } from '../../lib/socket';
import { useRoomState } from '../../lib/useRoomState';
import { useGameSession } from '../../lib/useGameSession';
import { useRoundState } from '../../lib/useRoundState';
import { Lobby } from '../../components/Lobby';
import { TimelinePanel } from '../../components/TimelinePanel';
import { RoomOverview } from '../../components/RoomOverview';
import { Board } from '../../components/Board';
import { Dice } from '../../components/Dice';
import { EventModal } from '../../components/EventModal';

const BACKEND_BASE = process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:4000';

export default function GameRoom() {
  const { t } = useTranslation('common');
  const router = useRouter();
  const roomIdParam = router.query.roomId;
  const roomId = typeof roomIdParam === 'string' ? roomIdParam : undefined;
  const { state, reversedTimeline, loading, error } = useRoomState(roomId);
  const {
    state: gameState,
    loading: gameLoading,
    error: gameError
  } = useGameSession(roomId);
  const {
    state: roundState,
    loading: roundLoading,
    error: roundError,
    refresh: refreshRound
  } = useRoundState(roomId);

  const lobbyPlayers: PlayerState[] = useMemo(
    () => state?.room.players ?? [],
    [state?.room.players]
  );
  const participants: PlayerState[] = useMemo(
    () => gameState?.players ?? lobbyPlayers,
    [gameState?.players, lobbyPlayers]
  );

  const [viewerUserId, setViewerUserId] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const accessToken = window.localStorage.getItem('accessToken');
    if (!accessToken) {
      setViewerUserId(null);
      return;
    }

    let cancelled = false;

    const fetchProfile = async () => {
      try {
        const res = await fetch(`${BACKEND_BASE}/api/profile`, {
          headers: {
            Authorization: `Bearer ${accessToken}`
          }
        });
        if (!res.ok) {
          if (!cancelled) {
            setViewerUserId(null);
          }
          return;
        }

        const json = await res.json();
        if (!cancelled) {
          setViewerUserId(json.profile?.id ?? null);
        }
      } catch {
        if (!cancelled) {
          setViewerUserId(null);
        }
      }
    };

    fetchProfile();

    return () => {
      cancelled = true;
    };
  }, []);

  const currentUserId = viewerUserId ?? socketUserId ?? undefined;
  const room = state?.room;
  const self = useMemo(
    () => (currentUserId ? participants.find((player) => player.userId === currentUserId) ?? null : null),
    [participants, currentUserId]
  );

  const isHost = room?.hostId === currentUserId;
  const botEnabled = Boolean(room?.config?.botEnabled);
  const readyThreshold = room?.minPlayers ?? room?.config?.minPlayers ?? null;
  const activeLobbyPlayers = useMemo(
    () => lobbyPlayers.filter((player) => player.status !== 'LEFT'),
    [lobbyPlayers]
  );
  const readyCount = useMemo(
    () => activeLobbyPlayers.filter((player) => player.isReady).length,
    [activeLobbyPlayers]
  );
  const allowSoloStart = activeLobbyPlayers.length <= 1;

  const activePlayerId = gameState ? gameState.turn.order[gameState.turn.index] ?? null : null;
  const activePlayer = useMemo(
    () => (activePlayerId ? participants.find((player) => player.id === activePlayerId) ?? null : null),
    [participants, activePlayerId]
  );

  const [isClient, setIsClient] = useState(false);
  const [diceError, setDiceError] = useState<string | null>(null);
  const [eventError, setEventError] = useState<string | null>(null);
  const [pendingActionId, setPendingActionId] = useState<string | null>(null);
  const [submittingCustomAnswer, setSubmittingCustomAnswer] = useState(false);
  const [configUpdating, setConfigUpdating] = useState(false);
  const [configError, setConfigError] = useState<string | null>(null);
  const showHostControls = isClient && isHost;
  const isLobbyPhase = room?.status === 'LOBBY';
  const readyDisabled = !roomId || loading || !isLobbyPhase;
  const notEnoughReady = readyThreshold != null && readyCount < readyThreshold && !allowSoloStart;
  const hostLobbyActionsEnabled = showHostControls && isLobbyPhase;
  const startDisabled = !roomId || loading || !isLobbyPhase || notEnoughReady;

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (gameState?.dice.lastRoll != null) {
      setDiceError(null);
    }
  }, [gameState?.dice.lastRoll]);

  useEffect(() => {
    setEventError(null);
    setPendingActionId(null);
    setSubmittingCustomAnswer(false);
  }, [gameState?.currentCard?.id, roundState?.roundId, roundState?.phase]);

  const canRollDice = Boolean(
    roomId &&
      self &&
      activePlayer &&
      self.id === activePlayer.id &&
      gameState?.lifecycle.state === 'RUNNING'
  );

  const canSubmitChoice = Boolean(
    roomId &&
      self &&
      activePlayer &&
      self.id === activePlayer.id &&
      gameState?.currentCard &&
      gameState.lifecycle.state === 'VOTING' &&
      !roundState
  );

  const canSubmitCustomAnswer = Boolean(
    roundState &&
      self &&
      roundState.activePlayerId === self.id &&
      roundState.phase === 'COLLECTING'
  );

  const canVote = Boolean(
    roundState &&
      self &&
      roundState.phase === 'VOTING' &&
      roundState.activePlayerId !== self.id
  );

  const roundActiveParticipant = useMemo(
    () => (roundState ? participants.find((player) => player.id === roundState.activePlayerId) ?? null : null),
    [roundState, participants]
  );

  const gameLifecycleState = gameState?.lifecycle.state;
  const gameCurrentCard = gameState?.currentCard ?? null;

  const roundChoices = useMemo<Card['choices']>(() => {
    if (!roundState) {
      return [];
    }

    if (roundState.phase === 'COLLECTING') {
      return [];
    }

    const visibleAnswers = roundState.answers
      .filter((answer) => roundState.phase !== 'SHOWCASE' || Boolean(answer.revealedAt))
      .slice()
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      .map((answer, index) => ({
        id: answer.id,
        label: t('game.event.answerLabel', { index: index + 1 }),
        explanation: answer.text,
        outcome: {
          honestyDelta: 0,
          fairnessDelta: 0,
          responsibilityDelta: 0,
          reputationDelta: 0,
          description: answer.text
        }
      }));

    return visibleAnswers;
  }, [roundState, t]);

  const eventCard: Card | null = useMemo(() => {
    if (roundState) {
      const scenarioCard: Card = {
        id: roundState.scenario.cardId ?? roundState.scenario.id,
        title: roundState.scenario.title,
        body: roundState.scenario.prompt,
        pluginKey: undefined,
        choices: roundChoices,
        tags: [],
        locale: roundState.scenario.locale
      };
      return scenarioCard;
    }
    return gameCurrentCard;
  }, [roundState, roundChoices, gameCurrentCard]);

  const allowVoteComments = Boolean(roundState?.settings.allowComments && canVote);

  const eventMode = useMemo(() => {
    if (roundState) {
      if (canSubmitCustomAnswer) {
        return 'prompt';
      }
      if (canVote) {
        return 'review';
      }
      return 'choices';
    }
    if (gameCurrentCard && gameLifecycleState === 'VOTING') {
      return canSubmitChoice ? 'choices' : 'review';
    }
    return 'choices';
  }, [roundState, canSubmitCustomAnswer, canVote, gameCurrentCard, gameLifecycleState, canSubmitChoice]);

  const eventStatusMessage = useMemo(() => {
    if (roundState) {
      switch (roundState.phase) {
        case 'COLLECTING':
          if (canSubmitCustomAnswer) {
            return t('game.event.yourTurn');
          }
          return t('game.event.waitingForAnswer', {
            name: roundActiveParticipant?.displayName ?? t('rooms.labels.noData')
          });
        case 'SHOWCASE':
          return t('game.event.waiting');
        case 'VOTING':
          return canVote ? null : t('game.event.waitingForVotes');
        case 'SCORING':
          return t('game.event.waiting');
        case 'COMPLETE':
          return t('game.event.waitingNextRound');
        default:
          return null;
      }
    }

    if (gameCurrentCard && gameLifecycleState === 'VOTING' && !canSubmitChoice) {
      return t('game.event.waiting');
    }

    return null;
  }, [
    roundState,
    canSubmitCustomAnswer,
    roundActiveParticipant,
    t,
    canVote,
    gameCurrentCard,
    gameLifecycleState,
    canSubmitChoice
  ]);

  const isActionable = canSubmitChoice || canSubmitCustomAnswer || canVote;
  const eventDisabled = !isActionable || pendingActionId !== null || submittingCustomAnswer;

  const handleRollDice = useCallback(async () => {
    if (!roomId || !canRollDice) {
      return;
    }

    setDiceError(null);

    await new Promise<void>((resolve) => {
      socketClient.emit('game:roll', { roomId }, (response) => {
        if (!response.ok) {
          setDiceError(response.error.message ?? response.error.code);
        }
        resolve();
      });
    });
  }, [roomId, canRollDice]);

  const handleSubmitChoice = useCallback(
    async (choiceId: string) => {
      if (!roomId || !canSubmitChoice) {
        return;
      }

      setEventError(null);
      setPendingActionId(choiceId);

      await new Promise<void>((resolve) => {
        socketClient.emit('game:submit-choice', { roomId, choiceId }, (response) => {
          if (!response.ok) {
            setEventError(response.error.message ?? response.error.code);
          }
          setPendingActionId(null);
          resolve();
        });
      });
    },
    [roomId, canSubmitChoice]
  );

  const handleSubmitCustomAnswer = useCallback(
    async ({ text }: { text: string }) => {
      if (!roomId || !roundState || !self || !roundState.roundId) {
        return;
      }
      if (roundState.phase !== 'COLLECTING') {
        setEventError('round_phase_invalid');
        return;
      }

      setEventError(null);
      setSubmittingCustomAnswer(true);

      await new Promise<void>((resolve) => {
        socketClient.emit(
          'answer:submit',
          {
            roomId,
            roundId: roundState.roundId,
            playerId: self.id,
            text,
            attachments: []
          },
          (response: SocketAckSuccess<AnswerSubmittedPayload> | SocketAckError) => {
            if (!response.ok) {
              setEventError(response.error.message ?? response.error.code);
            }
            setSubmittingCustomAnswer(false);
            resolve();
          }
        );
      });
    },
    [roomId, roundState, self]
  );

  const handleSubmitVote = useCallback(
    async ({ choiceId, value, comment }: { choiceId: string; value: 'APPROVE' | 'REJECT'; comment?: string }) => {
      if (!roomId || !roundState || !self || !roundState.roundId) {
        return;
      }
      if (roundState.phase !== 'VOTING') {
        setEventError('round_phase_invalid');
        return;
      }

      setEventError(null);
      setPendingActionId(choiceId);

      await new Promise<void>((resolve) => {
        socketClient.emit(
          'vote:submit',
          {
            roomId,
            roundId: roundState.roundId,
            playerId: self.id,
            answerId: choiceId,
            value,
            comment: comment ?? undefined
          },
          (response: SocketAckSuccess<VotesUpdatedPayload> | SocketAckError) => {
            if (!response.ok) {
              setEventError(response.error.message ?? response.error.code);
            }
            setPendingActionId(null);
            resolve();
          }
        );
      });
    },
    [roomId, roundState, self]
  );

  const statusLabel = room?.status
    ? t(`rooms.labels.status.${room.status}`, { defaultValue: room.status })
    : t('rooms.labels.noData');
  const phaseLabel = room?.phase
    ? t(`roomOverview.phase.${room.phase}`, { defaultValue: room.phase })
    : t('roomOverview.phase.LOBBY');

  const handleReadyToggle = () => {
    if (!roomId || !self) {
      return;
    }
    socketClient.emit('room:ready', { roomId, ready: !(self.isReady ?? false) });
  };

  const handleStartRoom = () => {
    if (!roomId) {
      return;
    }
    socketClient.emit('room:start', { roomId });
  };

  const handleToggleBot = useCallback(() => {
    if (!roomId || !isHost) {
      return;
    }
    setConfigError(null);
    setConfigUpdating(true);

    socketClient.emit(
      'room:config:update',
      { roomId, patch: { botEnabled: !botEnabled } },
      (ack: SocketAckSuccess<RoomConfigChangedPayload> | SocketAckError) => {
        setConfigUpdating(false);
        if (!ack || ack.ok !== true) {
          setConfigError(ack?.error?.message ?? t('rooms.errors.updateConfigFailed'));
        }
      }
    );
  }, [roomId, isHost, botEnabled, t]);

  const handleRefreshState = () => {
    if (!roomId) {
      return;
    }
    socketClient.emit('sync:request', { roomId });
  };

  return (
    <main className="flex min-h-screen flex-col gap-6 bg-slate-950 p-6 text-slate-100">
      <header className="flex flex-col gap-2 rounded-lg bg-slate-900/80 p-6 shadow-xl">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              {room?.name ?? t('rooms.labels.noData')}
            </h1>
            <p className="text-xs uppercase text-slate-400">
              {t('roomOverview.statusLabel')}{' '}
              <span className="text-slate-200">{statusLabel}</span> · {t('roomOverview.phaseLabel')}{' '}
              <span className="text-slate-200">{phaseLabel}</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              onClick={handleRefreshState}
              className="rounded bg-slate-800 px-3 py-2 font-medium text-slate-200 shadow hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!roomId || loading}
            >
              {t('rooms.actions.refresh')}
            </button>
          </div>
        </div>
        {room && (
          <dl className="grid gap-2 text-xs text-slate-300 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="uppercase tracking-wide text-slate-500">{t('rooms.labels.code')}</dt>
              <dd className="font-semibold text-slate-200">{room.code}</dd>
            </div>
            <div>
              <dt className="uppercase tracking-wide text-slate-500">{t('rooms.labels.players')}</dt>
              <dd className="font-semibold text-slate-200">
                {participants.filter((player) => player.status !== 'LEFT').length} / {room.maxPlayers ?? participants.length}
              </dd>
            </div>
            <div>
              <dt className="uppercase tracking-wide text-slate-500">{t('rooms.labels.round')}</dt>
              <dd className="font-semibold text-slate-200">{room.currentRound ?? 0}</dd>
            </div>
            <div>
              <dt className="uppercase tracking-wide text-slate-500">{t('rooms.labels.updatedAt')}</dt>
              <dd className="font-semibold text-slate-200">
                {new Date(room.updatedAt).toLocaleTimeString()}
              </dd>
            </div>
          </dl>
        )}
        {error && <p className="text-sm text-red-400">{error}</p>}
        {configError && <p className="text-sm text-amber-300">{configError}</p>}
        {loading && <p className="text-sm text-slate-400">{t('rooms.loading.connecting')}</p>}
      </header>

      <section className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <article className="space-y-4">
          <RoomOverview
            hostName={room?.host?.displayName ?? null}
            status={room?.status}
            phase={room?.phase}
            timers={state?.timers ?? {}}
            timeline={reversedTimeline}
            botEnabled={botEnabled}
          />
          {isLobbyPhase ? (
            <Lobby
              players={lobbyPlayers}
              roomCode={room?.code ?? roomId ?? '—'}
              self={self}
              onToggleReady={handleReadyToggle}
              readyDisabled={readyDisabled}
              hostActionsEnabled={hostLobbyActionsEnabled}
              onStart={hostLobbyActionsEnabled ? handleStartRoom : undefined}
              startDisabled={startDisabled}
              onToggleBot={hostLobbyActionsEnabled ? handleToggleBot : undefined}
              botEnabled={botEnabled}
              configUpdating={configUpdating}
              readyThreshold={readyThreshold}
            />
          ) :
          gameState ? (
            <div className="space-y-4 rounded-lg bg-slate-900/80 p-6 shadow-xl">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <h2 className="text-lg font-semibold tracking-tight">{t('game.panel.title')}</h2>
                  <p className="text-xs text-slate-400">
                    {t('game.panel.status', {
                      state: t(`game.status.lifecycle.${gameState.lifecycle.state}`, {
                        defaultValue: gameState.lifecycle.state
                      })
                    })}
                  </p>
                  <p className="text-xs text-slate-400">{t('game.panel.round', { round: gameState.turn.round ?? 1 })}</p>
                  {activePlayer && (
                    <p className="text-xs text-slate-400">
                      {t('game.panel.currentPlayer', { name: activePlayer.displayName })}
                    </p>
                  )}
                </div>
                <div className="flex flex-col items-start gap-1 text-xs text-slate-400 sm:items-end">
                  <Dice disabled={!canRollDice} lastRoll={gameState.dice.lastRoll} onRoll={handleRollDice} />
                  <span>
                    {gameState.dice.lastRoll != null
                      ? t('game.dice.lastRoll', { value: gameState.dice.lastRoll })
                      : t('game.dice.label')}
                  </span>
                  {diceError && (
                    <span className="text-red-400">{t('game.dice.error', { message: diceError })}</span>
                  )}
                </div>
              </div>
              <Board board={gameState.board} players={participants} />
              {eventError && (
                <p className="text-sm text-red-400">{t('game.event.error', { message: eventError })}</p>
              )}
              {roundError && (
                <p className="text-sm text-red-400">{t('game.errors.sync', { message: roundError })}</p>
              )}
            </div>
          ) : null}
          {gameLoading && <p className="text-sm text-slate-400">{t('game.status.loading')}</p>}
          {roundLoading && !roundState && <p className="text-sm text-slate-400">{t('game.status.loading')}</p>}
          {!gameState && !gameLoading && room?.status && room.status !== 'LOBBY' && (
            <p className="text-sm text-slate-400">{t('game.status.noGame')}</p>
          )}
          {gameError && (
            <p className="text-sm text-red-400">{t('game.errors.sync', { message: gameError })}</p>
          )}
        </article>
        <TimelinePanel events={reversedTimeline} loading={loading} />
      </section>
      <EventModal
        activeCard={eventCard}
        onSubmitAnswer={handleSubmitChoice}
        onSubmitCustomAnswer={canSubmitCustomAnswer ? handleSubmitCustomAnswer : undefined}
        onSubmitVote={canVote ? handleSubmitVote : undefined}
        disabled={eventDisabled}
        submittingChoiceId={pendingActionId}
        mode={eventMode}
        allowCustomAnswer={canSubmitCustomAnswer}
        allowComments={allowVoteComments}
        statusMessage={eventStatusMessage ?? undefined}
      />
    </main>
  );
}

export async function getServerSideProps({ locale = 'ru' }) {
  return {
    props: {
      ...(await serverSideTranslations(locale, ['common']))
    }
  };
}
