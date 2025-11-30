import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import type { GetServerSideProps } from 'next';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import {
  AnswerSubmittedPayload,
  PlayerState,
  RoomConfigChangedPayload,
  RoomConfigPatch,
  RoomDeletedPayload,
  RoomStatePayload,
  RoundAppeal,
  RoundAppealSubmittedPayload,
  RoundAppealUpdatedPayload,
  RoundVoteAllocations,
  RoundVoteValue,
  RoundAppealVoteChoice,
  RoundAppealStatus,
  VotesUpdatedPayload,
  GameRoundLifecycleEventPayload,
  GameRoundResultsEventPayload,
  GameAppealDiscussionEventPayload,
  GameAppealVoteEventPayload,
  GameAppealStageEventPayload,
  GameAppealResolvedEventPayload,
  GameAppealSessionPayload,
  RoundAppealTone,
} from '@fairpath/shared';
import { Lobby } from '../../components/Lobby';
import { RoomOverview } from '../../components/RoomOverview';
import { TimelinePanel } from '../../components/TimelinePanel';
import { GameView } from '../../components/GameView';
import {
  RoomSettingsModal,
  type RoomSettingsValues,
} from '../../components/RoomSettingsModal';
import { useRoomState } from '../../lib/useRoomState';
import { useRoundState } from '../../lib/useRoundState';
import { useGameSession } from '../../lib/useGameSession';
import { useGameFlow } from '../../hooks/useGameFlow';
import { GameFlowView } from '../../components/GameFlowView';
import {
  socketClient,
  syncSocketUserId,
  getSocketUserId,
} from '../../lib/socket';

const BACKEND_BASE =
  process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:4200';
const DEFAULT_ROOM_SETTINGS: RoomSettingsValues = {
  name: '',
  minPlayers: 1,
  maxPlayers: 6,
  roundLimit: 6,
  collectTimerSec: 120,
  turnTimerSec: 120,
  reviewTimerSec: 90,
  readyTimerSec: 60,
  privacy: 'PUBLIC',
  allowSpectators: false,
  autoAdvance: true,
  botEnabled: false,
};

type SocketAckSuccess<T> = { ok: true; data: T };
type SocketAckError = { ok: false; error: { code: string; message?: string } };
type SocketAck<T> = SocketAckSuccess<T> | SocketAckError | undefined;

