import { useMemo, useState, useCallback } from 'react';
import type { RoundAppeal, PlayerState } from '@fairpath/shared';

import type { TranslateFn } from '../types';
import type { SortDirection } from './constants';
import { VIRTUE_COLORS } from './constants';

export interface AppealHistoryTableProps {
  history: RoundAppeal[];
  players: PlayerState[];
  t: TranslateFn;
}

/**
 * Appeal history table with sorting by resolution time.
 * Shows resolved appeals with final scores and notes.
 */
export function AppealHistoryTable({
  history,
  players,
  t,
}: AppealHistoryTableProps) {
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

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

  const sortedHistory = useMemo(() => {
    const sorted = [...history].sort((a, b) => {
      const timeA = new Date(a.resolvedAt ?? a.submittedAt ?? '').getTime();
      const timeB = new Date(b.resolvedAt ?? b.submittedAt ?? '').getTime();
      if (Number.isNaN(timeA) || Number.isNaN(timeB)) return 0;
      return sortDirection === 'asc' ? timeA - timeB : timeB - timeA;
    });
    return sorted;
  }, [history, sortDirection]);

  const toggleSort = () => {
    setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
  };

  if (history.length === 0) {
    return null;
  }

  const getStatusStyle = (status: RoundAppeal['status']) => {
    switch (status) {
      case 'RESOLVED':
        return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';
      case 'REJECTED':
        return 'bg-rose-500/20 text-rose-300 border-rose-500/30';
      default:
        return 'bg-slate-700/50 text-slate-300 border-slate-600/50';
    }
  };

  return (
    <div className="rounded-2xl border border-slate-800/60 bg-slate-900/60 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800/60">
        <div className="flex items-center gap-2">
          <svg
            className="w-5 h-5 text-slate-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <span className="text-sm font-semibold text-slate-200">
            {t('gameFlow.appealHistory.title')}
          </span>
        </div>
        <span className="text-xs text-slate-500">
          {history.length} {history.length === 1 ? t('gameFlow.appealDesktop.historyItemSingular') : t('gameFlow.appealDesktop.historyItemPlural')}
        </span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="text-xs uppercase text-slate-500 bg-slate-900/50">
            <tr>
              <th className="px-4 py-2.5 text-left">
                {t('gameFlow.columns.player')}
              </th>
              <th className="px-4 py-2.5 text-left">
                {t('gameFlow.appealDesktop.statusColumn')}
              </th>
              <th className="px-4 py-2.5 text-center">
                <span title={t('gameFlow.columns.honesty')}>
                  {VIRTUE_COLORS.honesty.icon}
                </span>
              </th>
              <th className="px-4 py-2.5 text-center">
                <span title={t('gameFlow.columns.justice')}>
                  {VIRTUE_COLORS.justice.icon}
                </span>
              </th>
              <th className="px-4 py-2.5 text-center">
                <span title={t('gameFlow.columns.responsibility')}>
                  {VIRTUE_COLORS.responsibility.icon}
                </span>
              </th>
              <th className="px-4 py-2.5 text-right">
                <button
                  type="button"
                  onClick={toggleSort}
                  className="flex items-center gap-1.5 ml-auto text-slate-500 hover:text-slate-300 transition-colors"
                >
                  <span>{t('gameFlow.appealDesktop.resolvedColumn')}</span>
                  <svg
                    className={`w-3.5 h-3.5 transition-transform ${
                      sortDirection === 'asc' ? 'rotate-180' : ''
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
            {sortedHistory.map((item) => {
              const statusLabel = t(`gameFlow.appealPanel.status.${item.status}`);
              const resolvedBy =
                item.resolvedByDisplayName ?? resolvePlayerName(item.resolvedBy);
              const resolvedAt = item.resolvedAt ? new Date(item.resolvedAt) : null;
              const resolvedAtLabel =
                resolvedAt && !Number.isNaN(resolvedAt.getTime())
                  ? resolvedAt.toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : '—';

              const formatMetric = (value: number | null | undefined) =>
                typeof value === 'number' && Number.isFinite(value)
                  ? value.toFixed(1)
                  : '—';

              return (
                <tr
                  key={`${item.id}-${item.status}`}
                  className="hover:bg-slate-800/30 transition-colors"
                >
                  <td className="px-4 py-3">
                    <div className="text-slate-100">
                      {resolvePlayerName(item.playerId)}
                    </div>
                    {item.reason && (
                      <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">
                        {item.reason}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-full text-xs border ${getStatusStyle(item.status)}`}
                    >
                      {statusLabel}
                    </span>
                    {resolvedBy && (
                      <p className="mt-1 text-xs text-slate-500">
                        {t('gameFlow.appealHistory.resolvedBy', { name: resolvedBy })}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={VIRTUE_COLORS.honesty.text}>
                      {formatMetric(item.finalHonesty)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={VIRTUE_COLORS.justice.text}>
                      {formatMetric(item.finalJustice)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={VIRTUE_COLORS.responsibility.text}>
                      {formatMetric(item.finalResponsibility)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-slate-400 text-xs">
                    {resolvedAtLabel}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Notes section for expanded view */}
      {sortedHistory.some((item) => item.resolutionNotes) && (
        <div className="px-4 py-3 border-t border-slate-800/60 bg-slate-900/30">
          <p className="text-xs text-slate-500 uppercase tracking-wide mb-2">
            {t('gameFlow.appealPanel.resolutionNotesHeading')}
          </p>
          <div className="space-y-2">
            {sortedHistory
              .filter((item) => item.resolutionNotes)
              .slice(0, 3)
              .map((item) => (
                <div
                  key={item.id}
                  className="p-2 rounded-lg bg-slate-800/40 text-xs text-slate-300"
                >
                  <span className="text-slate-500">{resolvePlayerName(item.playerId)}:</span>{' '}
                  {item.resolutionNotes}
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
