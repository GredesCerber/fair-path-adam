import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type ReactNode,
} from 'react';
import type {
  GameRoundAnswer,
  GameRoundScore,
  PlayerState,
  RoundAppeal,
} from '@fairpath/shared';
import clsx from 'clsx';
import { Button, Card } from '@fairpath/ui';

import type {
  ActionStatus,
  AppealAdvanceInput,
  RoundScoreboardLabels,
  TranslateFn,
} from '../types';
import { getStageAccent } from '../theme';
import { roomBadgeBase, roomMutedText, roomSurfaces } from '../../room-v2/styles';
import { VIRTUE_COLORS } from '../appeals/constants';

const EMPTY_ROUND_SCORE: Pick<
  GameRoundScore,
  | 'honestyScore'
  | 'justiceScore'
  | 'responsibilityScore'
  | 'totalPoints'
  | 'cardHonesty'
  | 'cardJustice'
  | 'cardResponsibility'
  | 'ratingsCount'
> = {
  honestyScore: 0,
  justiceScore: 0,
  responsibilityScore: 0,
  totalPoints: 0,
  cardHonesty: 0,
  cardJustice: 0,
  cardResponsibility: 0,
  ratingsCount: 0,
};

export interface ResultsStageProps {
  progressCard: ReactNode;
  roundScores: GameRoundScore[];
  roundNumber: number;
  players: PlayerState[];
  labels: RoundScoreboardLabels;
  description: string;
  emptyLabel: string;
  yourAnswerLabel: string;
  appealHint: string;
  appealButtonLabel: string;
  appealStatus: ActionStatus;
  appealError: string | null;
  appealButtonDisabled: boolean;
  onAppealSubmit: (
    input: { reason?: string | null },
  ) => Promise<boolean> | boolean;
  existingAnswer: GameRoundAnswer | null;
  selfRoundScore: GameRoundScore | null;
  isHost: boolean;
  activeAppeal: RoundAppeal | null;
  appealQueue: RoundAppeal[];
  appealAdvanceStatus?: ActionStatus;
  onAdvanceAppealStage?: (input: AppealAdvanceInput) => Promise<boolean> | boolean;
  t: TranslateFn;
}

