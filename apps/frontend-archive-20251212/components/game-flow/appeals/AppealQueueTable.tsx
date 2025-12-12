import { useMemo, useState, useCallback } from 'react';
import type { RoundAppeal, PlayerState } from '@fairpath/shared';

import type { TranslateFn } from '../types';
import type { SortDirection } from './constants';

export interface AppealQueueTableProps {
  activeAppeal: RoundAppeal | null;
  queue: RoundAppeal[];
  players: PlayerState[];
  t: TranslateFn;
}

/**
 * Appeal queue table with sorting by time.
 * Shows position, player, stage, and creation time.
 */
export function AppealQueueTable({
  activeAppeal,
  queue,
  players,
  t,
}: AppealQueueTableProps) {
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  const resolvePlayerName = useCallback(
    (playerId: string | null | undefined) => {
      if (!playerId) return t('gameFlow.appealPanel.unknownPlayer');
      const match =
        players.find((p) => p.id === playerId) ??
        players.find((p) => p.userId === playerId);
      return match?.displayName ?? match?.nickname ?? playerId;
    },
    [players, t],
  );

  const sortedQueue = useMemo(() => {
    const sorted = [...queue].sort((a, b) => {
      const timeA = new Date(a.submittedAt ?? '').getTime();
      const timeB = new Date(b.submittedAt ?? '').getTime();
      if (Number.isNaN(timeA) || Number.isNaN(timeB)) return 0;
      return sortDirection === 'asc' ? timeA - timeB : timeB - timeA;
    });
    return sorted;
  }, [queue, sortDirection]);

  const toggleSort = () => {
    setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
  };

  const pendingCount = queue.length;

  return (
    <div className="rounded-2xl border border-slate-800/60 bg-slate-900/60 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800/60">
        <div className="flex items-center gap-2">
          <svg
            className="w-5 h-5 text-phase-appeal"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
            />
          </svg>
          <span className="text-sm font-semibold text-slate-200">
            {t('gameFlow.appealQueue.title')}
          </span>
        </div>
        {pendingCount > 0 && (
          <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-phase-appeal/20 text-phase-appeal border border-phase-appeal/30">
            {t('gameFlow.appealQueue.pendingCount', { count: pendingCount })}
          </span>
        )}
      </div>

      {/* Active appeal highlight */}
      {activeAppeal && (
        <div className="px-4 py-3 border-b border-emerald-500/20 bg-emerald-500/5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs uppercase tracking-wide text-emerald-300">
                {t('gameFlow.appealQueue.activeLabel')}
              </span>
            </div>
            <span className="text-xs text-emerald-200">
              {t(`gameFlow.appealPanel.stage.${activeAppeal.stage}`)}
            </span>
          </div>
          <p className="mt-1.5 text-sm text-slate-100">
            {resolvePlayerName(activeAppeal.playerId)}
          </p>
          {activeAppeal.reason && (
            <p className="mt-1 text-xs text-emerald-100/70 line-clamp-2">
              {activeAppeal.reason}
            </p>
          )}
        </div>
      )}

      {/* Table */}
      {pendingCount === 0 ? (
        <div className="p-6 text-center">
          <svg
            className="w-10 h-10 mx-auto text-slate-700 mb-3"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
            />
          </svg>
          <p className="text-sm text-slate-500">
            {t('gameFlow.appealQueue.empty')}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="text-xs uppercase text-slate-500 bg-slate-900/50">
              <tr>
                <th className="px-4 py-2.5 text-left w-12">#</th>
                <th className="px-4 py-2.5 text-left">
                  {t('gameFlow.columns.player')}
                </th>
                <th className="px-4 py-2.5 text-left">
                  {t('gameFlow.appealDesktop.stageColumn')}
                </th>
                <th className="px-4 py-2.5 text-right">
                  <button
                    type="button"
                    onClick={toggleSort}
                    className="flex items-center gap-1.5 ml-auto text-slate-500 hover:text-slate-300 transition-colors"
                  >
                    <span>{t('gameFlow.appealDesktop.timeColumn')}</span>
                    <svg
                      className={`w-3.5 h-3.5 transition-transform ${
                        sortDirection === 'desc' ? 'rotate-180' : ''
                      }`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 15l7-7 7 7"
                      />
                    </svg>
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {sortedQueue.map((entry, index) => {
                const position = entry.queuePosition ?? index + 1;
                const stageLabel = t(`gameFlow.appealPanel.stage.${entry.stage}`);
                const createdAt = entry.submittedAt ? new Date(entry.submittedAt) : null;
                const timeLabel =
                  createdAt && !Number.isNaN(createdAt.getTime())
                    ? createdAt.toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : '—';

                return (
                  <tr
                    key={entry.id}
                    className="hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="px-4 py-3 text-slate-400 font-medium">
                      {position}
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-slate-100">
                        {resolvePlayerName(entry.playerId)}
                      </div>
                      {entry.reason && (
                        <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">
                          {entry.reason}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full text-xs bg-slate-800/60 text-slate-300 border border-slate-700/60">
                        {stageLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-slate-400 text-xs">
                      {timeLabel}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
