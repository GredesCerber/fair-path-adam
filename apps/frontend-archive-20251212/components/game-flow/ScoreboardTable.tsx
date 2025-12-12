import type { KeyboardEvent } from 'react';
import clsx from 'clsx';
import type { GameScoreboardEntry } from '@fairpath/shared';
import { Card } from '@fairpath/ui';

import type { ScoreboardLabels } from './types';

export interface ScoreboardTableProps {
  scoreboard: GameScoreboardEntry[];
  title: string;
  labels: ScoreboardLabels;
  onSelectPlayer?: (playerId: string) => void;
  selectedPlayerId?: string | null;
}

const formatScore = (value: number | null | undefined) => {
  const resolved = typeof value === 'number' && Number.isFinite(value) ? value : 0;
  return resolved.toFixed(1);
};

export function ScoreboardTable({
  scoreboard,
  title,
  labels,
  onSelectPlayer,
  selectedPlayerId,
}: ScoreboardTableProps) {
  if (!scoreboard || scoreboard.length === 0) {
    return null;
  }

  const isInteractive = typeof onSelectPlayer === 'function';

  const handleRowKeyDown = (playerId: string) => (
    event: KeyboardEvent<HTMLTableRowElement>,
  ) => {
    if (!isInteractive) {
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelectPlayer?.(playerId);
    }
  };

  return (
    <Card className="bg-slate-900/60 border border-slate-700/60 text-slate-200">
      <div className="mb-3 flex items-center justify-between">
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
              <th className="px-3 py-2 text-right">{labels.honesty}</th>
              <th className="px-3 py-2 text-right">{labels.justice}</th>
              <th className="px-3 py-2 text-right">{labels.responsibility}</th>
            </tr>
          </thead>
          <tbody>
            {scoreboard.map((entry) => {
              const isSelected = selectedPlayerId === entry.playerId;

              return (
                <tr
                  key={entry.playerId}
                  className={clsx(
                    'border-t border-slate-800/70 transition-colors',
                    isInteractive &&
                      'cursor-pointer hover:bg-slate-800/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900',
                    isSelected && 'bg-slate-800/70',
                  )}
                  onClick={isInteractive ? () => onSelectPlayer?.(entry.playerId) : undefined}
                  onKeyDown={handleRowKeyDown(entry.playerId)}
                  role={isInteractive ? 'button' : undefined}
                  tabIndex={isInteractive ? 0 : undefined}
                  aria-pressed={isInteractive ? isSelected : undefined}
                >
                  <td className="px-3 py-2">
                    <div className="font-medium text-slate-100">
                      {entry.displayName ?? entry.playerId}
                    </div>
                  </td>
                  <td className="px-3 py-2 text-right font-semibold text-emerald-300">
                    {formatScore(entry.totalPoints)}
                  </td>
                  <td className="px-3 py-2 text-right text-emerald-200">
                    {formatScore(entry.honestyTotal)}
                  </td>
                  <td className="px-3 py-2 text-right text-sky-300">
                    {formatScore(entry.justiceTotal)}
                  </td>
                  <td className="px-3 py-2 text-right text-amber-300">
                    {formatScore(entry.responsibilityTotal)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
