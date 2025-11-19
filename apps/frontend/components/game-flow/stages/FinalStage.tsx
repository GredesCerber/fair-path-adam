import type { ReactNode } from 'react';
import type { GameFinalResults, GameScoreboardEntry, PlayerState } from '@fairpath/shared';
import { Card } from '@fairpath/ui';

import { ScoreboardTable } from '../ScoreboardTable';
import type { ScoreboardLabels, TitleMap, TranslateFn } from '../types';

export interface FinalStageProps {
  progressCard: ReactNode;
  finalResults: GameFinalResults | null;
  scoreboard: GameScoreboardEntry[];
  labels: ScoreboardLabels;
  titles: TitleMap;
  players: PlayerState[];
  t: TranslateFn;
}

export function FinalStage({
  progressCard,
  finalResults,
  scoreboard,
  labels,
  titles,
  players,
  t,
}: FinalStageProps) {
  const entries = finalResults?.scoreboard ?? scoreboard;
  const titleEntries = finalResults?.titles ?? [];

  return (
    <div className="space-y-4">
      {progressCard}
      <Card className="border border-emerald-500/40 bg-emerald-500/10 p-6 text-emerald-100">
        <h3 className="text-xl font-semibold">
          {t('gameFlow.finalResultsTitle')}
        </h3>
        <ScoreboardTable scoreboard={entries} title={t('gameFlow.scoreboardTitle')} labels={labels} />
        {titleEntries.length ? (
          <div className="mt-5 space-y-2">
            <h4 className="text-sm font-semibold uppercase tracking-wide text-emerald-200">
              {t('gameFlow.titlesHeading')}
            </h4>
            <ul className="space-y-1 text-sm">
              {titleEntries.map((entry, index) => {
                const label = titles[entry.type] ?? entry.type;
                const player = players.find((item) => item.id === entry.playerId);
                return (
                  <li
                    key={`${entry.type}-${entry.playerId}-${index}`}
                    className="flex items-center justify-between gap-2"
                  >
                    <span>{label}</span>
                    <span className="font-semibold text-emerald-50">
                      {player?.displayName ?? player?.nickname ?? entry.playerId}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
