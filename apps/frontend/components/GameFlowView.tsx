import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'next-i18next';
import type {
  GameFlowPhase,
  GameFlowState,
  GameRoundRating,
  GameRoundSnapshot,
  GameScoreboardEntry,
  GameVirtueCard,
  PlayerState,
  Room,
} from '@fairpath/shared';
import { Button, Card } from '@fairpath/ui';

type ActionStatus = {
  isPending: boolean;
  error: string | null;
};

type SubmitRatingInput = {
  answerId: string;
  justice: number;
  responsibility: number;
};

type SubmitAppealInput = {
  answerId: string;
  ratingId: string;
  roundNumber: number;
  justice: number;
  responsibility: number;
  reason?: string | null;
};

type GameFlowViewProps = {
  room: Room | null;
  state: GameFlowState | null;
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
  onSubmitAnswer: (text: string) => Promise<void>;
  answerStatus: ActionStatus;
  onSubmitRating: (input: SubmitRatingInput) => Promise<void>;
  ratingStatus: ActionStatus;
  onSubmitAppeal?: (input: SubmitAppealInput) => Promise<boolean>;
  appealStatus?: ActionStatus;
};

type TitleMap = Record<string, string>;

function formatCountdown(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(seconds / 60)
    .toString()
    .padStart(2, '0');
  const rest = (seconds % 60).toString().padStart(2, '0');
  return `${minutes}:${rest}`;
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
  const prefixMatch = target.length >= 2
    ? translations.find((item) => normalizeLocale(item.locale).startsWith(target.slice(0, 2)))
    : undefined;
  const cardLocaleMatch = card.locale
    ? translations.find((item) => normalizeLocale(item.locale) === normalizeLocale(card.locale))
    : undefined;
  const resolved = directMatch ?? prefixMatch ?? cardLocaleMatch ?? translations[0];

  if (!resolved) {
    return card;
  }

  const title = typeof resolved.title === 'string' && resolved.title.trim().length > 0
    ? resolved.title.trim()
    : card.title;
  const description = typeof resolved.description === 'string' && resolved.description.trim().length > 0
    ? resolved.description.trim()
    : card.description;
  const locale = resolved.locale ?? card.locale;

  return {
    ...card,
    title,
    description,
    locale
  };
}