export function ResultsStage({
  progressCard,
  roundScores,
  roundNumber,
  players,
  labels,
  description,
  emptyLabel,
  yourAnswerLabel,
  appealHint,
  appealButtonLabel,
  appealStatus,
  appealError,
  appealButtonDisabled,
  onAppealSubmit,
  existingAnswer,
  selfRoundScore,
  isHost,
  activeAppeal,
  appealQueue,
  appealAdvanceStatus,
  onAdvanceAppealStage,
  t,
}: ResultsStageProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [reason, setReason] = useState('');

  const accent = getStageAccent('results');

  const translateWithFallback = useCallback(
    (key: string, fallback?: string) => {
      const options = fallback ? { defaultValue: fallback } : undefined;
      const result = t(key, options);
      return result === key ? fallback ?? key : result;
    },
    [t],
  );

  const advanceStatus = useMemo<ActionStatus>(
    () => appealAdvanceStatus ?? { isPending: false, error: null },
    [appealAdvanceStatus],
  );

  const sortedScores = useMemo(() => {
    return [...roundScores].sort((a, b) => b.totalPoints - a.totalPoints);
  }, [roundScores]);

  const topScores = useMemo(() => sortedScores.slice(0, 3), [sortedScores]);

  const formatSingleValue = useCallback((value: number) => {
    if (!Number.isFinite(value)) {
      return '0';
    }
    const normalized = Math.round(value * 10) / 10;
    const isWhole = Math.abs(normalized - Math.round(normalized)) < 1e-9;
    return isWhole ? Math.round(normalized).toString() : normalized.toFixed(1);
  }, []);

  const scoreSummary = useMemo(() => {
    const resolvedSelfScore = selfRoundScore ?? EMPTY_ROUND_SCORE;
    const hasRecordedScores = Boolean(selfRoundScore);
    const totalMax = Math.max(
      resolvedSelfScore.cardHonesty +
        resolvedSelfScore.cardJustice +
        resolvedSelfScore.cardResponsibility,
      0,
    );

    const honestyLabel = translateWithFallback(
      'gameFlow.honestyLabel',
      labels.honesty,
    );
    const justiceLabel = translateWithFallback(
      'gameFlow.justiceLabel',
      labels.justice,
    );
    const responsibilityLabel = translateWithFallback(
      'gameFlow.responsibilityLabel',
      labels.responsibility,
    );
    const totalLabel = translateWithFallback(
      'gameFlow.yourAnswerScoreTotal',
      labels.points,
    );

    return {
      entries: [
        {
          key: 'honesty' as const,
          label: honestyLabel,
          value: resolvedSelfScore.honestyScore,
          max: resolvedSelfScore.cardHonesty,
          icon: VIRTUE_COLORS.honesty.icon,
          textClass: VIRTUE_COLORS.honesty.text,
        },
        {
          key: 'justice' as const,
          label: justiceLabel,
          value: resolvedSelfScore.justiceScore,
          max: resolvedSelfScore.cardJustice,
          icon: VIRTUE_COLORS.justice.icon,
          textClass: VIRTUE_COLORS.justice.text,
        },
        {
          key: 'responsibility' as const,
          label: responsibilityLabel,
          value: resolvedSelfScore.responsibilityScore,
          max: resolvedSelfScore.cardResponsibility,
          icon: VIRTUE_COLORS.responsibility.icon,
          textClass: VIRTUE_COLORS.responsibility.text,
        },
      ],
      total: {
        label: totalLabel,
        value: resolvedSelfScore.totalPoints,
        max: totalMax,
      },
      ratings: resolvedSelfScore.ratingsCount ?? 0,
      hasRecordedScores,
    };
  }, [labels, selfRoundScore, translateWithFallback]);

  const formatScore = useCallback(
    (value: number, max: number) => {
      if (max > 0 && Number.isFinite(max)) {
        const valueText = formatSingleValue(value);
        const maxText = formatSingleValue(max);
        const formatted = t('gameFlow.yourAnswerScoreFormat', {
          value: valueText,
          max: maxText,
          defaultValue: `${valueText} / ${maxText}`,
        });
        return formatted === 'gameFlow.yourAnswerScoreFormat'
          ? `${valueText} / ${maxText}`
          : formatted;
      }
      return formatSingleValue(value);
    },
    [formatSingleValue, t],
  );

  const appealLookup = useMemo(
    () => {
      const entries = new Map<
        string,
        {
          appeal: RoundAppeal;
          isActive: boolean;
          position: number | null;
        }
      >();

      if (activeAppeal) {
        entries.set(activeAppeal.playerId, {
          appeal: activeAppeal,
          isActive: true,
          position:
            typeof activeAppeal.queuePosition === 'number'
              ? activeAppeal.queuePosition
              : 1,
        });
      }

      appealQueue.forEach((item, index) => {
        const position =
          typeof item.queuePosition === 'number' ? item.queuePosition : index + 1;
        const isActive = activeAppeal ? item.id === activeAppeal.id : index === 0;
        const existing = entries.get(item.playerId);

        if (!existing || (isActive && !existing.isActive)) {
          entries.set(item.playerId, {
            appeal: item,
            isActive,
            position,
          });
        }
      });

      return entries;
    },
    [activeAppeal, appealQueue],
  );

  useEffect(() => {
    setFormOpen(false);
    setReason('');
  }, [existingAnswer?.id, roundNumber]);

  const handleOpenForm = () => {
    if (appealButtonDisabled || appealStatus.isPending) {
      return;
    }
    setFormOpen(true);
    setReason('');
  };

  const handleCancelForm = () => {
    if (appealStatus.isPending) {
      return;
    }
    setFormOpen(false);
    setReason('');
  };

  const handleReasonChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setReason(event.target.value);
  };

  const handleSubmitAppeal = async () => {
    if (appealStatus.isPending || appealButtonDisabled) {
      return;
    }
    const payload = {
      reason: reason.trim().length ? reason.trim() : undefined,
    };
    const result = await onAppealSubmit(payload);
    if (result !== false) {
      setFormOpen(false);
      setReason('');
    }
  };

  const handleStartDiscussion = useCallback(
    (appealId: string) => {
      if (!onAdvanceAppealStage || advanceStatus.isPending) {
        return;
      }
      void onAdvanceAppealStage({
        appealId,
        roundNumber,
        targetStage: 'DISCUSSION',
      });
    },
    [advanceStatus.isPending, onAdvanceAppealStage, roundNumber],
  );

  const renderScoreboardTable = () => (
    <div className="overflow-x-auto md:overflow-visible">
      <table className="w-full text-sm">
        <thead className={clsx('text-xs uppercase', roomMutedText)}>
          <tr>
            <th className="px-3 py-2 text-left">{labels.player}</th>
            <th className="px-3 py-2 text-right">{labels.honesty}</th>
            <th className="px-3 py-2 text-right">{labels.justice}</th>
            <th className="px-3 py-2 text-right">{labels.responsibility}</th>
            <th className="px-3 py-2 text-right">{labels.points}</th>
            <th className="px-3 py-2 text-left">{labels.appeal}</th>
          </tr>
        </thead>
        <tbody>
          {roundScores.map((score) => {
            const player = players.find((item) => item.id === score.playerId);
            const appealEntry = appealLookup.get(score.playerId);
            const highlightActive =
              appealEntry?.isActive && appealEntry.appeal.stage !== 'RESOLVED';
            const appealCell = (() => {
              if (!appealEntry) {
                return (
                  <span className="text-xs text-slate-500">
                    {t('gameFlow.resultsAppeals.none')}
                  </span>
                );
              }

              const { appeal, isActive, position } = appealEntry;

              if (appeal.stage === 'PENDING') {
                if (isHost && isActive && onAdvanceAppealStage) {
                  return (
                    <div className="flex flex-col gap-1">
                      <Button
                        variant="secondary"
                        onClick={() => {
                          handleStartDiscussion(appeal.id);
                        }}
                        disabled={advanceStatus.isPending}
                      >
                        {advanceStatus.isPending
                          ? t('gameFlow.resultsAppeals.hostActionPending')
                          : t('gameFlow.resultsAppeals.hostAction')}
                      </Button>
                      <span className="text-[11px] text-slate-500">
                        {t('gameFlow.resultsAppeals.hostHint')}
                      </span>
                      {advanceStatus.error ? (
                        <span className="text-[11px] text-rose-300">
                          {advanceStatus.error}
                        </span>
                      ) : null}
                    </div>
                  );
                }

                const queuedLabel = position
                  ? t('gameFlow.resultsAppeals.pendingWithPosition', {
                      position,
                    })
                  : t('gameFlow.resultsAppeals.pending');

                return (
                  <span className="inline-flex items-center gap-2 text-xs text-amber-200">
                    <Button
                      variant="secondary"
                      className="px-3 py-1 text-xs font-semibold"
                      disabled
                    >
                      {t('gameFlow.resultsAppeals.playerSubmitted')}
                    </Button>
                    <span>{queuedLabel}</span>
                  </span>
                );
              }

              if (appeal.stage === 'DISCUSSION') {
                return (
                  <span className="text-xs text-sky-300">
                    {t('gameFlow.resultsAppeals.inDiscussion')}
                  </span>
                );
              }

              if (appeal.stage === 'VOTING') {
                return (
                  <span className="text-xs text-emerald-200">
                    {t('gameFlow.resultsAppeals.inVoting')}
                  </span>
                );
              }

              const resolvedKey = appeal.status === 'REJECTED' ? 'rejected' : 'resolved';
              return (
                <span className="text-xs text-slate-400">
                  {t(`gameFlow.resultsAppeals.${resolvedKey}`)}
                </span>
              );
            })();
            return (
              <tr
                key={score.playerId}
                className={clsx(
                  'border-t border-slate-800/70 transition-colors',
                  highlightActive && 'bg-phase-results/5',
                )}
              >
                <td className="px-3 py-2">
                  <div className="font-medium text-slate-100">
                    {player?.displayName ?? player?.nickname ?? score.playerId}
                  </div>
                </td>
                <td className="px-3 py-2 text-right text-emerald-200">
                  {score.honestyScore.toFixed(1)}
                </td>
                <td className="px-3 py-2 text-right text-sky-300">
                  {score.justiceScore.toFixed(1)}
                </td>
                <td className="px-3 py-2 text-right text-amber-300">
                  {score.responsibilityScore.toFixed(1)}
                </td>
                <td className="px-3 py-2 text-right font-semibold text-emerald-300">
                  {score.totalPoints.toFixed(1)}
                </td>
                <td className="px-3 py-2 align-top">{appealCell}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="space-y-4">
      {progressCard}
      <Card className={clsx(roomSurfaces.primary, accent.surface, 'p-6 text-slate-100 space-y-4')}>
        <h3 className={clsx('text-lg font-semibold', accent.highlightText)}>
          {t('gameFlow.roundScoreboardTitle', { round: roundNumber })}
        </h3>
        <p className="text-sm text-slate-200">{description}</p>
        {roundScores.length === 0 ? (
          <p className={clsx('mt-4 text-sm', roomMutedText)}>{emptyLabel}</p>
        ) : (
          <div className="mt-4 space-y-4">
            <div className={clsx('space-y-2 rounded-xl p-4 md:hidden', accent.secondarySurface)}>
              <h4 className={clsx('text-sm font-semibold', accent.highlightText)}>
                {t('gameFlow.resultsTopTitle')}
              </h4>
              {topScores.length === 0 ? (
                <p className={clsx('text-xs', roomMutedText)}>
                  {t('gameFlow.resultsTopEmpty')}
                </p>
              ) : (
                <ul className="space-y-2">
                  {topScores.map((score, index) => {
                    const player = players.find((item) => item.id === score.playerId);
                    return (
                      <li
                        key={score.playerId}
                        className={clsx(
                          'flex items-center justify-between rounded-lg px-3 py-2 text-xs shadow-inner shadow-slate-950/40',
                          'border border-slate-800/70 bg-slate-950/70',
                          index === 0 && 'border-phase-results/40 bg-phase-results/10 text-phase-results',
                        )}
                      >
                        <div className="flex flex-col">
                          <span className={clsx(roomBadgeBase, accent.badge, 'px-2 py-1 text-[11px] font-semibold')}>
                            {t('gameFlow.resultsTopPosition', { position: index + 1 })}
                          </span>
                          <span className="text-sm font-medium text-slate-100">
                            {player?.displayName ?? player?.nickname ?? score.playerId}
                          </span>
                        </div>
                        <span className="text-sm font-semibold text-emerald-300">
                          {score.totalPoints.toFixed(1)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <div className="md:hidden">
              <details className={clsx('rounded-xl p-4', accent.secondarySurface)}>
                <summary className="cursor-pointer text-sm font-semibold text-slate-200">
                  {t('gameFlow.resultsTableToggle')}
                </summary>
                <div className="mt-3">{renderScoreboardTable()}</div>
              </details>
            </div>
            <div className="hidden md:block">{renderScoreboardTable()}</div>
          </div>
        )}
        {(existingAnswer || selfRoundScore) && scoreSummary ? (
          <div className="mt-6 rounded-xl border border-slate-800/60 bg-slate-950/60 p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-semibold text-slate-200">
                {t('gameFlow.resultsVirtueSummaryTitle', {
                  defaultValue: t('gameFlow.yourAnswerScoreTitle'),
                })}
              </span>
              <span>
                {t('gameFlow.yourAnswerScoreRatings', {
                  count: scoreSummary.ratings,
                })}
              </span>
            </div>
            <dl className="mt-3 grid gap-2 text-sm text-slate-200 sm:grid-cols-3">
              {scoreSummary.entries.map((entry) => (
                <div
                  key={`virtue-summary-${entry.key}`}
                  className="flex items-center justify-between rounded-lg border border-slate-800/60 bg-slate-900/60 px-3 py-2"
                >
                  <span className="text-[11px] uppercase tracking-wide text-slate-400">
                    {entry.label}
                  </span>
                  <span className="font-semibold text-slate-100">
                    {formatSingleValue(entry.value)}
                  </span>
                </div>
              ))}
            </dl>
            {!scoreSummary.hasRecordedScores ? (
              <p className="mt-2 text-xs text-slate-500">
                {t('gameFlow.resultsVirtueSummaryHint')}
              </p>
            ) : null}
          </div>
        ) : null}
        {existingAnswer ? (
          <div className={clsx('mt-6 space-y-3 rounded-xl p-4', accent.secondarySurface)}>
            <h4 className={clsx('text-sm font-semibold', accent.highlightText)}>{yourAnswerLabel}</h4>
            <p className="text-sm text-slate-100 whitespace-pre-wrap">{existingAnswer.text}</p>
            {scoreSummary ? (
              <div className="rounded-xl border border-slate-800/70 bg-slate-950/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-200">
                    {t('gameFlow.yourAnswerScoreTitle')}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {t('gameFlow.yourAnswerScoreRatings', {
                      count: scoreSummary.ratings,
                    })}
                  </span>
                </div>
                <div className="mt-3 grid gap-3 text-xs text-slate-200 sm:grid-cols-2 lg:grid-cols-4">
                  {scoreSummary.entries.map((entry) => (
                    <div
                      key={entry.key}
                      className="flex flex-col gap-1 rounded-lg border border-slate-800/70 bg-slate-950/80 p-3"
                    >
                      <span className={clsx('text-[11px] font-semibold uppercase tracking-wide', entry.textClass)}>
                        {entry.icon} {entry.label}
                      </span>
                      <span className="text-sm font-medium text-slate-100">
                        {formatScore(entry.value, entry.max)}
                      </span>
                    </div>
                  ))}
                  <div className="flex flex-col gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 sm:col-span-2 lg:col-span-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-emerald-200">
                      🏆 {scoreSummary.total.label}
                    </span>
                    <span className="text-sm font-semibold text-emerald-100">
                      {formatScore(scoreSummary.total.value, scoreSummary.total.max)}
                    </span>
                  </div>
                </div>
              </div>
            ) : null}
            <div className="space-y-4 text-xs text-slate-400">
              {formOpen ? (
                <>
                  <div className="space-y-2">
                    <label
                      className="font-medium text-slate-300"
                      htmlFor="results-appeal-reason"
                    >
                      {t('gameFlow.appealForm.reasonLabel')}
                    </label>
                    <textarea
                      id="results-appeal-reason"
                      className="min-h-[120px] w-full rounded-md border border-slate-700 bg-slate-950/80 p-3 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-phase-results/40"
                      value={reason}
                      onChange={handleReasonChange}
                      placeholder={t('gameFlow.appealForm.reasonPlaceholder')}
                      disabled={appealStatus.isPending}
                      maxLength={500}
                    />
                    <p className="text-[11px] text-slate-500">
                      {t('gameFlow.appealForm.reasonHint')}
                    </p>
                  </div>
                  {appealError ? (
                    <p className="text-sm text-rose-300">{appealError}</p>
                  ) : null}
                  <div className="flex items-center justify-end gap-2 text-sm">
                    <Button
                      variant="ghost"
                      onClick={handleCancelForm}
                      disabled={appealStatus.isPending}
                    >
                      {t('gameFlow.appealForm.cancel')}
                    </Button>
                    <Button
                      onClick={handleSubmitAppeal}
                      disabled={appealStatus.isPending || appealButtonDisabled}
                    >
                      {appealStatus.isPending
                        ? t('gameFlow.appealForm.submitting')
                        : appealButtonLabel}
                    </Button>
                  </div>
                </>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-slate-300">{appealHint}</span>
                  <div className="flex items-center gap-2">
                    {appealError ? (
                      <span className="text-rose-300">{appealError}</span>
                    ) : null}
                    <Button
                      variant="secondary"
                      onClick={handleOpenForm}
                      disabled={appealButtonDisabled || appealStatus.isPending}
                    >
                      {appealButtonLabel}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
