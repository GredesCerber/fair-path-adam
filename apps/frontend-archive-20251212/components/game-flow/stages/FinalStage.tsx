import type { GameFinalResults, GameScoreboardEntry, PlayerState } from '@fairpath/shared';
import { Button, Card } from '@fairpath/ui';

import { ScoreboardTable } from '../ScoreboardTable';
import type {
  ActionStatus,
  ScoreboardLabels,
  TitleMap,
  TranslateFn,
} from '../types';

export interface FinalStageProps {
  finalResults: GameFinalResults | null;
  scoreboard: GameScoreboardEntry[];
  labels: ScoreboardLabels;
  titles: TitleMap;
  players: PlayerState[];
  t: TranslateFn;
  isHost: boolean;
  onFinalize?: () => void;
  finalizeStatus?: ActionStatus;
  statsCommittedAt?: string | null;
}

function formatCommittedAt(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }
  const timestamp = new Date(value);
  if (Number.isNaN(timestamp.getTime())) {
    return null;
  }
  return timestamp.toLocaleString();
}

export function FinalStage({
  finalResults,
  scoreboard,
  labels,
  titles,
  players,
  t,
  isHost,
  onFinalize,
  finalizeStatus,
  statsCommittedAt,
}: FinalStageProps) {
  const entries = finalResults?.scoreboard ?? scoreboard;
  const titleEntries = finalResults?.titles ?? [];
  const formattedCommittedAt = formatCommittedAt(statsCommittedAt);
  const safeFinalizeStatus: ActionStatus = finalizeStatus ?? {
    isPending: false,
    error: null,
  };
  const statusLabel = statsCommittedAt
    ? t('gameFlow.finalStage.committedMessage', {
        time: formattedCommittedAt ?? '--:--',
      })
    : isHost
      ? t('gameFlow.finalStage.hostPending')
      : t('gameFlow.finalStage.audiencePending');
  const hintLabel = statsCommittedAt
    ? t('gameFlow.finalStage.committedHint')
    : t('gameFlow.finalStage.pendingHint');
  const canFinalize = Boolean(onFinalize) && !statsCommittedAt;
  const buttonLabel = safeFinalizeStatus.isPending
    ? t('gameFlow.finalStage.finalizing')
    : t('gameFlow.finalStage.finalizeButton');
  return (
    <div className="space-y-4">
      <Card className="border border-slate-800/70 bg-slate-900/60 p-4 text-slate-200">
        <ScoreboardTable scoreboard={entries} title={t('gameFlow.scoreboardTitle')} labels={labels} />
      </Card>

      {titleEntries.length ? (
        <Card className="border border-slate-800/60 bg-slate-900/70 p-4 text-slate-200">
          <h4 className="text-sm font-semibold uppercase tracking-wide text-slate-200">
            {t('gameFlow.titlesHeading')}
          </h4>
          <ul className="mt-3 space-y-2 text-sm">
            {titleEntries.map((entry, index) => {
              const label = titles[entry.type] ?? entry.type;
              const player = players.find((item) => item.id === entry.playerId);
              return (
                <li
                  key={`${entry.type}-${entry.playerId}-${index}`}
                  className="flex items-center justify-between gap-2"
                >
                  <span>{label}</span>
                  <span className="font-semibold text-slate-100">
                    {player?.displayName ?? player?.nickname ?? entry.playerId}
                  </span>
                </li>
              );
            })}
          </ul>
        </Card>
      ) : null}

      <Card className="border border-slate-800/60 bg-slate-900/70 p-4 text-slate-200">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-100">{statusLabel}</p>
            <p className="text-xs text-slate-400">{hintLabel}</p>
          </div>
          {canFinalize && onFinalize ? (
            <Button
              onClick={onFinalize}
              disabled={safeFinalizeStatus.isPending}
            >
              {buttonLabel}
            </Button>
          ) : null}
        </div>
        {safeFinalizeStatus.error ? (
          <p className="mt-2 text-sm text-rose-300">
            {safeFinalizeStatus.error}
          </p>
        ) : null}
      </Card>
    </div>
  );
}
