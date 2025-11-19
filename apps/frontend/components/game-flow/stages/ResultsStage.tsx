import type { ReactNode } from 'react';
import type { GameRoundAnswer, GameRoundScore, PlayerState } from '@fairpath/shared';
import { Button, Card } from '@fairpath/ui';

import type { RoundScoreboardLabels, TranslateFn } from '../types';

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
  appealError: string | null;
  appealButtonDisabled: boolean;
  onAppealClick: () => void;
  existingAnswer: GameRoundAnswer | null;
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
  appealError,
  appealButtonDisabled,
  onAppealClick,
  existingAnswer,
  t,
}: ResultsStageProps) {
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
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-3 py-2 text-left">{labels.player}</th>
                  <th className="px-3 py-2 text-left">{labels.card}</th>
                  <th className="px-3 py-2 text-right">{labels.justice}</th>
                  <th className="px-3 py-2 text-right">{labels.responsibility}</th>
                  <th className="px-3 py-2 text-right">{labels.points}</th>
                </tr>
              </thead>
              <tbody>
                {roundScores.map((score) => {
                  const player = players.find((item) => item.id === score.playerId);
                  return (
                    <tr key={score.playerId} className="border-t border-slate-800/70">
                      <td className="px-3 py-2">
                        <div className="font-medium text-slate-100">
                          {player?.displayName ?? player?.nickname ?? score.playerId}
                        </div>
                      </td>
                      <td className="px-3 py-2 text-sm text-slate-300">{score.cardId}</td>
                      <td className="px-3 py-2 text-right text-sky-300">
                        {(score.averageJustice * score.cardJustice).toFixed(1)}
                      </td>
                      <td className="px-3 py-2 text-right text-amber-300">
                        {(score.averageResponsibility * score.cardResponsibility).toFixed(1)}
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
          <div className="mt-6 space-y-3 rounded-lg border border-slate-800/70 bg-slate-950/70 p-4">
            <h4 className="text-sm font-semibold text-slate-200">{yourAnswerLabel}</h4>
            <p className="text-sm text-slate-100 whitespace-pre-wrap">{existingAnswer.text}</p>
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
              <span>{appealHint}</span>
              <div className="flex items-center gap-2">
                {appealError ? <span className="text-rose-300">{appealError}</span> : null}
                <Button variant="secondary" onClick={onAppealClick} disabled={appealButtonDisabled}>
                  {appealButtonLabel}
                </Button>
              </div>
            </div>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
