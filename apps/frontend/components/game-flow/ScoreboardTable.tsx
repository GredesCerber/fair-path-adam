import type { GameScoreboardEntry } from '@fairpath/shared';
import { Card } from '@fairpath/ui';

import type { ScoreboardLabels } from './types';

export interface ScoreboardTableProps {
  scoreboard: GameScoreboardEntry[];
  title: string;
  labels: ScoreboardLabels;
}

const formatScore = (value: number | null | undefined) => {
  const resolved = typeof value === 'number' && Number.isFinite(value) ? value : 0;
  return resolved.toFixed(1);
};

export function ScoreboardTable({ scoreboard, title, labels }: ScoreboardTableProps) {
  if (!scoreboard || scoreboard.length === 0) {
    return null;
  }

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
            {scoreboard.map((entry) => (
              <tr key={entry.playerId} className="border-t border-slate-800/70">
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
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
