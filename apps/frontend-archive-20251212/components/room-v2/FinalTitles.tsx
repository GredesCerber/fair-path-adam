import { useMemo } from 'react';
import { Button, Card } from '@fairpath/ui';
import type { PlayerState } from '@fairpath/shared';

export interface FinalTitle {
  id: string;
  titleKey: string;
  titleLabel: string;
  playerId: string;
  value?: number;
  icon?: string;
  color?: 'emerald' | 'sky' | 'amber' | 'rose' | 'violet';
}

export interface FinalScore {
  playerId: string;
  honesty: number;
  justice: number;
  responsibility: number;
  total: number;
  rank?: number;
}

export interface FinalTitlesProps {
  /** Title awards */
  titles: FinalTitle[];
  /** Final scoreboard */
  scoreboard: FinalScore[];
  /** Player data for name resolution */
  players: PlayerState[];
  /** Current user ID for highlighting */
  selfId?: string | null;
  /** Labels */
  labels?: {
    titlesHeading?: string;
    scoreboardHeading?: string;
    honestyLabel?: string;
    justiceLabel?: string;
    responsibilityLabel?: string;
    totalLabel?: string;
    rankLabel?: string;
    restartLabel?: string;
    lobbyLabel?: string;
    congratsLabel?: string;
    pointsLabel?: string;
    selfLabel?: string;
    playerLabel?: string;
  };
  /** Restart handler */
  onRestart?: () => void;
  /** Return to lobby handler */
  onLobby?: () => void;
  /** Action buttons disabled */
  actionsDisabled?: boolean;
}

const colorClasses = {
  emerald: {
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/30',
    text: 'text-emerald-300',
    glow: 'shadow-emerald-500/20',
  },
  sky: {
    bg: 'bg-sky-500/10',
    border: 'border-sky-500/30',
    text: 'text-sky-300',
    glow: 'shadow-sky-500/20',
  },
  amber: {
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/30',
    text: 'text-amber-300',
    glow: 'shadow-amber-500/20',
  },
  rose: {
    bg: 'bg-rose-500/10',
    border: 'border-rose-500/30',
    text: 'text-rose-300',
    glow: 'shadow-rose-500/20',
  },
  violet: {
    bg: 'bg-violet-500/10',
    border: 'border-violet-500/30',
    text: 'text-violet-300',
    glow: 'shadow-violet-500/20',
  },
};

/**
 * TitleCard displays an individual title award.
 */
function TitleCard({
  title,
  playerName,
  isSelf,
  pointsLabel,
  selfLabel,
}: {
  title: FinalTitle;
  playerName: string;
  isSelf: boolean;
  pointsLabel: string;
  selfLabel: string;
}) {
  const color = title.color ?? 'emerald';
  const classes = colorClasses[color];

  return (
    <div
      className={`rounded-2xl border p-4 text-center transition-transform hover:scale-105 ${classes.bg} ${classes.border} ${isSelf ? `shadow-lg ${classes.glow}` : ''}`}
    >
      {/* Icon */}
      <div className="text-4xl mb-2">{title.icon ?? '🏆'}</div>

      {/* Title */}
      <h4 className={`text-sm font-semibold ${classes.text}`}>{title.titleLabel}</h4>

      {/* Player name */}
      <p className="text-lg font-bold text-slate-100 mt-1">{playerName}</p>

      {/* Value if present */}
      {title.value !== undefined && (
        <p className="text-xs text-slate-400 mt-1">
          {title.value.toFixed(1)} {pointsLabel}
        </p>
      )}

      {/* Self indicator */}
      {isSelf && (
        <span className="inline-block mt-2 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
          {selfLabel}
        </span>
      )}
    </div>
  );
}

/**
 * FinalTitles displays game end results with titles and scoreboard.
 */
