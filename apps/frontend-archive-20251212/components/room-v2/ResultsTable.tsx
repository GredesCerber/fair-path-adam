import { useState, useCallback, useMemo } from 'react';
import clsx from 'clsx';
import { Card } from '@fairpath/ui';
import type { PlayerState } from '@fairpath/shared';

import { roomMutedText, roomSubtleText, roomSurfaces } from './styles';

export interface ResultScore {
  playerId: string;
  answerId: string;
  cardId: string;
  cardTitle?: string;
  answerText?: string;
  honesty: number;
  justice: number;
  responsibility: number;
  total: number;
  appealStatus?: 'none' | 'queued' | 'active' | 'resolved' | 'rejected';
  appealPosition?: number;
}

export interface ResultsTableProps {
  /** Score data */
  scores: ResultScore[];
  /** Player data for name resolution */
  players: PlayerState[];
  /** Current user ID for highlighting */
  selfId?: string | null;
  /** Round number */
  roundNumber: number;
  /** Column labels */
  labels?: {
    player?: string;
    card?: string;
    honesty?: string;
    justice?: string;
    responsibility?: string;
    total?: string;
    appeal?: string;
    you?: string;
  };
  /** Empty state label */
  emptyLabel?: string;
  /** Appeal button handler */
  onAppeal?: (answerId: string, playerId: string) => void;
  /** Appeal button disabled state */
  appealDisabled?: boolean;
  /** Appeal button label */
  appealLabel?: string;
  /** Appeal status labels */
  appealStatusLabels?: {
    none?: string;
    queued?: string;
    active?: string;
    resolved?: string;
    rejected?: string;
  };
}

type SortField = 'player' | 'honesty' | 'justice' | 'responsibility' | 'total';
type SortDirection = 'asc' | 'desc';

/**
 * ResultsTable displays round scores in a dashboard-style table.
 */
