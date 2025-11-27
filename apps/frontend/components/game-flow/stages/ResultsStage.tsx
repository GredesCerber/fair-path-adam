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
  RoundAppealTone,
  RoundAppeal,
} from '@fairpath/shared';
import { Button, Card } from '@fairpath/ui';

import type {
  ActionStatus,
  AppealAdvanceInput,
  RoundScoreboardLabels,
  TranslateFn,
} from '../types';

const APPEAL_TONES: RoundAppealTone[] = ['calm', 'diplomatic', 'firm'];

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
    input: { tone: RoundAppealTone; reason?: string | null },
  ) => Promise<boolean> | boolean;
  existingAnswer: GameRoundAnswer | null;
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
  isHost,
  activeAppeal,
  appealQueue,
  appealAdvanceStatus,
  onAdvanceAppealStage,
  t,
}: ResultsStageProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [tone, setTone] = useState<RoundAppealTone>('calm');
  const [reason, setReason] = useState('');

  const advanceStatus = useMemo<ActionStatus>(
    () => appealAdvanceStatus ?? { isPending: false, error: null },
    [appealAdvanceStatus],
  );

  const sortedScores = useMemo(() => {
    return [...roundScores].sort((a, b) => b.totalPoints - a.totalPoints);
  }, [roundScores]);

  const topScores = useMemo(() => sortedScores.slice(0, 3), [sortedScores]);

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
    setTone('calm');
    setReason('');
  }, [existingAnswer?.id, roundNumber]);

  const handleOpenForm = () => {
    if (appealButtonDisabled || appealStatus.isPending) {
      return;
    }
    setFormOpen(true);
    setTone('calm');
    setReason('');
  };

  const handleCancelForm = () => {
    if (appealStatus.isPending) {
      return;
    }
    setFormOpen(false);
    setReason('');
  };

  const handleToneChange = (value: RoundAppealTone) => {
    if (appealStatus.isPending) {
      return;
    }
    setTone(value);
  };

  const handleReasonChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setReason(event.target.value);
  };

  const handleSubmitAppeal = async () => {
    if (appealStatus.isPending || appealButtonDisabled) {
      return;
    }
    const payload = {
      tone,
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
    <div className="overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead className="text-xs uppercase text-slate-400">
          <tr>
            <th className="px-3 py-2 text-left">{labels.player}</th>
            <th className="px-3 py-2 text-left">{labels.card}</th>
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
                  ? t('gameFlow.resultsAppeals.queuedWithPosition', {
                      position,
                    })
                  : t('gameFlow.resultsAppeals.queued');

                return <span className="text-xs text-amber-300">{queuedLabel}</span>;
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
                className={`border-t border-slate-800/70 ${highlightActive ? 'bg-slate-900/60' : ''}`}
              >
                <td className="px-3 py-2">
                  <div className="font-medium text-slate-100">
                    {player?.displayName ?? player?.nickname ?? score.playerId}
                  </div>
                </td>
                <td className="px-3 py-2 text-sm text-slate-300">{score.cardId}</td>
                <td className="px-3 py-2 text-right text-emerald-200">
                  {score.honestyScore.toFixed(1)}
                </td>
                <td className="px-3 py-2 text-right text-sky-300">
                  {(score.averageJustice * score.cardJustice).toFixed(1)}
                </td>
                <td className="px-3 py-2 text-right text-amber-300">
                  {(score.averageResponsibility * score.cardResponsibility).toFixed(1)}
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
      <Card className="border border-slate-800/70 bg-slate-900/70 p-6 text-slate-100">
        <h3 className="text-lg font-semibold text-emerald-200">
          {t('gameFlow.roundScoreboardTitle', { round: roundNumber })}
        </h3>
        <p className="mt-2 text-sm text-slate-300">{description}</p>
        {roundScores.length === 0 ? (
          <p className="mt-4 text-sm text-slate-400">{emptyLabel}</p>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="space-y-2 rounded-xl border border-slate-800/60 bg-slate-950/50 p-4 md:hidden">
              <h4 className="text-sm font-semibold text-emerald-200">
                {t('gameFlow.resultsTopTitle')}
              </h4>
              {topScores.length === 0 ? (
                <p className="text-xs text-slate-400">
                  {t('gameFlow.resultsTopEmpty')}
                </p>
              ) : (
                <ul className="space-y-2">
                  {topScores.map((score, index) => {
                    const player = players.find((item) => item.id === score.playerId);
                    return (
                      <li
                        key={score.playerId}
                        className="flex items-center justify-between rounded-lg border border-slate-800/70 bg-slate-900/70 px-3 py-2 text-xs"
                      >
                        <div className="flex flex-col">
                          <span className="text-slate-300">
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
              <details className="rounded-xl border border-slate-800/60 bg-slate-950/40 p-4">
                <summary className="cursor-pointer text-sm font-semibold text-slate-200">
                  {t('gameFlow.resultsTableToggle')}
                </summary>
                <div className="mt-3">{renderScoreboardTable()}</div>
              </details>
            </div>
            <div className="hidden md:block">{renderScoreboardTable()}</div>
          </div>
        )}
        {existingAnswer ? (
          <div className="mt-6 space-y-3 rounded-lg border border-slate-800/70 bg-slate-950/70 p-4">
            <h4 className="text-sm font-semibold text-slate-200">{yourAnswerLabel}</h4>
            <p className="text-sm text-slate-100 whitespace-pre-wrap">{existingAnswer.text}</p>
            <div className="space-y-4 text-xs text-slate-400">
              {formOpen ? (
                <>
                  <div className="space-y-2">
                    <span className="font-medium text-slate-300">
                      {t('gameFlow.appealForm.toneLabel')}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {APPEAL_TONES.map((option) => (
                        <Button
                          key={option}
                          variant={tone === option ? 'secondary' : 'ghost'}
                          className={`!px-3 !py-1 text-xs ${
                            tone === option
                              ? 'border border-emerald-400'
                              : 'border border-slate-700/60'
                          }`}
                          onClick={() => handleToneChange(option)}
                          disabled={appealStatus.isPending}
                        >
                          {t(`gameFlow.appealForm.tones.${option}`)}
                        </Button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label
                      className="font-medium text-slate-300"
                      htmlFor="results-appeal-reason"
                    >
                      {t('gameFlow.appealForm.reasonLabel')}
                    </label>
                    <textarea
                      id="results-appeal-reason"
                      className="min-h-[120px] w-full rounded-md border border-slate-700 bg-slate-950/80 p-3 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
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
                  <span>{appealHint}</span>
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
