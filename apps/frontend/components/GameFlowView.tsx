import { ChangeEvent, ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'next-i18next';
import type {
  GameFlowPhase,
  GameFlowState,
  GameRoundAnswer,
  GameRoundRating,
  GameRoundSnapshot,
  GameVirtueCard,
  PlayerState,
  Room,
  RoundAppealTone,
  RoundAppeal,
  RoomCleanupSnapshot,
} from '@fairpath/shared';
import { Button, Card } from '@fairpath/ui';

import {
  AppealHistoryList,
  AppealPanel,
  AppealQueueList,
  ScoreboardTable,
  formatCountdown,
  useStageController,
  type ActionStatus,
  type SubmitRatingInput,
  type AppealCommentInput,
  type AppealVoteInput,
  type AppealAdvanceInput,
  type AppealResolveInput,
  type AppealVoteStatus,
  type ScoreboardLabels,
  type TitleMap,
  type TranslateFn,
  type RoundScoreboardLabels,
  type IdleStageProps,
  type AnswerStageProps,
  type ReviewStageProps,
  type ResultsStageProps,
  type AppealStageProps,
  type FinalStageProps,
} from './game-flow';
import { RoomExperience } from './room-v2';
import { isRoomUiV2Enabled } from '../lib/featureFlags';

export type SubmitAppealInput = {
  answerId: string;
  ratingId: string;
  roundNumber: number;
  justice: number;
  responsibility: number;
  tone?: RoundAppealTone;
  reason?: string | null;
};

type MinimalAppealAdvanceInput = {
  appealId: string;
  roundNumber: number;
  targetStage?: 'DISCUSSION' | 'VOTING';
  deadlineSeconds?: number;
};

type RatingDraft = {
  honesty: number;
  justice: number;
  responsibility: number;
};

export interface GameFlowViewProps {
  room: Room;
  state: GameFlowState | null;
  cleanup?: RoomCleanupSnapshot | null;
  phase: GameFlowPhase;
  deadline: string | null;
  remainingSeconds: number;
  loading: boolean;
  error: string | null;
  self: PlayerState | null;
  players: PlayerState[];
  isHost: boolean;
  onRefresh: () => void;
  onStartRound: () => void;
  startStatus: ActionStatus;
  onEndRound: () => void;
  endStatus: ActionStatus;
  onNextRound: () => void;
  nextStatus: ActionStatus;
  onSubmitAnswer: (text: string) => Promise<void> | void;
  answerStatus: ActionStatus;
  onSubmitRating: (input: SubmitRatingInput) => Promise<void> | void;
  ratingStatus: ActionStatus;
  onSubmitAppeal?: (input: SubmitAppealInput) => Promise<boolean>;
  appealStatus?: ActionStatus;
  onSubmitAppealComment?: (input: AppealCommentInput) => Promise<boolean>;
  appealCommentStatus?: ActionStatus;
  onSubmitAppealVote?: (input: AppealVoteInput) => Promise<boolean>;
  appealVoteStatus?: AppealVoteStatus;
  onAdvanceAppealStage?: (input: MinimalAppealAdvanceInput) => Promise<boolean>;
  appealAdvanceStatus?: ActionStatus;
  onResolveAppealSession?: (input: AppealResolveInput) => Promise<boolean>;
  appealResolveStatus?: ActionStatus;
}

function resolveCard(
  assignments: GameRoundSnapshot['assignments'] | undefined,
  playerId: string | null,
): GameVirtueCard | null {
  if (!assignments || !playerId) {
    return null;
  }
  const record = assignments.find((item) => item.playerId === playerId);
  return record?.card ?? null;
}

function normalizeLocale(value: string | null | undefined): string {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

function localizeCard(card: GameVirtueCard | null, language: string): GameVirtueCard | null {
  if (!card) {
    return null;
  }

  const translations = Array.isArray(card.translations) ? card.translations : [];
  if (translations.length === 0) {
    return card;
  }

  const target = normalizeLocale(language);
  const directMatch = translations.find((item) => normalizeLocale(item.locale) === target);
  const prefixMatch =
    target.length >= 2
      ? translations.find((item) => normalizeLocale(item.locale).startsWith(target.slice(0, 2)))
      : undefined;
  const cardLocaleMatch = card.locale
    ? translations.find((item) => normalizeLocale(item.locale) === normalizeLocale(card.locale))
    : undefined;
  const resolved = directMatch ?? prefixMatch ?? cardLocaleMatch ?? translations[0];

  if (!resolved) {
    return card;
  }

  const title =
    typeof resolved.title === 'string' && resolved.title.trim().length > 0
      ? resolved.title.trim()
      : card.title;
  const description =
    typeof resolved.description === 'string' && resolved.description.trim().length > 0
      ? resolved.description.trim()
      : card.description;

  return {
    ...card,
    title,
    description,
    locale: resolved.locale ?? card.locale,
  };
}

function resolveExistingAnswer(
  round: GameRoundSnapshot | null,
  playerId: string | null,
): GameRoundAnswer | null {
  if (!round || !playerId) {
    return null;
  }
  return round.answers.find((answer) => answer.playerId === playerId) ?? null;
}

function resolveReviewAssignment(
  round: GameRoundSnapshot | null,
  playerId: string | null,
) {
  if (!round || !playerId) {
    return null;
  }
  return round.reviewAssignments.find((assignment) => assignment.reviewerId === playerId) ?? null;
}

function resolveExistingRating(
  round: GameRoundSnapshot | null,
  reviewerId: string | null,
  answerId: string | null,
): GameRoundRating | null {
  if (!round || !reviewerId || !answerId) {
    return null;
  }
  return (
    round.ratings.find(
      (rating) => rating.reviewerId === reviewerId && rating.answerId === answerId,
    ) ?? null
  );
}

function clampRatingToCard(value: number | null | undefined, max: number): number {
  const cap = Number.isFinite(max) && max > 0 ? max : 1;
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return Number.isFinite(cap) ? Math.round((cap / 2) * 10) / 10 : 0.5;
  }
  return Math.min(cap, Math.max(0, value));
}

export function GameFlowView({
  room,
  state,
  cleanup,
  phase,
  deadline,
  remainingSeconds,
  loading,
  error,
  self,
  players,
  isHost,
  onRefresh,
  onStartRound,
  startStatus,
  onEndRound,
  endStatus,
  onNextRound,
  nextStatus,
  onSubmitAnswer,
  answerStatus,
  onSubmitRating,
  ratingStatus,
  onSubmitAppeal,
  appealStatus,
  onSubmitAppealComment,
  appealCommentStatus,
  onSubmitAppealVote,
  appealVoteStatus,
  onAdvanceAppealStage,
  appealAdvanceStatus,
  onResolveAppealSession,
  appealResolveStatus,
}: GameFlowViewProps) {
  const { t, i18n } = useTranslation('common');
  const translate = t as TranslateFn;
  const canRenderRoomExperience = useMemo(() => isRoomUiV2Enabled(), []);

  const currentRound = state?.currentRound ?? null;
  const currentRoundPhase = currentRound?.phase ?? null;
  const completedRounds = state?.completedRounds ?? [];
  const assignments = useMemo(
    () => currentRound?.assignments ?? [],
    [currentRound?.assignments],
  );
  const answers = currentRound?.answers ?? [];
  const ratings = currentRound?.ratings ?? [];
  const reviewAssignments = useMemo(
    () => currentRound?.reviewAssignments ?? [],
    [currentRound?.reviewAssignments],
  );
  const selfId = self?.id ?? self?.userId ?? null;
  const roundScores = useMemo(() => currentRound?.scores ?? [], [currentRound?.scores]);
  const selfRoundScore = useMemo(
    () => (selfId ? roundScores.find((score) => score.playerId === selfId) ?? null : null),
    [roundScores, selfId],
  );
  const scoreboardSource = state?.scoreboard;
  const scoreboard = useMemo(() => scoreboardSource ?? [], [scoreboardSource]);
  const finalResults = state?.finalResults ?? null;
  const totalRounds = state?.config.totalRounds ?? room.roundLimit ?? 0;
  const currentLanguage = i18n.language ?? 'ru';

  const answersSubmitted = answers.length;
  const totalAssignments = assignments.length;
  const awaitingAnswers = Math.max(totalAssignments - answersSubmitted, 0);
  const reviewAssignmentsCount = reviewAssignments.length;
  const ratingsSubmitted = ratings.length;
  const awaitingRatings = Math.max(reviewAssignmentsCount - ratingsSubmitted, 0);

  const selfAssignment = useMemo(
    () => resolveCard(assignments, selfId),
    [assignments, selfId],
  );
  const displayedSelfAssignment = useMemo(
    () => localizeCard(selfAssignment, currentLanguage),
    [currentLanguage, selfAssignment],
  );
  const existingAnswer = useMemo(
    () => resolveExistingAnswer(currentRound, selfId),
    [currentRound, selfId],
  );
  const reviewAssignment = useMemo(
    () => resolveReviewAssignment(currentRound, selfId),
    [currentRound, selfId],
  );
  const reviewCard = useMemo(() => {
    if (!reviewAssignment) {
      return null;
    }
    const assigned = assignments.find((item) => item.card.id === reviewAssignment.cardId);
    return assigned?.card ?? null;
  }, [assignments, reviewAssignment]);
  const localizedReviewCard = useMemo(
    () => localizeCard(reviewCard, currentLanguage),
    [currentLanguage, reviewCard],
  );
  const reviewAnswer = useMemo(() => {
    if (!currentRound || !reviewAssignment) {
      return null;
    }
    return currentRound.answers.find((answer) => answer.id === reviewAssignment.answerId) ?? null;
  }, [currentRound, reviewAssignment]);
  const existingRating = useMemo(
    () =>
      resolveExistingRating(
        currentRound,
        selfId,
        reviewAssignment?.answerId ?? null,
      ),
    [currentRound, reviewAssignment?.answerId, selfId],
  );

  const honestyMax = localizedReviewCard?.honesty ?? reviewCard?.honesty ?? 1;
  const justiceMax = localizedReviewCard?.justice ?? reviewCard?.justice ?? 1;
  const responsibilityMax = localizedReviewCard?.responsibility ?? reviewCard?.responsibility ?? 1;

  const [answerDraft, setAnswerDraft] = useState('');
  const [honestyValue, setHonestyValue] = useState(() =>
    clampRatingToCard(existingRating?.honesty, honestyMax),
  );
  const [justiceValue, setJusticeValue] = useState(() =>
    clampRatingToCard(existingRating?.justice, justiceMax),
  );
  const [responsibilityValue, setResponsibilityValue] = useState(() =>
    clampRatingToCard(existingRating?.responsibility, responsibilityMax),
  );
  const [appealRequested, setAppealRequested] = useState(false);

  const reviewAssignmentId = reviewAssignment?.answerId ?? null;
  const assignmentIdRef = useRef<string | null>(reviewAssignmentId);
  const lastSyncedRatingRef = useRef<
    | {
        honesty: number;
        justice: number;
        responsibility: number;
      }
    | null
  >(null);
  const ratingDraftRef = useRef<Record<string, RatingDraft>>({});

  const ratingSnapshot = useMemo<RatingDraft | null>(() => {
    if (!existingRating) {
      return null;
    }
    return {
      honesty: clampRatingToCard(existingRating.honesty, honestyMax),
      justice: clampRatingToCard(existingRating.justice, justiceMax),
      responsibility: clampRatingToCard(existingRating.responsibility, responsibilityMax),
    };
  }, [existingRating, honestyMax, justiceMax, responsibilityMax]);

  const persistRatingDraft = useCallback(
    (partial: Partial<RatingDraft>) => {
      if (!reviewAssignmentId) {
        return;
      }
      const current = ratingDraftRef.current[reviewAssignmentId] ?? {
        honesty: honestyValue,
        justice: justiceValue,
        responsibility: responsibilityValue,
      };
      ratingDraftRef.current[reviewAssignmentId] = {
        honesty: partial.honesty ?? current.honesty,
        justice: partial.justice ?? current.justice,
        responsibility: partial.responsibility ?? current.responsibility,
      };
    },
    [honestyValue, justiceValue, responsibilityValue, reviewAssignmentId],
  );

  useEffect(() => {
    setAnswerDraft(existingAnswer?.text ?? '');
  }, [existingAnswer?.text]);

  useEffect(() => {
    const assignmentChanged = reviewAssignmentId !== assignmentIdRef.current;
    const nextAssignmentId = reviewAssignmentId;

    const applyRatingValues = (values: RatingDraft) => {
      setHonestyValue(values.honesty);
      setJusticeValue(values.justice);
      setResponsibilityValue(values.responsibility);
    };

    if (assignmentChanged) {
      assignmentIdRef.current = nextAssignmentId;

      if (!nextAssignmentId) {
        lastSyncedRatingRef.current = null;
        return;
      }

      if (ratingSnapshot) {
        applyRatingValues(ratingSnapshot);
        ratingDraftRef.current[nextAssignmentId] = ratingSnapshot;
        lastSyncedRatingRef.current = ratingSnapshot;
        return;
      }

      const draft = ratingDraftRef.current[nextAssignmentId];
      if (draft) {
        applyRatingValues(draft);
        lastSyncedRatingRef.current = draft;
        return;
      }

      const defaults: RatingDraft = {
        honesty: clampRatingToCard(null, honestyMax),
        justice: clampRatingToCard(null, justiceMax),
        responsibility: clampRatingToCard(null, responsibilityMax),
      };
      applyRatingValues(defaults);
      ratingDraftRef.current[nextAssignmentId] = defaults;
      lastSyncedRatingRef.current = defaults;

      return;
    }

    if (!nextAssignmentId) {
      lastSyncedRatingRef.current = null;
      return;
    }

    if (ratingSnapshot) {
      const previous = lastSyncedRatingRef.current;
      const changed =
        !previous ||
        previous.honesty !== ratingSnapshot.honesty ||
        previous.justice !== ratingSnapshot.justice ||
        previous.responsibility !== ratingSnapshot.responsibility;

      if (changed) {
        applyRatingValues(ratingSnapshot);
        ratingDraftRef.current[nextAssignmentId] = ratingSnapshot;
        lastSyncedRatingRef.current = ratingSnapshot;
      }
    }
  }, [honestyMax, justiceMax, ratingSnapshot, responsibilityMax, reviewAssignmentId]);

  useEffect(() => {
    setHonestyValue((current) => {
      const next = clampRatingToCard(current, honestyMax);
      if (lastSyncedRatingRef.current) {
        lastSyncedRatingRef.current = {
          ...lastSyncedRatingRef.current,
          honesty: clampRatingToCard(
            lastSyncedRatingRef.current.honesty,
            honestyMax,
          ),
        };
      }
      return next;
    });
  }, [honestyMax]);

  useEffect(() => {
    setJusticeValue((current) => {
      const next = clampRatingToCard(current, justiceMax);
      if (lastSyncedRatingRef.current) {
        lastSyncedRatingRef.current = {
          ...lastSyncedRatingRef.current,
          justice: clampRatingToCard(
            lastSyncedRatingRef.current.justice,
            justiceMax,
          ),
        };
      }
      return next;
    });
  }, [justiceMax]);

  useEffect(() => {
    setResponsibilityValue((current) => {
      const next = clampRatingToCard(current, responsibilityMax);
      if (lastSyncedRatingRef.current) {
        lastSyncedRatingRef.current = {
          ...lastSyncedRatingRef.current,
          responsibility: clampRatingToCard(
            lastSyncedRatingRef.current.responsibility,
            responsibilityMax,
          ),
        };
      }
      return next;
    });
  }, [responsibilityMax]);

  useEffect(() => {
    setAppealRequested(false);
  }, [currentRound?.roundNumber]);

  const existingAnswerId = existingAnswer?.id ?? null;
  const appealRating = useMemo(() => {
    if (!currentRound || !existingAnswerId) {
      return null;
    }
    return currentRound.ratings.find((rating) => rating.answerId === existingAnswerId) ?? null;
  }, [currentRound, existingAnswerId]);

  const titles: TitleMap = useMemo(
    () => ({
      'most-just': t('gameFlow.titleMostJust'),
      'most-responsible': t('gameFlow.titleMostResponsible'),
      'best-answer': t('gameFlow.titleBestAnswer'),
    }),
    [t],
  );

  const scoreboardLabels: ScoreboardLabels = useMemo(
    () => ({
      player: t('gameFlow.columns.player'),
      honesty: t('gameFlow.columns.honesty'),
      points: t('gameFlow.columns.points'),
      justice: t('gameFlow.columns.justice'),
      responsibility: t('gameFlow.columns.responsibility'),
    }),
    [t],
  );

  const roundScoreboardLabels: RoundScoreboardLabels = useMemo(
    () => ({
      player: t('gameFlow.columns.player'),
      card: t('gameFlow.columns.card'),
      honesty: t('gameFlow.columns.honesty'),
      justice: t('gameFlow.columns.justice'),
      responsibility: t('gameFlow.columns.responsibility'),
      points: t('gameFlow.columns.points'),
      appeal: t('gameFlow.resultsAppeals.column'),
    }),
    [t],
  );

  const canStartNextRound = Boolean(
    isHost &&
      phase === 'resultsPhase' &&
      currentRound &&
      totalRounds > 0 &&
      currentRound.roundNumber < totalRounds,
  );

  const activeAppeal = currentRound?.activeAppeal ?? null;
  const appealQueueSource: RoundAppeal[] | null | undefined = currentRound?.appealQueue;
  const appealQueue = useMemo(
    () => appealQueueSource ?? [],
    [appealQueueSource],
  );
  const appealHistorySource: RoundAppeal[] | null | undefined = currentRound?.appealHistory;
  const appealHistory = useMemo(
    () => appealHistorySource ?? [],
    [appealHistorySource],
  );
  const activeAppealAnswer = useMemo(() => {
    if (!currentRound || !activeAppeal) {
      return null;
    }
    return currentRound.answers.find((answer) => answer.id === activeAppeal.answerId) ?? null;
  }, [activeAppeal, currentRound]);
  const rawAppealCard = useMemo(() => {
    if (!activeAppealAnswer) {
      return null;
    }
    const assignment = assignments.find((item) => item.card.id === activeAppealAnswer.cardId);
    return assignment?.card ?? null;
  }, [activeAppealAnswer, assignments]);
  const localizedAppealCard = useMemo(
    () => localizeCard(rawAppealCard, currentLanguage),
    [currentLanguage, rawAppealCard],
  );

  const safeAppealStatus = useMemo<ActionStatus>(
    () => appealStatus ?? { isPending: false, error: null },
    [appealStatus],
  );
  const safeAppealCommentStatus = useMemo<ActionStatus>(
    () => appealCommentStatus ?? { isPending: false, error: null },
    [appealCommentStatus],
  );
  const safeAppealVoteStatus = useMemo<AppealVoteStatus>(
    () => appealVoteStatus ?? { isPending: false, error: null, choice: null },
    [appealVoteStatus],
  );
  const safeAppealAdvanceStatus = useMemo<ActionStatus>(
    () => appealAdvanceStatus ?? { isPending: false, error: null },
    [appealAdvanceStatus],
  );
  const safeAppealResolveStatus = useMemo<ActionStatus>(
    () => appealResolveStatus ?? { isPending: false, error: null },
    [appealResolveStatus],
  );

  const isAppealPhase = phase === 'appealPhase';

  const stepIndex = useMemo(() => {
    switch (phase) {
      case 'answerPhase':
        return 0;
      case 'reviewPhase':
        return 1;
      case 'resultsPhase':
        return 2;
      case 'appealPhase':
        return 3;
      case 'finalPhase':
        return 4;
      default:
        return -1;
    }
  }, [phase]);

  const steps = useMemo(
    () => [
      { key: 'answer', label: t('gameFlow.steps.answer') },
      { key: 'review', label: t('gameFlow.steps.review') },
      { key: 'results', label: t('gameFlow.steps.results') },
      { key: 'appeal', label: t('gameFlow.steps.appeal') },
      { key: 'final', label: t('gameFlow.steps.final') },
    ],
    [t],
  );

  const timerState = useMemo(() => {
    if (!deadline) {
      return {
        label: t('gameFlow.timerInactive'),
        container: 'border-slate-800/70 bg-slate-900/60',
        value: 'text-slate-400',
      };
    }
    if (remainingSeconds <= 0) {
      return {
        label: t('gameFlow.timerExpired'),
        container: 'border-rose-500/60 bg-rose-500/10',
        value: 'text-rose-200',
      };
    }
    if (remainingSeconds <= 15) {
      return {
        label: formatCountdown(remainingSeconds),
        container: 'border-amber-500/60 bg-amber-500/10',
        value: 'text-amber-200',
      };
    }
    return {
      label: formatCountdown(remainingSeconds),
      container: 'border-emerald-500/60 bg-emerald-500/10',
      value: 'text-emerald-200',
    };
  }, [deadline, remainingSeconds, t]);

  const cleanupAlert = useMemo(() => {
    if (!cleanup || !cleanup.enabled || !isHost || cleanup.activeHumanCount > 0) {
      return null;
    }

    const expiry = cleanup.expiresAt ? new Date(cleanup.expiresAt).getTime() : NaN;
    if (!Number.isFinite(expiry)) {
      return null;
    }

    const secondsRemaining = Math.max(0, Math.ceil((expiry - Date.now()) / 1000));
    const formattedTime = formatCountdown(secondsRemaining);
    const idleMinutes = Math.max(1, Math.round(cleanup.idleTimeoutMinutes));
    const hint = idleMinutes
      ? t('roomUiV2.cleanupAlert.hint', { minutes: idleMinutes })
      : null;

    return (
      <Card key="cleanup-alert" className="border border-amber-500/40 bg-amber-500/10 text-amber-50">
        <div className="space-y-1.5">
          <p className="text-sm font-semibold text-amber-50">
            {t('roomUiV2.cleanupAlert.title')}
          </p>
          <p className="text-xs text-amber-50/90">
            {t('roomUiV2.cleanupAlert.description', { time: formattedTime })}
          </p>
          {hint ? <p className="text-[11px] text-amber-50/70">{hint}</p> : null}
        </div>
      </Card>
    );
  }, [cleanup, isHost, t]);

  const gridColumnsClass = isAppealPhase
    ? 'grid-cols-1 xl:grid-cols-[2fr_1fr]'
    : 'grid-cols-1 lg:grid-cols-3';
  const primaryColumnClass = isAppealPhase
    ? 'space-y-4'
    : 'space-y-4 lg:col-span-2';

  const appealAllowed = useMemo(() => {
    if (!currentRoundPhase) {
      return false;
    }
    return (
      (currentRoundPhase === 'results' || currentRoundPhase === 'complete') &&
      Boolean(appealRating)
    );
  }, [appealRating, currentRoundPhase]);

  const handleAppealSubmit = useCallback(
    async (input: { reason?: string | null }) => {
      if (
        !onSubmitAppeal ||
        !existingAnswer ||
        !appealAllowed ||
        !appealRating ||
        !currentRound ||
        appealRequested
      ) {
        return false;
      }

      setAppealRequested(true);

      try {
        const ok = await onSubmitAppeal({
          answerId: existingAnswer.id,
          ratingId: appealRating.id,
          roundNumber: currentRound.roundNumber,
          justice: appealRating.justice,
          responsibility: appealRating.responsibility,
          reason: input.reason ?? null,
        });

        if (!ok) {
          setAppealRequested(false);
        }

        return ok;
      } catch (error) {
        setAppealRequested(false);
        return false;
      }
    },
    [
      appealAllowed,
      appealRating,
      appealRequested,
      currentRound,
      existingAnswer,
      onSubmitAppeal,
    ],
  );

  const appealDisabled =
    !onSubmitAppeal ||
    !existingAnswer ||
    !appealRating ||
    appealRequested ||
    safeAppealStatus.isPending;
  const appealButtonDisabled = appealDisabled || !appealAllowed;
  const appealHint = appealRequested
    ? t('gameFlow.appealSubmitted')
    : appealAllowed
      ? t('gameFlow.resultsHint')
      : t('gameFlow.resultsHintUnavailable');

  const handleAppealAdvance = useCallback(
    async (input: AppealAdvanceInput) => {
      if (!onAdvanceAppealStage) {
        return false;
      }
      return onAdvanceAppealStage({
        appealId: input.appealId,
        roundNumber: input.roundNumber,
        targetStage: input.targetStage,
        deadlineSeconds: input.deadlineSeconds,
      });
    },
    [onAdvanceAppealStage],
  );

  const phaseLabel = t(`gameFlow.phase.${phase}`);
  const roundMetaLabel = currentRound?.roundNumber
    ? t('gameFlow.roundScoreboardTitle', { round: currentRound.roundNumber })
    : t('gameFlow.sequenceTitle');

  const progressCard = useMemo(
    () => (
      <Card className="border border-slate-800/70 bg-slate-950/60 p-4 text-slate-200">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500">
              {t('gameFlow.phaseLabel', { phase: phaseLabel })}
            </p>
            <h3 className="text-lg font-semibold text-slate-100">
              {room.name ?? t('gameFlow.title')}
            </h3>
            <p className="text-xs text-slate-400">{roundMetaLabel}</p>
          </div>
          <div
            className={`rounded-md border px-4 py-3 text-right text-xs shadow-sm ${timerState.container}`}
          >
            <p className="text-[11px] uppercase tracking-wide text-slate-400">
              {t('gameFlow.deadlineLabel')}
            </p>
            <p className={`text-lg font-semibold ${timerState.value}`}>
              {timerState.label}
            </p>
          </div>
        </div>
      </Card>
    ),
    [phaseLabel, roundMetaLabel, room.name, t, timerState],
  );

  const fallbackContent = useMemo(
    () => ({
      loading: (
        <Card className="border border-slate-700/60 bg-slate-900/60 text-slate-300">
          <p>{t('gameFlow.loadingState')}</p>
        </Card>
      ),
      placeholder: (
        <Card className="border border-slate-800/70 bg-slate-900/70 p-6 text-slate-200">
          <p>{t('roomUiV2.placeholder.description')}</p>
        </Card>
      ),
    }),
    [t],
  );

  const trimmedAnswerDraft = useMemo(() => answerDraft.trim(), [answerDraft]);

  const answerSubmitDisabled =
    answerStatus.isPending ||
    !selfAssignment ||
    trimmedAnswerDraft.length < 5 ||
    Boolean(existingAnswer);

  const answerProgressLabel = useMemo(
    () =>
      t('gameFlow.answerCount', {
        count: answersSubmitted,
        total: totalAssignments,
      }),
    [answersSubmitted, t, totalAssignments],
  );

  const answerAwaitingLabel = useMemo(
    () =>
      awaitingAnswers > 0
        ? t('gameFlow.awaitingOthers', { count: awaitingAnswers })
        : t('gameFlow.everyoneSubmitted'),
    [awaitingAnswers, t],
  );

  const answerPlaceholder = useMemo(() => t('gameFlow.answerPlaceholder'), [t]);

  const handleAnswerDraftChange = useCallback(
    (event: ChangeEvent<HTMLTextAreaElement>) => {
      setAnswerDraft(event.target.value);
    },
    [],
  );

  const handleAnswerSubmit = useCallback(() => {
    if (trimmedAnswerDraft.length < 5) {
      return;
    }
    void onSubmitAnswer(trimmedAnswerDraft);
  }, [onSubmitAnswer, trimmedAnswerDraft]);

  const reviewProgressLabel = useMemo(
    () =>
      t('gameFlow.reviewCount', {
        count: ratingsSubmitted,
        total: reviewAssignmentsCount,
      }),
    [ratingsSubmitted, reviewAssignmentsCount, t],
  );

  const reviewAwaitingLabel = useMemo(
    () =>
      awaitingRatings > 0
        ? t('gameFlow.awaitingOthers', { count: awaitingRatings })
        : t('gameFlow.everyoneRated'),
    [awaitingRatings, t],
  );

  const reviewPendingLabel = useMemo(() => t('gameFlow.reviewPending'), [t]);
  const reviewNoAssignmentLabel = useMemo(() => t('gameFlow.noReviewAssignment'), [t]);
  const reviewHasAssignment = Boolean(reviewAssignment);

  const handleHonestyChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const next = Number(event.target.value);
      setHonestyValue(next);
      persistRatingDraft({ honesty: next });
    },
    [persistRatingDraft],
  );

  const handleJusticeChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const next = Number(event.target.value);
      setJusticeValue(next);
      persistRatingDraft({ justice: next });
    },
    [persistRatingDraft],
  );

  const handleResponsibilityChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const next = Number(event.target.value);
      setResponsibilityValue(next);
      persistRatingDraft({ responsibility: next });
    },
    [persistRatingDraft],
  );

  const handleSubmitRating = useCallback(() => {
    if (!reviewAssignment) {
      return;
    }
    void onSubmitRating({
      answerId: reviewAssignment.answerId,
      honesty: honestyValue,
      justice: justiceValue,
      responsibility: responsibilityValue,
    });
  }, [honestyValue, justiceValue, onSubmitRating, responsibilityValue, reviewAssignment]);

  const resultsDescription = useMemo(() => t('gameFlow.resultsDescription'), [t]);
  const resultsEmptyLabel = useMemo(() => t('gameFlow.noRoundScores'), [t]);
  const resultsYourAnswerLabel = useMemo(() => t('gameFlow.yourAnswerLabel'), [t]);
  const resultsAppealButtonLabel = useMemo(
    () =>
      safeAppealStatus.isPending
        ? t('gameFlow.appealPending')
        : t('gameFlow.appealButton'),
    [safeAppealStatus.isPending, t],
  );

  const currentRoundNumber = currentRound?.roundNumber ?? 0;
  const appealRoundNumber =
    currentRound?.roundNumber ?? completedRounds.at(-1)?.roundNumber ?? 0;

  const idleStageProps = useMemo<IdleStageProps>(
    () => ({
      progressCard,
      isHost,
      t: translate,
    }),
    [isHost, progressCard, translate],
  );

  const answerStageProps = useMemo<AnswerStageProps>(
    () => ({
      progressCard,
      progressLabel: answerProgressLabel,
      completed: answersSubmitted,
      total: totalAssignments,
      awaitingLabel: answerAwaitingLabel,
      assignment: displayedSelfAssignment,
      answerDraft,
      onAnswerDraftChange: handleAnswerDraftChange,
      onSubmit: handleAnswerSubmit,
      status: answerStatus,
      submitDisabled: answerSubmitDisabled,
      existingAnswer,
      placeholder: answerPlaceholder,
      showGuidance: isHost,
      t: translate,
    }),
    [
      answerDraft,
      answerAwaitingLabel,
      answerPlaceholder,
      answerProgressLabel,
      answerStatus,
      answerSubmitDisabled,
      answersSubmitted,
      displayedSelfAssignment,
      existingAnswer,
      handleAnswerDraftChange,
      handleAnswerSubmit,
      isHost,
      progressCard,
      totalAssignments,
      translate,
    ],
  );

  const reviewStageProps = useMemo<ReviewStageProps>(
    () => ({
      progressCard,
      progressLabel: reviewProgressLabel,
      completed: ratingsSubmitted,
      total: reviewAssignmentsCount,
      awaitingLabel: reviewAwaitingLabel,
      card: localizedReviewCard,
      answer: reviewAnswer,
      honestyMax,
      justiceMax,
      responsibilityMax,
      honestyValue,
      justiceValue,
      responsibilityValue,
      onHonestyChange: handleHonestyChange,
      onJusticeChange: handleJusticeChange,
      onResponsibilityChange: handleResponsibilityChange,
      onSubmit: handleSubmitRating,
      status: ratingStatus,
      existingRating,
      hasAssignment: reviewHasAssignment,
      pendingAssignmentLabel: reviewPendingLabel,
      noAssignmentLabel: reviewNoAssignmentLabel,
      t: translate,
    }),
    [
      existingRating,
      handleHonestyChange,
      handleJusticeChange,
      handleResponsibilityChange,
      handleSubmitRating,
      honestyMax,
      honestyValue,
      justiceMax,
      justiceValue,
      localizedReviewCard,
      progressCard,
      ratingStatus,
      ratingsSubmitted,
      responsibilityMax,
      responsibilityValue,
      reviewAnswer,
      reviewAssignmentsCount,
      reviewAwaitingLabel,
      reviewHasAssignment,
      reviewNoAssignmentLabel,
      reviewPendingLabel,
      reviewProgressLabel,
      translate,
    ],
  );

  const resultsStageProps = useMemo<ResultsStageProps>(
    () => ({
      progressCard,
      roundScores,
      roundNumber: currentRoundNumber,
      players,
      labels: roundScoreboardLabels,
      description: resultsDescription,
      emptyLabel: resultsEmptyLabel,
      yourAnswerLabel: resultsYourAnswerLabel,
      appealHint,
      appealButtonLabel: resultsAppealButtonLabel,
      appealStatus: safeAppealStatus,
      appealError: safeAppealStatus.error,
      appealButtonDisabled,
      onAppealSubmit: handleAppealSubmit,
      existingAnswer,
      selfRoundScore,
      isHost,
      activeAppeal,
      appealQueue,
      onAdvanceAppealStage: handleAppealAdvance,
      appealAdvanceStatus: safeAppealAdvanceStatus,
      t: translate,
    }),
    [
      appealButtonDisabled,
      appealHint,
      handleAppealSubmit,
      currentRoundNumber,
      existingAnswer,
      selfRoundScore,
      activeAppeal,
      appealQueue,
      handleAppealAdvance,
      players,
      progressCard,
      resultsAppealButtonLabel,
      resultsDescription,
      resultsEmptyLabel,
      resultsYourAnswerLabel,
      roundScoreboardLabels,
      roundScores,
      safeAppealStatus,
      safeAppealAdvanceStatus,
      translate,
      isHost,
    ],
  );

  const appealStageProps = useMemo<AppealStageProps>(
    () => ({
      progressCard,
      appeal: activeAppeal,
      queue: appealQueue,
      history: appealHistory,
      roundNumber: appealRoundNumber,
      card: localizedAppealCard,
      answer: activeAppealAnswer,
      players,
      selfId,
      isHost,
      t: translate,
      onSubmitAppealComment,
      commentStatus: safeAppealCommentStatus,
      onSubmitAppealVote,
      voteStatus: safeAppealVoteStatus,
      onAdvanceAppealStage: handleAppealAdvance,
      advanceStatus: safeAppealAdvanceStatus,
      onResolveAppealSession,
      resolveStatus: safeAppealResolveStatus,
    }),
    [
      activeAppeal,
      appealQueue,
      activeAppealAnswer,
      appealHistory,
      appealRoundNumber,
      handleAppealAdvance,
      isHost,
      localizedAppealCard,
      onResolveAppealSession,
      onSubmitAppealComment,
      onSubmitAppealVote,
      players,
      progressCard,
      safeAppealAdvanceStatus,
      safeAppealCommentStatus,
      safeAppealResolveStatus,
      safeAppealVoteStatus,
      selfId,
      translate,
    ],
  );

  const finalStageProps = useMemo<FinalStageProps>(
    () => ({
      progressCard,
      finalResults,
      scoreboard,
      labels: scoreboardLabels,
      titles,
      players,
      t: translate,
    }),
    [finalResults, players, progressCard, scoreboard, scoreboardLabels, titles, translate],
  );

  const stageContent = useStageController({
    phase,
    state,
    loading,
    idle: idleStageProps,
    answer: answerStageProps,
    review: reviewStageProps,
    results: resultsStageProps,
    appeal: appealStageProps,
    final: finalStageProps,
    fallback: fallbackContent,
  });

  const appealPanelNode = useMemo(() => {
    if (!appealStageProps.appeal) {
      return null;
    }

    const canDisplayPanel = isAppealPhase || appealStageProps.appeal.stage !== 'PENDING';
    if (!canDisplayPanel) {
      return null;
    }

    const {
      appeal,
      queue,
      history,
      roundNumber,
      card,
      answer,
      players: appealPlayers,
      selfId: appealSelfId,
      isHost: appealIsHost,
      t: appealTranslate,
      onSubmitAppealComment: appealCommentHandler,
      commentStatus,
      onSubmitAppealVote: appealVoteHandler,
      voteStatus,
      onAdvanceAppealStage: appealAdvanceHandler,
      advanceStatus,
      onResolveAppealSession: appealResolveHandler,
      resolveStatus,
    } = appealStageProps;

    return (
      <AppealPanel
        appeal={appeal}
        roundNumber={roundNumber}
        card={card}
        answer={answer}
        players={appealPlayers}
        selfId={appealSelfId}
        isHost={appealIsHost}
        t={appealTranslate}
        queue={queue}
        history={history}
        onSubmitAppealComment={appealCommentHandler}
        commentStatus={commentStatus}
        onSubmitAppealVote={appealVoteHandler}
        voteStatus={voteStatus}
        onAdvanceAppealStage={appealAdvanceHandler}
        advanceStatus={advanceStatus}
        onResolveAppealSession={appealResolveHandler}
        resolveStatus={resolveStatus}
      />
    );
  }, [appealStageProps, isAppealPhase]);

  const scoreboardNode = useMemo(() => {
    if (!scoreboard || scoreboard.length === 0) {
      return null;
    }
    return (
      <ScoreboardTable
        scoreboard={scoreboard}
        title={t('gameFlow.scoreboardTitle')}
        labels={scoreboardLabels}
      />
    );
  }, [scoreboard, scoreboardLabels, t]);

  const timelineContent = (
    <div className="space-y-4">
      {!isAppealPhase && appealPanelNode ? appealPanelNode : null}
      <AppealQueueList
        activeAppeal={appealStageProps.appeal}
        queue={appealStageProps.queue}
        players={players}
        t={translate}
        showActiveSummary={!appealPanelNode}
      />
      {appealStageProps.history.length > 0 ? (
        <AppealHistoryList history={appealStageProps.history} players={players} t={translate} />
      ) : null}
    </div>
  );

  const alerts = useMemo(() => {
    const items: ReactNode[] = [];

    if (error) {
      items.push(
        <Card key="error-alert" className="border border-rose-500/40 bg-rose-500/10 text-rose-100">
          <p>{t('gameFlow.error', { message: error })}</p>
        </Card>,
      );
    }

    if (cleanupAlert) {
      items.push(cleanupAlert);
    }

    if (!items.length) {
      return null;
    }

    return <div className="space-y-3">{items}</div>;
  }, [cleanupAlert, error, t]);

  const topBarActions = (
    <div className="flex flex-wrap justify-end gap-2">
      <Button variant="secondary" onClick={onRefresh} disabled={loading}>
        {t('gameFlow.refresh')}
      </Button>
      {isHost && phase === 'idle' ? (
        <Button onClick={onStartRound} disabled={startStatus.isPending}>
          {startStatus.isPending
            ? t('gameFlow.startRoundPending')
            : t('gameFlow.startRound')}
        </Button>
      ) : null}
      {isHost && (phase === 'answerPhase' || phase === 'reviewPhase') ? (
        <Button variant="secondary" onClick={onEndRound} disabled={endStatus.isPending}>
          {endStatus.isPending
            ? t('gameFlow.endRoundPending')
            : t('gameFlow.endRound')}
        </Button>
      ) : null}
      {canStartNextRound ? (
        <Button onClick={onNextRound} disabled={nextStatus.isPending}>
          {nextStatus.isPending
            ? t('gameFlow.nextRoundPending')
            : t('gameFlow.nextRound')}
        </Button>
      ) : null}
    </div>
  );

  if (canRenderRoomExperience) {
    return (
      <RoomExperience
        room={room}
        state={state}
        phase={phase}
        deadline={deadline}
        remainingSeconds={remainingSeconds}
        players={players}
        self={self}
        actions={topBarActions}
        stage={stageContent}
        mainExtras={scoreboardNode}
        timeline={timelineContent}
        alerts={alerts}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-100">
            {room.name ?? t('gameFlow.title')} В· {room.code ?? room.id}
          </h2>
          <p className="text-sm text-slate-400">
            {t('gameFlow.phaseLabel', { phase: t(`gameFlow.phase.${phase}`) })}
          </p>
        </div>
        <div className="flex flex-col items-stretch gap-3 md:items-end">
          <div
            className={`min-w-[160px] rounded-md border px-4 py-3 text-right text-xs shadow-sm ${timerState.container}`}
          >
            <p className="text-[11px] uppercase tracking-wide text-slate-400">
              {t('gameFlow.deadlineLabel')}
            </p>
            <p className={`text-lg font-semibold ${timerState.value}`}>
              {timerState.label}
            </p>
          </div>
          {topBarActions}
        </div>
      </div>

      <div className="rounded-md border border-slate-800/70 bg-slate-950/60 p-3">
        <p className="mb-2 text-xs uppercase tracking-wide text-slate-500">
          {t('gameFlow.sequenceTitle')}
        </p>
        <div className="flex flex-wrap gap-2">
          {steps.map((step, index) => {
            const isActive = index === stepIndex;
            const isComplete = stepIndex > index;
            const baseClasses =
              'flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium';
            let stateClasses = 'border border-slate-800 text-slate-400 bg-slate-900/60';
            if (isComplete) {
              stateClasses =
                'border border-emerald-500/40 bg-emerald-500/10 text-emerald-200';
            } else if (isActive) {
              stateClasses = 'border border-sky-500/40 bg-sky-500/10 text-sky-200';
            }
            return (
              <span key={step.key} className={`${baseClasses} ${stateClasses}`}>
                <span className="h-2 w-2 rounded-full bg-current" />
                {step.label}
              </span>
            );
          })}
        </div>
      </div>

      {alerts}

      {loading && !state ? (
        <Card className="border border-slate-700/60 bg-slate-900/60 text-slate-300">
          <p>{t('gameFlow.loadingState')}</p>
        </Card>
      ) : null}

      <div className={`grid gap-4 ${gridColumnsClass}`}>
        <div className={primaryColumnClass}>
          {scoreboardNode ? (
            <div className="space-y-4">
              {scoreboardNode}
              {stageContent}
            </div>
          ) : (
            stageContent
          )}
        </div>
        <div className="space-y-4">{timelineContent}</div>
      </div>
    </div>
  );
}