function resolveExistingAnswer(
  round: GameRoundSnapshot | null,
  playerId: string | null,
) {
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
  return (
    round.reviewAssignments.find(
      (assignment) => assignment.reviewerId === playerId,
    ) ?? null
  );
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
      (rating) =>
        rating.reviewerId === reviewerId && rating.answerId === answerId,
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

function ScoreboardTable({
  scoreboard,
  title,
  labels,
}: {
  scoreboard: GameScoreboardEntry[];
  title: string;
  labels: {
    player: string;
    points: string;
    justice: string;
    responsibility: string;
  };
}) {
  if (!scoreboard || scoreboard.length === 0) {
    return null;
  }
  return (
    <Card className="bg-slate-900/60 border border-slate-700/60 text-slate-200">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-300">
          {title}
        </h3>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="text-xs uppercase text-slate-400">
            <tr>
              <th className="px-3 py-2 text-left">{labels.player}</th>
              <th className="px-3 py-2 text-right">{labels.points}</th>
              <th className="px-3 py-2 text-right">{labels.justice}</th>
              <th className="px-3 py-2 text-right">{labels.responsibility}</th>
            </tr>
          </thead>
          <tbody>
            {scoreboard.map((entry) => (
              <tr key={entry.playerId} className="border-t border-slate-800/70">
                <td className="px-3 py-2">
                  <div className="font-medium text-slate-100">
                    {entry.displayName ?? entry.playerId}
                  </div>
                </td>
                <td className="px-3 py-2 text-right font-semibold text-emerald-300">
                  {entry.totalPoints.toFixed(1)}
                </td>
                <td className="px-3 py-2 text-right text-sky-300">
                  {entry.justiceTotal.toFixed(1)}
                </td>
                <td className="px-3 py-2 text-right text-amber-300">
                  {entry.responsibilityTotal.toFixed(1)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

export function GameFlowView({
  room,
  state,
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
  appealStatus = { isPending: false, error: null },
}: GameFlowViewProps) {
  const { t, i18n } = useTranslation('common');
  const currentLanguage = i18n.language ?? 'ru';

  const currentRound = state?.currentRound ?? null;
  const rawAssignments = currentRound?.assignments ?? null;
  const assignments = useMemo(() => rawAssignments ?? [], [rawAssignments]);
  const answersSubmitted = currentRound?.answers.length ?? 0;
  const totalAssignments = assignments.length;
  const currentRoundPhase = currentRound?.phase ?? null;

  const selfId = self?.id ?? null;
<<<<<<< HEAD
  const selfAssignment = useMemo(() => resolveCard(assignments, selfId), [assignments, selfId]);
  const localizedSelfAssignment = useMemo(
    () => localizeCard(selfAssignment, currentLanguage),
    [selfAssignment, currentLanguage]
  );
  const existingAnswer = useMemo(() => resolveExistingAnswer(currentRound, selfId), [currentRound, selfId]);
=======
  const selfAssignment = useMemo(
    () => resolveCard(assignments, selfId),
    [assignments, selfId],
  );
  const existingAnswer = useMemo(
    () => resolveExistingAnswer(currentRound, selfId),
    [currentRound, selfId],
  );
>>>>>>> origin/copilot/cleanup-docs-structure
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
    [currentLanguage, reviewCard]
  );
  const existingRating = useMemo(
    () =>
      resolveExistingRating(
        currentRound,
        selfId,
        reviewAssignment?.answerId ?? null,
      ),
    [currentRound, reviewAssignment?.answerId, selfId],
  );

  const justiceMax = localizedReviewCard?.justice ?? reviewCard?.justice ?? 1;
  const responsibilityMax = localizedReviewCard?.responsibility ?? reviewCard?.responsibility ?? 1;

  const [answerDraft, setAnswerDraft] = useState('');
<<<<<<< HEAD
  const [justiceValue, setJusticeValue] = useState(() => clampRatingToCard(existingRating?.justice, justiceMax));
  const [responsibilityValue, setResponsibilityValue] = useState(() =>
    clampRatingToCard(existingRating?.responsibility, responsibilityMax)
=======
  const [justiceValue, setJusticeValue] = useState(
    existingRating?.justice ?? 0.5,
  );
  const [responsibilityValue, setResponsibilityValue] = useState(
    existingRating?.responsibility ?? 0.5,
>>>>>>> origin/copilot/cleanup-docs-structure
  );
  const [appealRequested, setAppealRequested] = useState(false);

  useEffect(() => {
    setAnswerDraft(existingAnswer?.text ?? '');
  }, [existingAnswer?.text]);

  useEffect(() => {
    setJusticeValue(clampRatingToCard(existingRating?.justice, justiceMax));
    setResponsibilityValue(clampRatingToCard(existingRating?.responsibility, responsibilityMax));
  }, [existingRating?.justice, existingRating?.responsibility, justiceMax, responsibilityMax]);

  useEffect(() => {
    setAppealRequested(false);
  }, [currentRound?.roundNumber]);

  const existingAnswerId = existingAnswer?.id ?? null;

  const appealRating = useMemo(() => {
    if (!currentRound || !existingAnswerId) {
      return null;
    }
<<<<<<< HEAD
    return currentRound.ratings.find((rating) => rating.answerId === existingAnswerId) ?? null;
  }, [currentRound, existingAnswerId]);
=======
    return (
      currentRound.ratings.find(
        (rating) => rating.answerId === existingAnswer.id,
      ) ?? null
    );
  }, [currentRound, existingAnswer?.id]);
>>>>>>> origin/copilot/cleanup-docs-structure

  const titles: TitleMap = useMemo(
    () => ({
      'most-just': t('gameFlow.titleMostJust'),
      'most-responsible': t('gameFlow.titleMostResponsible'),
      'best-answer': t('gameFlow.titleBestAnswer'),
    }),
    [t],
  );

  const scoreboardLabels = useMemo(
    () => ({
      player: t('gameFlow.columns.player'),
      points: t('gameFlow.columns.points'),
      justice: t('gameFlow.columns.justice'),
      responsibility: t('gameFlow.columns.responsibility'),
    }),
    [t],
  );

  const roundScores = currentRound?.scores ?? [];
  const totalRounds = state?.config.totalRounds ?? 0;
  const canStartNextRound = Boolean(
    isHost &&
      phase === 'resultsPhase' &&
      currentRound &&
      currentRound.roundNumber < totalRounds,
  );

  const finalResults = state?.finalResults ?? null;

  const stepIndex = useMemo(() => {
    switch (phase) {
      case 'answerPhase':
        return 0;
      case 'reviewPhase':
        return 1;
      case 'resultsPhase':
      case 'finalPhase':
        return 2;
      default:
        return -1;
    }
  }, [phase]);

  const steps = useMemo(
    () => [
      { key: 'answer', label: t('gameFlow.steps.answer') },
      { key: 'review', label: t('gameFlow.steps.review') },
      { key: 'results', label: t('gameFlow.steps.results') },
    ],
    [t],
  );

  const appealAllowed = useMemo(() => {
    if (!currentRoundPhase) {
      return false;
    }
    return (
      (currentRoundPhase === 'results' || currentRoundPhase === 'complete') &&
      Boolean(appealRating)
    );
  }, [appealRating, currentRoundPhase]);

  const handleAppealClick = useCallback(() => {
    if (
      !onSubmitAppeal ||
      !existingAnswer ||
      !appealAllowed ||
      !appealRating ||
      !currentRound
    ) {
      return;
    }
    setAppealRequested(true);
    void onSubmitAppeal({
      answerId: existingAnswer.id,
      ratingId: appealRating.id,
      roundNumber: currentRound.roundNumber,
      justice: appealRating.justice,
      responsibility: appealRating.responsibility,
    })
      .then((ok) => {
        if (!ok) {
          setAppealRequested(false);
        }
      })
      .catch(() => {
        setAppealRequested(false);
      });
  }, [
    appealAllowed,
    appealRating,
    currentRound,
    existingAnswer,
    onSubmitAppeal,
  ]);

  const appealDisabled =
    !onSubmitAppeal ||
    !existingAnswer ||
    !appealRating ||
    appealRequested ||
    appealStatus.isPending;
  const appealButtonDisabled = appealDisabled || !appealAllowed;
  const appealHint = appealRequested
    ? t('gameFlow.appealSubmitted')
    : appealAllowed
      ? t('gameFlow.resultsHint')
      : t('gameFlow.resultsHintUnavailable');

  if (!room) {
    return null;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-100">
            {room.name ?? t('gameFlow.title')} · {room.code ?? room.id}
          </h2>
          <p className="text-sm text-slate-400">
            {t('gameFlow.phaseLabel', { phase: t(`gameFlow.phase.${phase}`) })}
          </p>
          {deadline ? (
            <p className="text-xs text-slate-500">
              {t('gameFlow.deadlineLabel')} ·{' '}
              {formatCountdown(remainingSeconds)}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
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
            <Button
              variant="secondary"
              onClick={onEndRound}
              disabled={endStatus.isPending}
            >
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
            let stateClasses =
              'border border-slate-800 text-slate-400 bg-slate-900/60';
            if (isComplete) {
              stateClasses =
                'border border-emerald-500/40 bg-emerald-500/10 text-emerald-200';
            } else if (isActive) {
              stateClasses =
                'border border-sky-500/40 bg-sky-500/10 text-sky-200';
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

      {error ? (
        <Card className="border border-rose-500/40 bg-rose-500/10 text-rose-100">
          <p>{t('gameFlow.error', { message: error })}</p>
        </Card>
      ) : null}

      {loading && !state ? (
        <Card className="border border-slate-700/60 bg-slate-900/60 text-slate-300">
          <p>{t('gameFlow.loadingState')}</p>
        </Card>
      ) : null}

      {state ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {phase === 'idle' ? (
              <Card className="border border-slate-700/60 bg-slate-900/60 text-slate-200">
                <h3 className="text-base font-semibold mb-2">
                  {t('gameFlow.waitingTitle')}
                </h3>
                <p className="text-sm text-slate-400">
                  {isHost
                    ? t('gameFlow.hostHintStart')
                    : t('gameFlow.waitingForHost')}
                </p>
              </Card>
            ) : null}

            {phase === 'answerPhase' ? (
              <Card className="border border-slate-700/60 bg-slate-900/60 text-slate-200">
                <div className="flex items-start justify-between gap-4">
                  <div>
<<<<<<< HEAD
                    <h3 className="text-base font-semibold mb-1">{t('gameFlow.answerCardTitle')}</h3>
                    {localizedSelfAssignment ? (
                      <>
                        <p className="text-lg font-semibold text-emerald-300">{localizedSelfAssignment.title}</p>
                        <p className="text-sm text-slate-300 mt-2 whitespace-pre-wrap">{localizedSelfAssignment.description}</p>
=======
                    <h3 className="text-base font-semibold mb-1">
                      {t('gameFlow.answerCardTitle')}
                    </h3>
                    {selfAssignment ? (
                      <>
                        <p className="text-lg font-semibold text-emerald-300">
                          {selfAssignment.title}
                        </p>
                        <p className="text-sm text-slate-300 mt-2 whitespace-pre-wrap">
                          {selfAssignment.description}
                        </p>
>>>>>>> origin/copilot/cleanup-docs-structure
                        <div className="mt-3 flex gap-3 text-xs text-slate-400">
                          <span>⚖ {localizedSelfAssignment.justice}</span>
                          <span>🤝 {localizedSelfAssignment.responsibility}</span>
                        </div>
                      </>
                    ) : (
                      <p className="text-sm text-slate-400">
                        {t('gameFlow.noAssignment')}
                      </p>
                    )}
                  </div>
                  <div className="text-xs text-slate-500">
                    {t('gameFlow.answerCount', {
                      count: answersSubmitted,
                      total: totalAssignments,
                    })}
                  </div>
                </div>
                <div className="mt-4 space-y-3">
                  <textarea
                    className="w-full rounded border border-slate-700 bg-slate-950/80 p-3 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
                    minLength={10}
                    rows={4}
                    value={answerDraft}
                    onChange={(event) => setAnswerDraft(event.target.value)}
                    placeholder={t('gameFlow.answerPlaceholder')}
                    disabled={answerStatus.isPending || Boolean(existingAnswer)}
                  />
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    {answerStatus.error ? (
                      <span className="text-rose-300">
                        {answerStatus.error}
                      </span>
                    ) : (
                      <span />
                    )}
                    <Button
                      onClick={() => {
                        void onSubmitAnswer(answerDraft.trim());
                      }}
                      disabled={
                        answerStatus.isPending ||
                        !selfAssignment ||
                        answerDraft.trim().length < 5 ||
                        Boolean(existingAnswer)
                      }
                    >
                      {existingAnswer
                        ? t('gameFlow.answerSubmitted')
                        : t('gameFlow.answerSubmit')}
                    </Button>
                  </div>
                </div>
              </Card>
            ) : null}

            {phase === 'reviewPhase' ? (
              <Card className="border border-slate-700/60 bg-slate-900/60 text-slate-200">
                <h3 className="text-base font-semibold mb-2">
                  {t('gameFlow.reviewTitle')}
                </h3>
                <p className="text-sm text-slate-400 mb-3">
                  {t('gameFlow.reviewPrompt')}
                </p>
                {reviewAssignment ? (
                  (() => {
                    const targetAnswer = currentRound?.answers.find(
                      (answer) => answer.id === reviewAssignment.answerId,
                    );
                    return targetAnswer ? (
                      <div className="space-y-4">
                        {localizedReviewCard ? (
                          <div className="rounded border border-slate-800/70 bg-slate-950/70 p-3">
                            <p className="text-xs uppercase text-slate-500 mb-1">
                              {t('gameFlow.reviewCardLabel')}
                            </p>
                            <p className="text-sm font-semibold text-emerald-300">{localizedReviewCard.title}</p>
                            <p className="mt-2 text-sm text-slate-300 whitespace-pre-wrap">
                              {localizedReviewCard.description}
                            </p>
                            <div className="mt-3 flex gap-3 text-xs text-slate-400">
                              <span>⚖ {localizedReviewCard.justice}</span>
                              <span>🤝 {localizedReviewCard.responsibility}</span>
                            </div>
                          </div>
                        ) : null}
                        <div>
                          <p className="text-xs uppercase text-slate-500 mb-1">
                            {t('gameFlow.reviewAnswerLabel')}
                          </p>
                          <p className="rounded border border-slate-800/70 bg-slate-950/70 p-3 text-sm text-slate-100 whitespace-pre-wrap">
                            {targetAnswer.text}
                          </p>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <label className="flex flex-col gap-2 text-sm text-slate-200">
                            <span>{t('gameFlow.justiceLabel')}</span>
                            <input
                              type="range"
                              min={0}
                              max={justiceMax}
                              step={0.1}
                              value={justiceValue}
                              onChange={(event) =>
                                setJusticeValue(Number(event.target.value))
                              }
                              disabled={ratingStatus.isPending}
                            />
                            <span className="text-xs text-slate-400">
<<<<<<< HEAD
                              {justiceValue.toFixed(1)} / {justiceMax}
=======
                              {justiceValue.toFixed(1)}
>>>>>>> origin/copilot/cleanup-docs-structure
                            </span>
                          </label>
                          <label className="flex flex-col gap-2 text-sm text-slate-200">
                            <span>{t('gameFlow.responsibilityLabel')}</span>
                            <input
                              type="range"
                              min={0}
                              max={responsibilityMax}
                              step={0.1}
                              value={responsibilityValue}
                              onChange={(event) =>
                                setResponsibilityValue(
                                  Number(event.target.value),
                                )
                              }
                              disabled={ratingStatus.isPending}
                            />
                            <span className="text-xs text-slate-400">
<<<<<<< HEAD
                              {responsibilityValue.toFixed(1)} / {responsibilityMax}
=======
                              {responsibilityValue.toFixed(1)}
>>>>>>> origin/copilot/cleanup-docs-structure
                            </span>
                          </label>
                        </div>
                        <div className="flex items-center justify-between text-xs text-slate-500">
                          {ratingStatus.error ? (
                            <span className="text-rose-300">
                              {ratingStatus.error}
                            </span>
                          ) : (
                            <span />
                          )}
                          <Button
                            onClick={() => {
                              void onSubmitRating({
                                answerId: reviewAssignment.answerId,
                                justice: justiceValue,
                                responsibility: responsibilityValue,
                              });
                            }}
                            disabled={ratingStatus.isPending}
                          >
                            {existingRating
                              ? t('gameFlow.ratingSaved')
                              : t('gameFlow.ratingSubmit')}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-slate-400">
                        {t('gameFlow.reviewPending')}
                      </p>
                    );
                  })()
                ) : (
                  <p className="text-sm text-slate-400">
                    {t('gameFlow.noReviewAssignment')}
                  </p>
                )}
              </Card>
            ) : null}

            {phase === 'resultsPhase' && currentRound ? (
              <Card className="border border-slate-700/60 bg-slate-900/60 text-slate-200">
                <h3 className="text-base font-semibold mb-3">
                  {t('gameFlow.roundScoreboardTitle', {
                    round: currentRound.roundNumber,
                  })}
                </h3>
                <p className="text-sm text-slate-400">
                  {t('gameFlow.resultsDescription')}
                </p>
                {roundScores.length === 0 ? (
                  <p className="text-sm text-slate-400">
                    {t('gameFlow.noRoundScores')}
                  </p>
                ) : (
                  <div className="overflow-x-auto mt-3">
                    <table className="min-w-full text-sm">
                      <thead className="text-xs uppercase text-slate-400">
                        <tr>
                          <th className="px-3 py-2 text-left">
                            {t('gameFlow.columns.player')}
                          </th>
                          <th className="px-3 py-2 text-left">
                            {t('gameFlow.columns.card')}
                          </th>
                          <th className="px-3 py-2 text-right">
                            {t('gameFlow.columns.justice')}
                          </th>
                          <th className="px-3 py-2 text-right">
                            {t('gameFlow.columns.responsibility')}
                          </th>
                          <th className="px-3 py-2 text-right">
                            {t('gameFlow.columns.points')}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {roundScores.map((score) => {
                          const player = players.find(
                            (item) => item.id === score.playerId,
                          );
                          return (
                            <tr
                              key={score.playerId}
                              className="border-t border-slate-800/70"
                            >
                              <td className="px-3 py-2">
                                <div className="font-medium text-slate-100">
                                  {player?.displayName ??
                                    player?.nickname ??
                                    score.playerId}
                                </div>
                              </td>
                              <td className="px-3 py-2 text-sm text-slate-300">
                                {score.cardId}
                              </td>
                              <td className="px-3 py-2 text-right text-sky-300">
                                {(
                                  score.averageJustice * score.cardJustice
                                ).toFixed(1)}
                              </td>
                              <td className="px-3 py-2 text-right text-amber-300">
                                {(
                                  score.averageResponsibility *
                                  score.cardResponsibility
                                ).toFixed(1)}
                              </td>
                              <td className="px-3 py-2 text-right font-semibold text-emerald-300">
                                {score.totalPoints.toFixed(1)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {existingAnswer ? (
                  <div className="mt-4 space-y-2">
                    <h4 className="text-sm font-semibold text-slate-200">
                      {t('gameFlow.yourAnswerLabel')}
                    </h4>
                    <p className="rounded border border-slate-800/70 bg-slate-950/70 p-3 text-sm text-slate-100 whitespace-pre-wrap">
                      {existingAnswer.text}
                    </p>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs text-slate-500">
                      <span className="text-slate-400">{appealHint}</span>
                      <div className="flex items-center gap-2">
                        {appealStatus.error ? (
                          <span className="text-rose-300">
                            {appealStatus.error}
                          </span>
                        ) : null}
                        <Button
                          variant="secondary"
                          onClick={handleAppealClick}
                          disabled={appealButtonDisabled}
                        >
                          {appealStatus.isPending
                            ? t('gameFlow.appealPending')
                            : t('gameFlow.appealButton')}
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : null}
              </Card>
            ) : null}

            {phase === 'finalPhase' && finalResults ? (
              <Card className="border border-emerald-500/40 bg-emerald-500/10 text-emerald-100">
                <h3 className="text-base font-semibold mb-3">
                  {t('gameFlow.finalResultsTitle')}
                </h3>
                <ScoreboardTable
                  scoreboard={finalResults.scoreboard}
                  title={t('gameFlow.scoreboardTitle')}
                  labels={scoreboardLabels}
                />
                {finalResults.titles.length > 0 ? (
                  <div className="mt-4 space-y-2">
                    <h4 className="text-sm font-semibold text-emerald-200 uppercase tracking-wide">
                      {t('gameFlow.titlesHeading')}
                    </h4>
                    <ul className="space-y-1 text-sm">
                      {finalResults.titles.map((entry, index) => {
                        const label = titles[entry.type] ?? entry.type;
                        const player = players.find(
                          (item) => item.id === entry.playerId,
                        );
                        return (
                          <li
                            key={`${entry.type}-${entry.playerId}-${index}`}
                            className="flex items-center justify-between gap-2"
                          >
                            <span className="text-emerald-100">{label}</span>
                            <span className="font-semibold text-emerald-200">
                              {player?.displayName ??
                                player?.nickname ??
                                entry.playerId}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : null}
              </Card>
            ) : null}
          </div>

          <div className="space-y-4">
            <ScoreboardTable
              scoreboard={state.scoreboard}
              title={t('gameFlow.scoreboardTitle')}
              labels={scoreboardLabels}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