export function ResultsTable({
  scores,
  players,
  selfId,
  roundNumber,
  labels = {},
  emptyLabel = 'Результатов пока нет',
  onAppeal,
  appealDisabled = false,
  appealLabel = 'Апелляция',
  appealStatusLabels = {},
}: ResultsTableProps) {
  const {
    player: playerLabel = 'Игрок',
    card: cardLabel = 'Карточка',
    honesty: honestyLabel = '🪞 Честность',
    justice: justiceLabel = '⚖ Справедливость',
    responsibility: responsibilityLabel = '🤝 Ответственность',
    total: totalLabel = 'Итого',
    appeal: appealColumnLabel = 'Апелляция',
    you: youLabel = 'Вы',
  } = labels;

  const {
    none: noneStatus = '—',
    queued: queuedStatus = 'В очереди',
    active: activeStatus = 'Активна',
    resolved: resolvedStatus = 'Решена',
    rejected: rejectedStatus = 'Отклонена',
  } = appealStatusLabels;

  const [sortField, setSortField] = useState<SortField>('total');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const resolvePlayerName = useCallback(
    (playerId: string) => {
      const player = players.find((p) => p.id === playerId || p.userId === playerId);
      return player?.displayName ?? player?.nickname ?? playerId.slice(0, 8);
    },
    [players],
  );

  const sortedScores = useMemo(() => {
    return [...scores].sort((a, b) => {
      let aVal: string | number;
      let bVal: string | number;

      switch (sortField) {
        case 'player':
          aVal = resolvePlayerName(a.playerId);
          bVal = resolvePlayerName(b.playerId);
          break;
        case 'honesty':
          aVal = a.honesty;
          bVal = b.honesty;
          break;
        case 'justice':
          aVal = a.justice;
          bVal = b.justice;
          break;
        case 'responsibility':
          aVal = a.responsibility;
          bVal = b.responsibility;
          break;
        case 'total':
        default:
          aVal = a.total;
          bVal = b.total;
          break;
      }

      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortDirection === 'asc'
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal);
      }

      return sortDirection === 'asc'
        ? (aVal as number) - (bVal as number)
        : (bVal as number) - (aVal as number);
    });
  }, [scores, sortField, sortDirection, resolvePlayerName]);

  const handleSort = useCallback((field: SortField) => {
    setSortField((prev) => {
      if (prev === field) {
        setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'));
        return prev;
      }
      setSortDirection('desc');
      return field;
    });
  }, []);

  const getAppealStatusDisplay = (status: ResultScore['appealStatus'], position?: number) => {
    switch (status) {
      case 'queued':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-amber-500/10 text-amber-300 border border-amber-500/30">
            {position ? `#${position} ` : ''}{queuedStatus}
          </span>
        );
      case 'active':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            {activeStatus}
          </span>
        );
      case 'resolved':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-sky-500/10 text-sky-300 border border-sky-500/30">
            {resolvedStatus}
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-rose-500/10 text-rose-300 border border-rose-500/30">
            {rejectedStatus}
          </span>
        );
      default:
        return <span className={clsx('text-xs', roomSubtleText)}>{noneStatus}</span>;
    }
  };

  const SortIcon = ({ field }: { field: SortField }) => (
    <svg
      className={`w-3.5 h-3.5 transition-transform ${
        sortField === field
          ? sortDirection === 'desc'
            ? 'rotate-180 text-emerald-400'
            : 'text-emerald-400'
          : roomSubtleText
      }`}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
    </svg>
  );

  if (scores.length === 0) {
    return (
      <Card className={clsx(roomSurfaces.primary, 'text-center')}>
        <div className="space-y-3 p-6">
          <svg className="mx-auto h-10 w-10 text-slate-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          <p className={clsx('text-sm', roomSubtleText)}>{emptyLabel}</p>
        </div>
      </Card>
    );
  }

  return (
    <Card className={clsx(roomSurfaces.primary, 'overflow-hidden')}>
      {/* Header */}
      <div className="border-b border-slate-800/60 bg-slate-950/60 px-6 py-4">
        <div className="flex items-center gap-2">
          <svg className="h-5 w-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          <span className="text-sm font-semibold text-slate-200">
            Результаты раунда {roundNumber}
          </span>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className={clsx('bg-slate-950/50 text-xs uppercase', roomSubtleText)}>
            <tr>
              <th className="px-4 py-2.5 text-left">
                <button
                  type="button"
                  onClick={() => handleSort('player')}
                  className="flex items-center gap-1.5 transition-colors hover:text-slate-200"
                >
                  <span>{playerLabel}</span>
                  <SortIcon field="player" />
                </button>
              </th>
              <th className="px-4 py-2.5 text-left hidden md:table-cell">{cardLabel}</th>
              <th className="px-4 py-2.5 text-right">
                <button
                  type="button"
                  onClick={() => handleSort('honesty')}
                  className="ml-auto flex items-center gap-1.5 transition-colors hover:text-slate-200"
                >
                  <span>{honestyLabel}</span>
                  <SortIcon field="honesty" />
                </button>
              </th>
              <th className="px-4 py-2.5 text-right hidden sm:table-cell">
                <button
                  type="button"
                  onClick={() => handleSort('justice')}
                  className="ml-auto flex items-center gap-1.5 transition-colors hover:text-slate-200"
                >
                  <span>{justiceLabel}</span>
                  <SortIcon field="justice" />
                </button>
              </th>
              <th className="px-4 py-2.5 text-right hidden sm:table-cell">
                <button
                  type="button"
                  onClick={() => handleSort('responsibility')}
                  className="ml-auto flex items-center gap-1.5 transition-colors hover:text-slate-200"
                >
                  <span>{responsibilityLabel}</span>
                  <SortIcon field="responsibility" />
                </button>
              </th>
              <th className="px-4 py-2.5 text-right">
                <button
                  type="button"
                  onClick={() => handleSort('total')}
                  className="ml-auto flex items-center gap-1.5 transition-colors hover:text-slate-200"
                >
                  <span>{totalLabel}</span>
                  <SortIcon field="total" />
                </button>
              </th>
              {onAppeal && <th className="px-4 py-2.5 text-center">{appealColumnLabel}</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {sortedScores.map((score, index) => {
              const isSelf = score.playerId === selfId;
              const playerName = resolvePlayerName(score.playerId);
              const canAppeal = isSelf && !score.appealStatus && onAppeal && !appealDisabled;

              return (
                <tr
                  key={score.answerId}
                  className={`transition-colors ${
                    isSelf
                      ? 'bg-emerald-500/5 hover:bg-emerald-500/10'
                      : 'hover:bg-slate-900/40'
                  }`}
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className={clsx('w-4 text-xs', roomSubtleText)}>{index + 1}.</span>
                      <span className={`font-medium ${isSelf ? 'text-emerald-300' : 'text-slate-100'}`}>
                        {playerName}
                      </span>
                      {isSelf && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-500/20 text-emerald-300">
                          {youLabel}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="hidden px-4 py-3 md:table-cell">
                    <span className={clsx('line-clamp-1 text-xs', roomMutedText)}>
                      {score.cardTitle ?? '—'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className="text-emerald-300">{score.honesty.toFixed(1)}</span>
                  </td>
                  <td className="px-4 py-3 text-right hidden sm:table-cell">
                    <span className="text-sky-300">{score.justice.toFixed(1)}</span>
                  </td>
                  <td className="px-4 py-3 text-right hidden sm:table-cell">
                    <span className="text-amber-300">{score.responsibility.toFixed(1)}</span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className="font-semibold text-slate-100">{score.total.toFixed(1)}</span>
                  </td>
                  {onAppeal && (
                    <td className="px-4 py-3 text-center">
                      {canAppeal ? (
                        <button
                          type="button"
                          onClick={() => onAppeal(score.answerId, score.playerId)}
                          disabled={appealDisabled}
                          className="px-2.5 py-1 rounded-lg text-xs font-medium bg-phase-appeal/10 text-phase-appeal border border-phase-appeal/30 hover:bg-phase-appeal/20 transition-colors disabled:opacity-50"
                        >
                          {appealLabel}
                        </button>
                      ) : (
                        getAppealStatusDisplay(score.appealStatus, score.appealPosition)
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