export function FinalTitles({
  titles,
  scoreboard,
  players,
  selfId,
  labels = {},
  onRestart,
  onLobby,
  actionsDisabled = false,
}: FinalTitlesProps) {
  const {
    titlesHeading = 'Титулы',
    scoreboardHeading = 'Финальная таблица',
    honestyLabel = '🪞',
    justiceLabel = '⚖',
    responsibilityLabel = '🤝',
    totalLabel = 'Итого',
    rankLabel = '#',
    restartLabel = 'Новая игра',
    lobbyLabel = 'В лобби',
    congratsLabel = 'Поздравляем с завершением игры!',
    pointsLabel = 'очков',
    selfLabel = 'Это вы!',
    playerLabel = 'Игрок',
  } = labels;

  const resolvePlayerName = useMemo(
    () => (playerId: string) => {
      const player = players.find((p) => p.id === playerId || p.userId === playerId);
      return player?.displayName ?? player?.nickname ?? playerId.slice(0, 8);
    },
    [players],
  );

  const sortedScoreboard = useMemo(() => {
    return [...scoreboard].sort((a, b) => b.total - a.total).map((score, index) => ({
      ...score,
      rank: index + 1,
    }));
  }, [scoreboard]);

  return (
    <div className="space-y-6">
      {/* Congratulations banner */}
      <Card className="border border-emerald-500/30 bg-gradient-to-r from-emerald-500/10 via-sky-500/10 to-amber-500/10">
        <div className="p-6 text-center">
          <div className="text-5xl mb-3">🎉</div>
          <h2 className="text-2xl font-bold text-slate-100">{congratsLabel}</h2>
        </div>
      </Card>

      {/* Titles section */}
      {titles.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-slate-200 flex items-center gap-2">
            <span>🏆</span>
            <span>{titlesHeading}</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {titles.map((title) => (
              <TitleCard
                key={title.id}
                title={title}
                playerName={resolvePlayerName(title.playerId)}
                isSelf={title.playerId === selfId}
                pointsLabel={pointsLabel}
                selfLabel={selfLabel}
              />
            ))}
          </div>
        </div>
      )}

      {/* Scoreboard section */}
      <Card className="border border-slate-800/60 bg-slate-900/70 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-800/60 bg-slate-900/50">
          <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
            <svg className="w-5 h-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            <span>{scoreboardHeading}</span>
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="text-xs uppercase text-slate-500 bg-slate-900/50">
              <tr>
                <th className="px-4 py-2.5 text-left w-12">{rankLabel}</th>
                <th className="px-4 py-2.5 text-left">{playerLabel}</th>
                <th className="px-4 py-2.5 text-right">{honestyLabel}</th>
                <th className="px-4 py-2.5 text-right">{justiceLabel}</th>
                <th className="px-4 py-2.5 text-right">{responsibilityLabel}</th>
                <th className="px-4 py-2.5 text-right">{totalLabel}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {sortedScoreboard.map((score) => {
                const isSelf = score.playerId === selfId;
                const playerName = resolvePlayerName(score.playerId);

                return (
                  <tr
                    key={score.playerId}
                    className={`transition-colors ${
                      isSelf
                        ? 'bg-emerald-500/5 hover:bg-emerald-500/10'
                        : 'hover:bg-slate-800/30'
                    }`}
                  >
                    <td className="px-4 py-3">
                      {score.rank === 1 ? (
                        <span className="text-lg">🥇</span>
                      ) : score.rank === 2 ? (
                        <span className="text-lg">🥈</span>
                      ) : score.rank === 3 ? (
                        <span className="text-lg">🥉</span>
                      ) : (
                        <span className="text-slate-500">{score.rank}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className={`font-medium ${isSelf ? 'text-emerald-300' : 'text-slate-100'}`}>
                          {playerName}
                        </span>
                        {isSelf && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-500/20 text-emerald-300">
                            {selfLabel}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="text-emerald-300">{score.honesty.toFixed(1)}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="text-sky-300">{score.justice.toFixed(1)}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="text-amber-300">{score.responsibility.toFixed(1)}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="font-bold text-slate-100">{score.total.toFixed(1)}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Action buttons */}
      {(onRestart || onLobby) && (
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          {onRestart && (
            <Button
              onClick={onRestart}
              disabled={actionsDisabled}
              className="h-11"
            >
              <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              {restartLabel}
            </Button>
          )}
          {onLobby && (
            <Button
              variant="secondary"
              onClick={onLobby}
              disabled={actionsDisabled}
              className="h-11"
            >
              <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
              {lobbyLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