function decodeUserIdFromToken(token: string | null): string | null {
  if (!token || typeof token !== 'string') {
    return null;
  }

  if (typeof window === 'undefined' || typeof window.atob !== 'function') {
    return null;
  }

  const segments = token.split('.');
  if (segments.length < 2) {
    return null;
  }

  try {
    const payloadSegment = segments[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = payloadSegment.padEnd(
      payloadSegment.length + ((4 - (payloadSegment.length % 4)) % 4),
      '=',
    );
    const decoded = window.atob(padded);
    const payload = JSON.parse(decoded);
    const sub = payload?.sub;
    return typeof sub === 'string' && sub.trim().length > 0 ? sub : null;
  } catch (error) {
    console.warn('Failed to decode access token payload', error);
    return null;
  }
}

function mapValuesToPatch(values: RoomSettingsValues): RoomConfigPatch {
  return {
    name: values.name,
    minPlayers: values.minPlayers,
    maxPlayers: values.maxPlayers,
    roundLimit: values.roundLimit,
    collectTimerSec: values.collectTimerSec,
    turnTimerSec: values.turnTimerSec,
    reviewTimerSec: values.reviewTimerSec,
    readyTimerSec: values.readyTimerSec,
    privacy: values.privacy,
    allowSpectators: values.allowSpectators,
    autoAdvance: values.autoAdvance,
    botEnabled: values.botEnabled,
  } satisfies RoomConfigPatch;
}

export default function GameRoomPage() {
  const { t } = useTranslation('common');
  const router = useRouter();
  const roomIdParam = router.query.roomId;
  const roomId = typeof roomIdParam === 'string' ? roomIdParam : undefined;

  const {
    state,
    reversedTimeline,
    loading,
    error,
    deletion,
    deleted,
    passwordPrompt,
    authRequired,
    submitPassword: submitRoomPassword,
  } = useRoomState(roomId);
  const room = state?.room ?? null;
  const {
    state: roundState,
    assignments: roundAssignments,
    loading: roundLoading,
    error: roundError,
  } = useRoundState(roomId);
  const {
    state: gameState,
    loading: gameLoading,
    error: gameError,
  } = useGameSession(roomId);
  const gameFlow = useGameFlow(roomId);

  const players = useMemo<PlayerState[]>(() => room?.players ?? [], [room]);
  const spectators = useMemo<PlayerState[]>(
    () => room?.spectators ?? [],
    [room],
  );
  const activePlayers = useMemo(
    () => players.filter((player) => player.status !== 'LEFT'),
    [players],
  );

  const [viewerUserId, setViewerUserId] = useState<string | null>(null);
  const [socketIdentity, setSocketIdentity] = useState<string | null>(() =>
    getSocketUserId(),
  );

  const [readyPending, setReadyPending] = useState(false);
  const [readyError, setReadyError] = useState<string | null>(null);
  const [startPending, setStartPending] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [deletePending, setDeletePending] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [configUpdating, setConfigUpdating] = useState(false);
  const [configError, setConfigError] = useState<string | null>(null);
  const [endPending, setEndPending] = useState(false);
  const [endError, setEndError] = useState<string | null>(null);
  const [answerStatus, setAnswerStatus] = useState<{
    isPending: boolean;
    error: string | null;
  }>(() => ({
    isPending: false,
    error: null,
  }));
  const [voteStatus, setVoteStatus] = useState<{
    isPending: boolean;
    error: string | null;
    answeringId: string | null;
  }>(() => ({
    isPending: false,
    error: null,
    answeringId: null,
  }));
  const [appealStatus, setAppealStatus] = useState<{
    isPending: boolean;
    error: string | null;
    answerId: string | null;
    appealId: string | null;
  }>(() => ({
    isPending: false,
    error: null,
    answerId: null,
    appealId: null,
  }));
  const [flowStartStatus, setFlowStartStatus] = useState<{
    isPending: boolean;
    error: string | null;
  }>(() => ({
    isPending: false,
    error: null,
  }));
  const [flowEndStatus, setFlowEndStatus] = useState<{
    isPending: boolean;
    error: string | null;
  }>(() => ({
    isPending: false,
    error: null,
  }));
  const [flowNextStatus, setFlowNextStatus] = useState<{
    isPending: boolean;
    error: string | null;
  }>(() => ({
    isPending: false,
    error: null,
  }));
  const [flowAnswerStatus, setFlowAnswerStatus] = useState<{
    isPending: boolean;
    error: string | null;
  }>(() => ({
    isPending: false,
    error: null,
  }));
  const [flowRatingStatus, setFlowRatingStatus] = useState<{
    isPending: boolean;
    error: string | null;
  }>(() => ({
    isPending: false,
    error: null,
  }));
  const [flowAppealStatus, setFlowAppealStatus] = useState<{
    isPending: boolean;
    error: string | null;
  }>(() => ({
    isPending: false,
    error: null,
  }));
  const [flowAppealCommentStatus, setFlowAppealCommentStatus] = useState<{
    isPending: boolean;
    error: string | null;
  }>(() => ({
    isPending: false,
    error: null,
  }));
  const [flowAppealVoteStatus, setFlowAppealVoteStatus] = useState<{
    isPending: boolean;
    error: string | null;
    choice: RoundAppealVoteChoice | null;
  }>(() => ({
    isPending: false,
    error: null,
    choice: null,
  }));
  const [flowAppealAdvanceStatus, setFlowAppealAdvanceStatus] = useState<{
    isPending: boolean;
    error: string | null;
  }>(() => ({
    isPending: false,
    error: null,
  }));
  const [flowAppealResolveStatus, setFlowAppealResolveStatus] = useState<{
    isPending: boolean;
    error: string | null;
  }>(() => ({
    isPending: false,
    error: null,
  }));
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [joinPassword, setJoinPassword] = useState('');
  const [joinPasswordSubmitting, setJoinPasswordSubmitting] = useState(false);
  const [joinPasswordError, setJoinPasswordError] = useState<string | null>(
    null,
  );

  const authRedirectTarget = useMemo(() => {
    if (typeof router.asPath === 'string' && router.asPath.length > 0) {
      return router.asPath;
    }

    if (roomId) {
      return `/game/${roomId}`;
    }

    return '/rooms';
  }, [roomId, router.asPath]);

  const loginRedirectHref = useMemo(
    () => ({
      pathname: '/auth/login',
      query: { redirect: authRedirectTarget },
    } as const),
    [authRedirectTarget],
  );

  const registerRedirectHref = useMemo(
    () => ({
      pathname: '/auth/register',
      query: { redirect: authRedirectTarget },
    } as const),
    [authRedirectTarget],
  );

  useEffect(() => {
    if (!passwordPrompt.required) {
      setJoinPassword('');
      setJoinPasswordError(null);
      setJoinPasswordSubmitting(false);
      return;
    }

    if (passwordPrompt.error) {
      setJoinPasswordError(passwordPrompt.error);
    }
  }, [passwordPrompt.required, passwordPrompt.error]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const token = window.localStorage.getItem('accessToken');
    const decoded = decodeUserIdFromToken(token);
    if (decoded) {
      setViewerUserId(decoded);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !roomId) {
      setShareUrl(null);
      return;
    }

    const origin = window.location.origin;
    setShareUrl(`${origin}/game/${roomId}`);
  }, [roomId]);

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
    const controller = new AbortController();

    const fetchProfile = async () => {
      try {
        const response = await fetch(`${BACKEND_BASE}/api/profile`, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          signal: controller.signal,
        });

        if (!response.ok) {
          if (!cancelled && response.status === 401) {
            setViewerUserId(null);
          }
          return;
        }

        const json = await response.json();
        if (!cancelled) {
          const profileId = json?.profile?.id;
          if (typeof profileId === 'string' && profileId.trim().length > 0) {
            setViewerUserId(profileId);
          }
        }
      } catch (profileError) {
        console.warn('Failed to fetch profile for room view', profileError);
      }
    };

    fetchProfile();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  useEffect(() => {
    if (!viewerUserId) {
      setSocketIdentity(getSocketUserId());
      return;
    }

    const current = getSocketUserId();
    if (viewerUserId !== current) {
      syncSocketUserId(viewerUserId);
      setSocketIdentity(viewerUserId);
    } else {
      setSocketIdentity(current);
    }
  }, [viewerUserId]);

  const resolvedUserId = viewerUserId ?? socketIdentity ?? undefined;

  useEffect(() => {
    setAnswerStatus({ isPending: false, error: null });
    setVoteStatus({ isPending: false, error: null, answeringId: null });
    setAppealStatus({
      isPending: false,
      error: null,
      answerId: null,
      appealId: null,
    });
  }, [roundState?.roundId]);

  useEffect(() => {
    setFlowAnswerStatus({ isPending: false, error: null });
    setFlowRatingStatus({ isPending: false, error: null });
    setFlowAppealStatus({ isPending: false, error: null });
  }, [gameFlow.state?.currentRound?.roundNumber]);

  useEffect(() => {
    setFlowAppealCommentStatus({ isPending: false, error: null });
    setFlowAppealVoteStatus({ isPending: false, error: null, choice: null });
    setFlowAppealAdvanceStatus({ isPending: false, error: null });
    setFlowAppealResolveStatus({ isPending: false, error: null });
  }, [gameFlow.state?.currentRound?.activeAppeal?.id]);

  const self = useMemo(() => {
    if (!resolvedUserId) {
      return null;
    }

    return (
      players.find(
        (player) =>
          player.userId === resolvedUserId || player.id === resolvedUserId,
      ) ??
      spectators.find(
        (spectator) =>
          spectator.userId === resolvedUserId ||
          spectator.id === resolvedUserId,
      ) ??
      null
    );
  }, [players, spectators, resolvedUserId]);

  const hostPlayer = useMemo(
    () =>
      room
        ? (players.find(
            (player) =>
              player.id === room.hostId || player.userId === room.hostId,
          ) ?? null)
        : null,
    [room, players],
  );

  const isHost = Boolean(
    (resolvedUserId && room?.hostId && room.hostId === resolvedUserId) ||
      self?.role === 'HOST' ||
      self?.isHost,
  );

  const isSpectator = self?.role === 'SPECTATOR';
  const canEndRoom = Boolean(isHost && room && room.status !== 'FINISHED');

  const isLobbyPhase = room?.status === 'LOBBY' || room?.phase === 'LOBBY';
  const readyThreshold =
    room?.readyThreshold ?? room?.config?.minPlayers ?? null;
  const readyCount = useMemo(
    () => activePlayers.filter((player) => player.isReady).length,
    [activePlayers],
  );
  const allowSoloStart = activePlayers.length <= 1;
  const notEnoughReady =
    readyThreshold != null && readyCount < readyThreshold && !allowSoloStart;

  const readyDisabled =
    !roomId ||
    loading ||
    !isLobbyPhase ||
    deletePending ||
    readyPending ||
    isSpectator;
  const hostLobbyActionsEnabled = Boolean(isHost && isLobbyPhase);
  const startDisabled =
    !roomId ||
    !hostLobbyActionsEnabled ||
    notEnoughReady ||
    deletePending ||
    startPending ||
    activePlayers.length === 0;

  const settingsValues = useMemo<RoomSettingsValues>(() => {
    if (!room) {
      return DEFAULT_ROOM_SETTINGS;
    }

    const config = room.config ?? {};
    const reviewTimerSec =
      config.reviewTimerSec ??
      config.voteTimerSec ??
      DEFAULT_ROOM_SETTINGS.reviewTimerSec;

    return {
      name: room.name ?? DEFAULT_ROOM_SETTINGS.name,
      minPlayers: config.minPlayers ?? DEFAULT_ROOM_SETTINGS.minPlayers,
      maxPlayers: config.maxPlayers ?? DEFAULT_ROOM_SETTINGS.maxPlayers,
      roundLimit:
        config.roundLimit ??
        room.roundLimit ??
        DEFAULT_ROOM_SETTINGS.roundLimit,
      collectTimerSec:
        config.collectTimerSec ?? DEFAULT_ROOM_SETTINGS.collectTimerSec,
      turnTimerSec: config.turnTimerSec ?? DEFAULT_ROOM_SETTINGS.turnTimerSec,
      reviewTimerSec,
      readyTimerSec:
        config.readyTimerSec ?? DEFAULT_ROOM_SETTINGS.readyTimerSec,
      privacy: config.privacy ?? (room.isPrivate ? 'PRIVATE' : 'PUBLIC'),
      allowSpectators:
        config.allowSpectators ??
        room.allowSpectators ??
        DEFAULT_ROOM_SETTINGS.allowSpectators,
      autoAdvance:
        config.autoAdvance ??
        room.autoAdvance ??
        DEFAULT_ROOM_SETTINGS.autoAdvance,
      botEnabled: config.botEnabled ?? DEFAULT_ROOM_SETTINGS.botEnabled,
    } satisfies RoomSettingsValues;
  }, [room]);

  const handleToggleReady = useCallback(() => {
    if (!roomId || !self || self.role === 'SPECTATOR' || readyPending) {
      return;
    }

    setReadyPending(true);
    setReadyError(null);

    const nextReady = !self.isReady;

    socketClient.emit(
      'room:ready',
      { roomId, ready: nextReady },
      (ack: SocketAck<void>) => {
        setReadyPending(false);

        if (!ack || !ack.ok) {
          const message =
            ack?.error?.message ?? t('rooms.errors.updateReadyFailed');
          setReadyError(message);
        }
      },
    );
  }, [readyPending, roomId, self, t]);

  const handleStart = useCallback(() => {
    if (!roomId || !isHost || startPending) {
      return;
    }

    setStartPending(true);
    setStartError(null);

    socketClient.emit(
      'room:start',
      { roomId },
      (ack: SocketAck<RoomStatePayload>) => {
        setStartPending(false);
        if (!ack || !ack.ok) {
          const message = ack?.error?.message ?? t('rooms.errors.startFailed');
          setStartError(message);
          return;
        }
      },
    );
  }, [isHost, roomId, startPending, t]);

  const handleConfigUpdate = useCallback(
    (patch: RoomConfigPatch) =>
      new Promise<void>((resolve) => {
        if (!roomId) {
          setConfigError(t('rooms.errors.updateConfigFailed'));
          resolve();
          return;
        }

        setConfigUpdating(true);
        setConfigError(null);

        socketClient.emit(
          'room:config:update',
          { roomId, patch },
          (ack: SocketAck<RoomConfigChangedPayload>) => {
            setConfigUpdating(false);

            if (!ack || !ack.ok) {
              const message =
                ack?.error?.message ?? t('rooms.errors.updateConfigFailed');
              setConfigError(message);
            } else {
              setSettingsOpen(false);
            }

            resolve();
          },
        );
      }),
    [roomId, t],
  );

  const handleSettingsSubmit = useCallback(
    async (values: RoomSettingsValues) => {
      await handleConfigUpdate(mapValuesToPatch(values));
    },
    [handleConfigUpdate],
  );

  const handleToggleBot = useCallback(() => {
    if (!room) {
      return;
    }

    void handleConfigUpdate({ botEnabled: !room.config?.botEnabled });
  }, [handleConfigUpdate, room]);

  const resolveFlowError = useCallback(
    (
      payload: { code?: string; message?: string } | undefined,
      fallbackCode: string,
    ) => {
      const base = payload?.message ?? payload?.code ?? fallbackCode;
      return t('gameFlow.errors.generic', { message: base });
    },
    [t],
  );

  const handleFlowStartRound = useCallback(() => {
    if (!roomId || flowStartStatus.isPending) {
      return;
    }

    setFlowStartStatus({ isPending: true, error: null });
    socketClient.emit(
      'game:startRound',
      { roomId },
      (ack: SocketAck<GameRoundLifecycleEventPayload>) => {
        if (!ack || ack.ok) {
          setFlowStartStatus({ isPending: false, error: null });
          return;
        }
        setFlowStartStatus({
          isPending: false,
          error: resolveFlowError(ack.error, 'game_start_round_failed'),
        });
      },
    );
  }, [roomId, flowStartStatus.isPending, resolveFlowError]);

  const handleFlowEndRound = useCallback(() => {
    if (!roomId || flowEndStatus.isPending) {
      return;
    }

    setFlowEndStatus({ isPending: true, error: null });
    socketClient.emit(
      'game:endRound',
      { roomId },
      (ack: SocketAck<GameRoundResultsEventPayload>) => {
        if (!ack || ack.ok) {
          setFlowEndStatus({ isPending: false, error: null });
          return;
        }
        setFlowEndStatus({
          isPending: false,
          error: resolveFlowError(ack.error, 'game_end_round_failed'),
        });
      },
    );
  }, [roomId, flowEndStatus.isPending, resolveFlowError]);

  const handleFlowNextRound = useCallback(() => {
    if (!roomId || flowNextStatus.isPending) {
      return;
    }

    setFlowNextStatus({ isPending: true, error: null });
    socketClient.emit(
      'game:nextRound',
      { roomId },
      (ack: SocketAck<GameRoundLifecycleEventPayload | null>) => {
        if (!ack || ack.ok) {
          setFlowNextStatus({ isPending: false, error: null });
          return;
        }
        setFlowNextStatus({
          isPending: false,
          error: resolveFlowError(ack.error, 'game_next_round_failed'),
        });
      },
    );
  }, [roomId, flowNextStatus.isPending, resolveFlowError]);

  const handleFlowSubmitAnswer = useCallback(
    (text: string) =>
      new Promise<void>((resolve) => {
        if (!roomId || !self) {
          setFlowAnswerStatus({
            isPending: false,
            error: t('gameFlow.errors.missingPlayer'),
          });
          resolve();
          return;
        }

        const trimmed = text.trim();
        if (trimmed.length < 5) {
          setFlowAnswerStatus({
            isPending: false,
            error: t('gameFlow.errors.answerTooShort'),
          });
          resolve();
          return;
        }

        setFlowAnswerStatus({ isPending: true, error: null });
        socketClient.emit(
          'game:submitAnswer',
          {
            roomId,
            playerId: self.id,
            text: trimmed,
          },
          (ack: SocketAck<GameRoundLifecycleEventPayload>) => {
            if (!ack || ack.ok) {
              setFlowAnswerStatus({ isPending: false, error: null });
            } else {
              setFlowAnswerStatus({
                isPending: false,
                error: resolveFlowError(ack.error, 'game_submit_answer_failed'),
              });
            }
            resolve();
          },
        );
      }),
    [roomId, self, resolveFlowError, t],
  );

  const handleFlowSubmitRating = useCallback(
    (input: {
      answerId: string;
      honesty: number;
      justice: number;
      responsibility: number;
    }) =>
      new Promise<void>((resolve) => {
        if (!roomId || !self) {
          setFlowRatingStatus({
            isPending: false,
            error: t('gameFlow.errors.missingPlayer'),
          });
          resolve();
          return;
        }

        if (!input.answerId) {
          setFlowRatingStatus({
            isPending: false,
            error: t('gameFlow.errors.missingAssignment'),
          });
          resolve();
          return;
        }

        setFlowRatingStatus({ isPending: true, error: null });
        socketClient.emit(
          'game:submitRating',
          {
            roomId,
            reviewerId: self.id,
            answerId: input.answerId,
            honesty: Math.max(0, Math.min(1, input.honesty)),
            justice: Math.max(0, Math.min(1, input.justice)),
            responsibility: Math.max(0, Math.min(1, input.responsibility)),
          },
          (
            ack: SocketAck<
              GameRoundLifecycleEventPayload | GameRoundResultsEventPayload
            >,
          ) => {
            if (!ack || ack.ok) {
              setFlowRatingStatus({ isPending: false, error: null });
            } else {
              setFlowRatingStatus({
                isPending: false,
                error: resolveFlowError(ack.error, 'game_submit_rating_failed'),
              });
            }
            resolve();
          },
        );
      }),
    [roomId, self, resolveFlowError, t],
  );

  const handleFlowSubmitAppeal = useCallback(
    async (input: {
      answerId: string;
      ratingId: string;
      roundNumber: number;
      justice: number;
      responsibility: number;
      tone?: RoundAppealTone;
      reason?: string | null;
    }) => {
      if (!roomId || !self) {
        setFlowAppealStatus({
          isPending: false,
          error: t('gameFlow.errors.missingPlayer'),
        });
        return false;
      }

      setFlowAppealStatus({ isPending: true, error: null });

      const tone: RoundAppealTone = input.tone ?? 'calm';

      const success = await new Promise<boolean>((resolve) => {
        socketClient.emit(
          'game:appeal:start',
          {
            roomId,
            roundNumber: input.roundNumber,
            answerId: input.answerId,
            ratingId: input.ratingId,
            playerId: self.id,
            tone,
            ...(input.reason ? { reason: input.reason } : {}),
          },
          (ack: SocketAck<GameAppealSessionPayload>) => {
            if (!ack || ack.ok) {
              setFlowAppealStatus({ isPending: false, error: null });
              resolve(true);
              return;
            }

            const message = resolveFlowError(
              ack.error,
              'game_appeal_start_failed',
            );
            setFlowAppealStatus({ isPending: false, error: message });
            resolve(false);
          },
        );
      });

      return success;
    },
    [roomId, resolveFlowError, self, t],
  );

  const handleFlowCommentAppeal = useCallback(
    async (input: {
      appealId: string;
      roundNumber: number;
      message: string;
    }) => {
      if (!roomId || !self) {
        setFlowAppealCommentStatus({
          isPending: false,
          error: t('gameFlow.errors.missingPlayer'),
        });
        return false;
      }

      const trimmed = input.message.trim();
      if (trimmed.length === 0) {
        setFlowAppealCommentStatus({
          isPending: false,
          error: t('gameFlow.errors.commentEmpty'),
        });
        return false;
      }

      setFlowAppealCommentStatus({ isPending: true, error: null });

      const success = await new Promise<boolean>((resolve) => {
        socketClient.emit(
          'game:appeal:comment',
          {
            roomId,
            roundNumber: input.roundNumber,
            appealId: input.appealId,
            authorId: self.id,
            message: trimmed,
          },
          (ack: SocketAck<GameAppealDiscussionEventPayload>) => {
            if (!ack || ack.ok) {
              setFlowAppealCommentStatus({
                isPending: false,
                error: null,
              });
              resolve(true);
              return;
            }

            const message = resolveFlowError(
              ack.error,
              'game_appeal_comment_failed',
            );
            setFlowAppealCommentStatus({
              isPending: false,
              error: message,
            });
            resolve(false);
          },
        );
      });

      return success;
    },
    [resolveFlowError, roomId, self, t],
  );

  const handleFlowVoteAppeal = useCallback(
    async (input: {
      appealId: string;
      roundNumber: number;
      choice: RoundAppealVoteChoice;
    }) => {
      if (!roomId || !self) {
        setFlowAppealVoteStatus({
          isPending: false,
          error: t('gameFlow.errors.missingPlayer'),
          choice: null,
        });
        return false;
      }

      setFlowAppealVoteStatus({
        isPending: true,
        error: null,
        choice: input.choice,
      });

      const success = await new Promise<boolean>((resolve) => {
        socketClient.emit(
          'game:appeal:vote',
          {
            roomId,
            roundNumber: input.roundNumber,
            appealId: input.appealId,
            voterId: self.id,
            choice: input.choice,
          },
          (ack: SocketAck<GameAppealVoteEventPayload>) => {
            if (!ack || ack.ok) {
              setFlowAppealVoteStatus({
                isPending: false,
                error: null,
                choice: input.choice,
              });
              resolve(true);
              return;
            }

            const message = resolveFlowError(
              ack.error,
              'game_appeal_vote_failed',
            );
            setFlowAppealVoteStatus({
              isPending: false,
              error: message,
              choice: null,
            });
            resolve(false);
          },
        );
      });

      return success;
    },
    [resolveFlowError, roomId, self, t],
  );

  const handleFlowAdvanceAppeal = useCallback(
    async (input: {
      appealId: string;
      roundNumber: number;
      targetStage?: 'DISCUSSION' | 'VOTING';
      deadlineSeconds?: number;
    }) => {
      if (!roomId || !self || !isHost) {
        setFlowAppealAdvanceStatus({
          isPending: false,
          error: isHost
            ? t('gameFlow.errors.missingPlayer')
            : t('gameFlow.errors.hostOnly'),
        });
        return false;
      }

      setFlowAppealAdvanceStatus({ isPending: true, error: null });

      const success = await new Promise<boolean>((resolve) => {
        socketClient.emit(
          'game:appeal:advance',
          {
            roomId,
            roundNumber: input.roundNumber,
            appealId: input.appealId,
            actorId: self.id,
            targetStage: input.targetStage ?? 'DISCUSSION',
            ...(input.deadlineSeconds !== undefined
              ? { deadlineSeconds: input.deadlineSeconds }
              : {}),
          },
          (ack: SocketAck<GameAppealStageEventPayload>) => {
            if (!ack || ack.ok) {
              setFlowAppealAdvanceStatus({
                isPending: false,
                error: null,
              });
              resolve(true);
              return;
            }

            const message = resolveFlowError(
              ack.error,
              'game_appeal_advance_failed',
            );
            setFlowAppealAdvanceStatus({
              isPending: false,
              error: message,
            });
            resolve(false);
          },
        );
      });

      return success;
    },
    [isHost, resolveFlowError, roomId, self, t],
  );

  const handleFlowResolveAppeal = useCallback(
    async (input: {
      appealId: string;
      roundNumber: number;
      status: Exclude<RoundAppealStatus, 'PENDING'>;
      finalJustice?: number;
      finalResponsibility?: number;
      finalScore?: number | null;
      notes?: string | null;
    }) => {
      if (!roomId || !self || !isHost) {
        setFlowAppealResolveStatus({
          isPending: false,
          error: isHost
            ? t('gameFlow.errors.missingPlayer')
            : t('gameFlow.errors.hostOnly'),
        });
        return false;
      }

      setFlowAppealResolveStatus({ isPending: true, error: null });

      const success = await new Promise<boolean>((resolve) => {
        socketClient.emit(
          'game:appeal:resolve',
          {
            roomId,
            roundNumber: input.roundNumber,
            appealId: input.appealId,
            actorId: self.id,
            status: input.status,
            ...(input.finalJustice !== undefined
              ? { finalJustice: input.finalJustice }
              : {}),
            ...(input.finalResponsibility !== undefined
              ? { finalResponsibility: input.finalResponsibility }
              : {}),
            ...(input.finalScore !== undefined
              ? { finalScore: input.finalScore }
              : {}),
            ...(input.notes !== undefined ? { notes: input.notes } : {}),
          },
          (ack: SocketAck<GameAppealResolvedEventPayload>) => {
            if (!ack || ack.ok) {
              setFlowAppealResolveStatus({
                isPending: false,
                error: null,
              });
              resolve(true);
              return;
            }

            const message = resolveFlowError(
              ack.error,
              'game_appeal_resolve_failed',
            );
            setFlowAppealResolveStatus({
              isPending: false,
              error: message,
            });
            resolve(false);
          },
        );
      });

      return success;
    },
    [isHost, resolveFlowError, roomId, self, t],
  );

  const handleEndRoom = useCallback(async () => {
    if (!roomId || !isHost || endPending) {
      return;
    }

    setEndPending(true);
    setEndError(null);

    try {
      if (typeof window === 'undefined') {
        setEndError(t('rooms.errors.endFailed'));
        return;
      }

      const token = window.localStorage.getItem('accessToken');
      if (!token) {
        setEndError(t('rooms.errors.authRequiredManage'));
        return;
      }

      const response = await fetch(`${BACKEND_BASE}/api/rooms/${roomId}/end`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const json = await response
          .json()
          .catch(() => ({}) as { error?: string; message?: string });
        const message =
          json.error ?? json.message ?? t('rooms.errors.endFailed');
        setEndError(message);
      }
    } catch (err) {
      setEndError(t('rooms.errors.generic', { message: String(err) }));
    } finally {
      setEndPending(false);
    }
  }, [roomId, isHost, endPending, t]);

  const handleSubmitAnswer = useCallback(
    async (text: string) => {
      if (!room || !roundState || !self) {
        return;
      }

      setAnswerStatus({ isPending: true, error: null });

      await new Promise<void>((resolve) => {
        socketClient.emit(
          'answer:submit',
          {
            roomId: room.id,
            roundId: roundState.roundId,
            playerId: self.id,
            text,
          },
          (ack: SocketAck<AnswerSubmittedPayload>) => {
            if (!ack || !ack.ok) {
              const message =
                ack?.error?.message ??
                ack?.error?.code ??
                t('rooms.errors.generic', { message: 'answer_submit_failed' });
              setAnswerStatus({ isPending: false, error: message });
            } else {
              setAnswerStatus({ isPending: false, error: null });
            }
            resolve();
          },
        );
      });
    },
    [room, roundState, self, t],
  );

  const handleSubmitVote = useCallback(
    async (
      answerId: string,
      value: RoundVoteValue,
      weight: number,
      allocations: RoundVoteAllocations,
    ) => {
      if (!room || !roundState || !self) {
        return false;
      }

      setVoteStatus({ isPending: true, error: null, answeringId: answerId });

      const success = await new Promise<boolean>((resolve) => {
        socketClient.emit(
          'vote:submit',
          {
            roomId: room.id,
            roundId: roundState.roundId,
            playerId: self.id,
            answerId,
            value,
            weight,
            allocations,
          },
          (ack: SocketAck<VotesUpdatedPayload>) => {
            if (!ack || !ack.ok) {
              const message =
                ack?.error?.message ??
                ack?.error?.code ??
                t('rooms.errors.generic', { message: 'vote_submit_failed' });
              setVoteStatus({
                isPending: false,
                error: message,
                answeringId: answerId,
              });
              resolve(false);
              return;
            }

            setVoteStatus({ isPending: false, error: null, answeringId: null });
            resolve(true);
          },
        );
      });

      return success;
    },
    [room, roundState, self, t],
  );

  const handleSubmitAppeal = useCallback(
    async (answerId: string, reason?: string | null) => {
      if (!room || !roundState || !self) {
        return false;
      }

      setAppealStatus({
        isPending: true,
        error: null,
        answerId,
        appealId: null,
      });

      const success = await new Promise<boolean>((resolve) => {
        socketClient.emit(
          'round:appeal',
          {
            roomId: room.id,
            roundId: roundState.roundId,
            playerId: self.id,
            answerId,
            tone: 'calm',
            ...(reason !== undefined ? { reason } : {})
          },
          (ack: SocketAck<RoundAppealSubmittedPayload>) => {
            if (!ack || !ack.ok) {
              const message =
                ack?.error?.message ??
                ack?.error?.code ??
                t('rooms.errors.generic', { message: 'appeal_submit_failed' });
              setAppealStatus({
                isPending: false,
                error: message,
                answerId,
                appealId: null,
              });
              resolve(false);
              return;
            }

            setAppealStatus({
              isPending: false,
              error: null,
              answerId: null,
              appealId: null,
            });
            resolve(true);
          },
        );
      });

      return success;
    },
    [room, roundState, self, t],
  );

  const handleResolveAppeal = useCallback(
    async (
      appealId: string,
      status: Exclude<RoundAppeal['status'], 'PENDING'>,
      answerId: string,
      notes?: string | null,
    ) => {
      if (!roomId || !roundState || !self || !room) {
        return false;
      }

      setAppealStatus({ isPending: true, error: null, answerId, appealId });

      const success = await new Promise<boolean>((resolve) => {
        socketClient.emit(
          'round:appeal:resolve',
          {
            roomId,
            roundId: roundState.roundId,
            appealId,
            playerId: self.id,
            status,
            ...(notes !== undefined ? { notes } : {}),
          },
          (ack: SocketAck<RoundAppealUpdatedPayload>) => {
            if (!ack || !ack.ok) {
              const message =
                ack?.error?.message ??
                ack?.error?.code ??
                t('rooms.errors.generic', { message: 'appeal_resolve_failed' });
              setAppealStatus({
                isPending: false,
                error: message,
                answerId,
                appealId,
              });
              resolve(false);
              return;
            }

            setAppealStatus({
              isPending: false,
              error: null,
              answerId: null,
              appealId: null,
            });
            resolve(true);
          },
        );
      });

      return success;
    },
    [roomId, roundState, self, room, t],
  );

  const handleDeleteRoom = useCallback(() => {
    if (!roomId || deletePending) {
      return;
    }

    if (typeof window !== 'undefined') {
      const confirmed = window.confirm(t('rooms.confirmations.delete'));
      if (!confirmed) {
        return;
      }
    }

    setDeletePending(true);
    setDeleteError(null);

    socketClient.emit(
      'room:delete',
      { roomId },
      (ack: SocketAck<RoomDeletedPayload>) => {
        setDeletePending(false);

        if (!ack || !ack.ok) {
          const message = ack?.error?.message ?? t('rooms.errors.deleteFailed');
          setDeleteError(message);
          return;
        }
      },
    );
  }, [deletePending, roomId, t]);

  useEffect(() => {
    if (!deleted || deletePending) {
      return;
    }

    const redirect = setTimeout(() => {
      void router.replace('/rooms');
    }, 2500);

    return () => clearTimeout(redirect);
  }, [deleted, deletePending, router]);

  useEffect(() => {
    if (room?.status === 'FINISHED') {
      setEndPending(false);
      setEndError(null);
    }
  }, [room?.status]);

  const handleJoinPasswordSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (joinPasswordSubmitting) {
        return;
      }

      const trimmed = joinPassword.trim();
      if (trimmed.length === 0) {
        setJoinPasswordError(t('rooms.passwordPrompt.required'));
        return;
      }

      setJoinPasswordError(null);
      setJoinPasswordSubmitting(true);
      const result = await submitRoomPassword(trimmed);
      setJoinPasswordSubmitting(false);

      if (!result.ok) {
        if (
          result.code === 'password_required' ||
          result.code === 'invalid_password'
        ) {
          return;
        }

        if (result.message) {
          setJoinPasswordError(result.message);
        } else {
          setJoinPasswordError(t('rooms.errors.joinFailed'));
        }
        return;
      }

      setJoinPassword('');
      setJoinPasswordError(null);
    },
    [
      joinPassword,
      joinPasswordSubmitting,
      submitRoomPassword,
      t,
    ],
  );

  const handleJoinPasswordCancel = useCallback(() => {
    setJoinPassword('');
    setJoinPasswordError(null);
    setJoinPasswordSubmitting(false);
    void router.push('/rooms');
  }, [router]);

  const hostName = hostPlayer?.displayName ?? null;
  const timelineEvents = reversedTimeline ?? [];
  const timelineLoading =
    loading || roundLoading || gameLoading || gameFlow.loading;
  const isGameFlowReady = Boolean(gameFlow.state);
  const showGameFlowView =
    isGameFlowReady || (gameFlow.loading && !gameFlow.error);
  const renderGameFlowView = Boolean(
    room && room.status !== 'LOBBY' && showGameFlowView,
  );
  const renderLegacyGameView = Boolean(
    room && room.status !== 'LOBBY' && !showGameFlowView,
  );

  const alertMessages = [
    readyError,
    startError,
    deleteError,
    roundError,
    gameError,
    gameFlow.error,
    endError,
  ].filter(Boolean) as string[];
  const showEmptyState = !room && !loading && !deleted;

  if (authRequired) {
    return (
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-16 text-slate-100">
        <header className="space-y-2">
          <h1 className="text-2xl font-semibold">
            {t('rooms.errors.authRequiredJoin.title')}
          </h1>
          <p className="text-sm text-slate-400">
            {t('rooms.errors.authRequiredJoin.description')}
          </p>
        </header>

        <div className="flex flex-wrap gap-3">
          <Link
            href={loginRedirectHref}
            className="inline-flex items-center justify-center rounded-md bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-sky-500"
          >
            {t('rooms.errors.authRequiredJoin.login')}
          </Link>
          <Link
            href={registerRedirectHref}
            className="inline-flex items-center justify-center rounded-md border border-slate-600 px-4 py-2 text-sm font-semibold text-slate-100 transition hover:border-slate-500 hover:bg-slate-800"
          >
            {t('rooms.errors.authRequiredJoin.register')}
          </Link>
        </div>
      </main>
    );
  }

  return (
    <>
      {passwordPrompt.required ? (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-950/80 px-4">
          <div
            className="w-full max-w-sm rounded-lg border border-slate-700 bg-slate-900 p-6 shadow-lg"
            role="dialog"
            aria-modal="true"
            aria-labelledby="room-password-title"
          >
            <h2
              id="room-password-title"
              className="text-lg font-semibold text-slate-100"
            >
              {t('rooms.passwordPrompt.title')}
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              {t('rooms.passwordPrompt.description')}
            </p>

            <form
              className="mt-4 space-y-4"
              onSubmit={handleJoinPasswordSubmit}
            >
              {joinPasswordError ? (
                <div className="rounded-md border border-rose-500/70 bg-rose-900/30 px-3 py-2 text-sm text-rose-100">
                  {joinPasswordError}
                </div>
              ) : null}

              <label className="flex flex-col gap-2 text-sm">
                <span className="font-medium text-slate-200">
                  {t('rooms.passwordPrompt.label')}
                </span>
                <input
                  type="password"
                  className="w-full rounded-md border border-slate-600 bg-slate-950 px-3 py-2 text-sm text-slate-100 shadow-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/50 disabled:opacity-60"
                  value={joinPassword}
                  onChange={(event) => {
                    setJoinPassword(event.target.value);
                    if (joinPasswordError) {
                      setJoinPasswordError(null);
                    }
                  }}
                  placeholder={t('rooms.passwordPrompt.placeholder')}
                  autoComplete="off"
                  inputMode="text"
                  name="join-room-passcode"
                  data-lpignore="true"
                  data-1p-ignore="true"
                  spellCheck={false}
                  autoCapitalize="off"
                  autoFocus
                  disabled={joinPasswordSubmitting}
                />
              </label>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  className="rounded-md border border-slate-600 px-4 py-2 text-sm font-medium text-slate-200 transition hover:border-slate-500 hover:bg-slate-800 disabled:opacity-60"
                  onClick={handleJoinPasswordCancel}
                  disabled={joinPasswordSubmitting}
                >
                  {t('rooms.passwordPrompt.cancel')}
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-sky-500 disabled:opacity-60"
                  disabled={joinPasswordSubmitting}
                >
                  {joinPasswordSubmitting
                    ? t('rooms.passwordPrompt.submitting')
                    : t('rooms.passwordPrompt.submit')}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6">
        <header className="flex flex-col gap-2 text-slate-100">
          <h1 className="text-2xl font-semibold">
            {room?.name ?? t('rooms.title')}
          </h1>
          <p className="text-sm text-slate-400">{t('rooms.subtitle')}</p>
        </header>

        {error ? (
          <div
            className="rounded-md border border-rose-500 bg-rose-900/40 p-4 text-sm text-rose-100"
            role="alert"
          >
            {t('rooms.errors.generic', { message: error })}
          </div>
        ) : null}

        {alertMessages.length > 0 ? (
          <div className="space-y-2">
            {alertMessages.map((message) => (
              <div
                key={message}
                className="rounded-md border border-amber-500/60 bg-amber-900/30 p-3 text-sm text-amber-100"
                role="alert"
              >
                {message}
              </div>
            ))}
          </div>
        ) : null}

        {deleted && deletion ? (
          <section className="rounded-md border border-rose-500/70 bg-rose-900/30 p-4 text-sm text-rose-100">
            <h2 className="text-lg font-semibold">
              {t('rooms.alerts.deletedTitle')}
            </h2>
            <p className="mt-1 text-slate-100">
              {t('rooms.alerts.deletedDescription', {
                name: deletion.name ?? room?.name ?? deletion.code,
              })}
            </p>
          </section>
        ) : null}

        {loading ? (
          <p className="text-sm text-slate-400">
            {t('rooms.loading.connecting')}
          </p>
        ) : null}

        {room && room.status !== 'LOBBY' && (roundLoading || gameLoading) ? (
          <p className="text-sm text-slate-400">{t('game.status.loading')}</p>
        ) : null}

        {showEmptyState ? (
          <p className="text-sm text-slate-400">{t('rooms.errors.notFound')}</p>
        ) : null}

        {room ? (
          room.status === 'LOBBY' ? (
            <section className="grid gap-6 lg:grid-cols-[2fr,1fr]">
              <div className="space-y-6">
                <Lobby
                  players={players}
                  spectators={spectators}
                  roomCode={room.code}
                  shareUrl={shareUrl ?? undefined}
                  isPrivateRoom={Boolean(room.isPrivate)}
                  self={self ?? undefined}
                  isSpectator={isSpectator}
                  onToggleReady={self ? handleToggleReady : undefined}
                  readyDisabled={readyDisabled}
                  hostActionsEnabled={hostLobbyActionsEnabled}
                  onStart={hostLobbyActionsEnabled ? handleStart : undefined}
                  startDisabled={startDisabled}
                  onToggleBot={
                    hostLobbyActionsEnabled ? handleToggleBot : undefined
                  }
                  botEnabled={Boolean(room.config?.botEnabled)}
                  configUpdating={configUpdating}
                  readyThreshold={readyThreshold}
                  onDeleteRoom={isHost ? handleDeleteRoom : undefined}
                  deleteDisabled={deletePending}
                  deleting={deletePending}
                  onEndRoom={canEndRoom ? handleEndRoom : undefined}
                  endDisabled={endPending || deletePending}
                  ending={endPending}
                  onOpenSettings={
                    isHost ? () => setSettingsOpen(true) : undefined
                  }
                  settingsDisabled={configUpdating}
                />

                <TimelinePanel events={timelineEvents} loading={loading} />
              </div>

              <RoomOverview
                hostName={hostName}
                status={room.status}
                phase={room.phase}
                timers={state?.timers ?? {}}
                timeline={timelineEvents}
                botEnabled={Boolean(room.config?.botEnabled)}
              />
            </section>
          ) : (
            <section className="space-y-6">
              {renderGameFlowView ? (
                <GameFlowView
                  room={room}
                  state={gameFlow.state}
                  cleanup={state?.cleanup ?? null}
                  phase={gameFlow.phase}
                  deadline={gameFlow.deadline}
                  remainingSeconds={gameFlow.remainingSeconds}
                  loading={gameFlow.loading}
                  error={gameFlow.error}
                  self={self ?? null}
                  players={players}
                  isHost={isHost}
                  onRefresh={gameFlow.refresh}
                  onStartRound={handleFlowStartRound}
                  startStatus={flowStartStatus}
                  onEndRound={handleFlowEndRound}
                  endStatus={flowEndStatus}
                  onNextRound={handleFlowNextRound}
                  nextStatus={flowNextStatus}
                  onSubmitAnswer={handleFlowSubmitAnswer}
                  answerStatus={flowAnswerStatus}
                  onSubmitRating={handleFlowSubmitRating}
                  ratingStatus={flowRatingStatus}
                  onSubmitAppeal={handleFlowSubmitAppeal}
                  appealStatus={flowAppealStatus}
                  onSubmitAppealComment={handleFlowCommentAppeal}
                  appealCommentStatus={flowAppealCommentStatus}
                  onSubmitAppealVote={handleFlowVoteAppeal}
                  appealVoteStatus={flowAppealVoteStatus}
                  onAdvanceAppealStage={handleFlowAdvanceAppeal}
                  appealAdvanceStatus={flowAppealAdvanceStatus}
                  onResolveAppealSession={handleFlowResolveAppeal}
                  appealResolveStatus={flowAppealResolveStatus}
                />
              ) : null}

              {renderLegacyGameView ? (
                <GameView
                  room={room}
                  round={roundState}
                  assignments={roundAssignments ?? null}
                  game={gameState}
                  players={players}
                  spectators={spectators}
                  self={self ?? null}
                  timeline={timelineEvents}
                  timelineLoading={timelineLoading}
                  answerStatus={answerStatus}
                  voteStatus={voteStatus}
                  appealStatus={appealStatus}
                  onSubmitAnswer={handleSubmitAnswer}
                  onSubmitVote={handleSubmitVote}
                  onSubmitAppeal={handleSubmitAppeal}
                  onResolveAppeal={isHost ? handleResolveAppeal : undefined}
                  isHost={isHost}
                  onEndRoom={canEndRoom ? handleEndRoom : undefined}
                  endStatus={{ isPending: endPending, error: endError }}
                  onDeleteRoom={isHost ? handleDeleteRoom : undefined}
                  deletePending={deletePending}
                  deleteDisabled={deletePending || endPending}
                />
              ) : null}
            </section>
          )
        ) : null}
      </main>

      <RoomSettingsModal
        open={settingsOpen}
        initialValues={settingsValues}
        saving={configUpdating}
        error={configError}
        onSubmit={handleSettingsSubmit}
        onClose={() => setSettingsOpen(false)}
      />
    </>
  );
}

export const getServerSideProps: GetServerSideProps = async ({ locale }) => {
  const nextLocale = locale ?? 'ru';

  return {
    props: {
      ...(await serverSideTranslations(nextLocale, ['common'])),
    },
  };
};
