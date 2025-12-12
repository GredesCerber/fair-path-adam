import { useState } from 'react';
import clsx from 'clsx';
import { Avatar } from '../ui/Avatar';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';

export interface PlayerScore {
  id: string;
  name: string;
  avatar?: string | null;
  isHost?: boolean;
  isSelf?: boolean;
  status: 'active' | 'disconnected' | 'spectator';
  scores: {
    honesty: number;
    justice: number;
    responsibility: number;
    total: number;
  };
  rank?: number;
  delta?: number; // Change from last round
}

export interface MobileScoreboardProps {
  players: PlayerScore[];
  currentPlayerId?: string;
  showVirtueBreakdown?: boolean;
  compact?: boolean;
  maxVisible?: number;
  className?: string;
}

type SortKey = 'total' | 'honesty' | 'justice' | 'responsibility';

const virtueLabels: Record<string, { label: string; icon: string; color: string }> = {
  honesty: { label: 'Честность', icon: '💎', color: 'text-blue-400' },
  justice: { label: 'Справедливость', icon: '⚖️', color: 'text-yellow-400' },
  responsibility: { label: 'Ответственность', icon: '🤝', color: 'text-green-400' },
  total: { label: 'Всего', icon: '🏆', color: 'text-primary-400' },
};

export function MobileScoreboard({
  players,
  currentPlayerId,
  showVirtueBreakdown = false,
  compact = false,
  maxVisible,
  className,
}: MobileScoreboardProps) {
  const [sortBy, setSortBy] = useState<SortKey>('total');
  const [expanded, setExpanded] = useState(false);

  // Sort players
  const sortedPlayers = [...players].sort((a, b) => {
    if (sortBy === 'total') {
      return b.scores.total - a.scores.total;
    }
    return b.scores[sortBy] - a.scores[sortBy];
  });

  // Apply visibility limit
  const visiblePlayers = maxVisible && !expanded
    ? sortedPlayers.slice(0, maxVisible)
    : sortedPlayers;

  const hiddenCount = maxVisible ? Math.max(0, players.length - maxVisible) : 0;

  if (compact) {
    return (
      <CompactScoreboard
        players={sortedPlayers}
        currentPlayerId={currentPlayerId}
        className={className}
      />
    );
  }

  return (
    <Card variant="elevated" padding="none" className={clsx('overflow-hidden', className)}>
      {/* Header with sort options */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 bg-surface-muted/50">
        <h3 className="text-sm font-semibold text-ink-base">Таблица лидеров</h3>
        
        {showVirtueBreakdown && (
          <div className="flex gap-1">
            {(['total', 'honesty', 'justice', 'responsibility'] as SortKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setSortBy(key)}
                className={clsx(
                  'px-2 py-1 rounded text-xs transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
                  sortBy === key
                    ? 'bg-primary-500/20 text-primary-400'
                    : 'text-ink-muted hover:text-ink-base hover:bg-surface-muted'
                )}
                aria-label={`Сортировать по ${virtueLabels[key].label}`}
              >
                {virtueLabels[key].icon}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Player list */}
      <ul className="divide-y divide-white/5">
        {visiblePlayers.map((player, index) => (
          <ScoreRow
            key={player.id}
            player={player}
            rank={index + 1}
            isSelf={player.id === currentPlayerId}
            showVirtues={showVirtueBreakdown}
            sortBy={sortBy}
          />
        ))}
      </ul>

      {/* Expand button */}
      {hiddenCount > 0 && !expanded && (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className={clsx(
            'w-full py-3 text-sm text-ink-muted hover:text-ink-base',
            'border-t border-white/5 bg-surface-muted/30',
            'transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500'
          )}
        >
          Показать ещё {hiddenCount}
        </button>
      )}
    </Card>
  );
}

// Individual score row
interface ScoreRowProps {
  player: PlayerScore;
  rank: number;
  isSelf?: boolean;
  showVirtues?: boolean;
  sortBy: SortKey;
}

function ScoreRow({ player, rank, isSelf, showVirtues, sortBy }: ScoreRowProps) {
  const rankColors = {
    1: 'text-yellow-400',
    2: 'text-gray-300',
    3: 'text-amber-600',
  };

  return (
    <li
      className={clsx(
        'flex items-center gap-3 px-4 py-3',
        'transition-colors',
        isSelf && 'bg-primary-500/5 border-l-2 border-primary-500'
      )}
    >
      {/* Rank */}
      <span
        className={clsx(
          'w-6 text-center font-bold text-sm',
          rankColors[rank as keyof typeof rankColors] || 'text-ink-subtle'
        )}
      >
        {rank <= 3 ? ['🥇', '🥈', '🥉'][rank - 1] : rank}
      </span>

      {/* Avatar */}
      <Avatar
        name={player.name}
        src={player.avatar}
        size="sm"
        status={player.status === 'active' ? 'online' : 'offline'}
      />

      {/* Name + badges */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className={clsx('font-medium truncate', isSelf && 'text-primary-400')}>
            {player.name}
          </span>
          {player.isHost && (
            <Badge variant="warning" size="sm">👑</Badge>
          )}
        </div>
        
        {/* Virtue breakdown (small screens) */}
        {showVirtues && (
          <div className="flex gap-2 mt-1 text-xs text-ink-muted">
            <span>💎 {player.scores.honesty.toFixed(1)}</span>
            <span>⚖️ {player.scores.justice.toFixed(1)}</span>
            <span>🤝 {player.scores.responsibility.toFixed(1)}</span>
          </div>
        )}
      </div>

      {/* Score */}
      <div className="flex items-center gap-2">
        {/* Delta indicator */}
        {player.delta !== undefined && player.delta !== 0 && (
          <span
            className={clsx(
              'text-xs font-medium',
              player.delta > 0 ? 'text-success-400' : 'text-error-400'
            )}
          >
            {player.delta > 0 ? '+' : ''}{player.delta.toFixed(1)}
          </span>
        )}
        
        {/* Main score */}
        <span
          className={clsx(
            'font-bold text-lg tabular-nums',
            virtueLabels[sortBy].color
          )}
        >
          {(sortBy === 'total' ? player.scores.total : player.scores[sortBy]).toFixed(1)}
        </span>
      </div>
    </li>
  );
}

// Compact horizontal scoreboard
interface CompactScoreboardProps {
  players: PlayerScore[];
  currentPlayerId?: string;
  className?: string;
}

function CompactScoreboard({ players, currentPlayerId, className }: CompactScoreboardProps) {
  const topPlayers = players.slice(0, 5);

  return (
    <div className={clsx('flex items-center gap-1 overflow-x-auto pb-1 scrollbar-thin', className)}>
      {topPlayers.map((player, index) => (
        <div
          key={player.id}
          className={clsx(
            'flex items-center gap-1.5 px-2 py-1.5 rounded-lg flex-shrink-0',
            'bg-surface-elevated border border-white/5',
            player.id === currentPlayerId && 'ring-1 ring-primary-500/50'
          )}
        >
          <span className="text-xs">
            {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}.`}
          </span>
          <Avatar name={player.name} src={player.avatar} size="xs" />
          <span className="text-xs font-medium text-ink-base max-w-[60px] truncate">
            {player.name}
          </span>
          <span className="text-xs font-bold text-primary-400 tabular-nums">
            {player.scores.total.toFixed(1)}
          </span>
        </div>
      ))}
    </div>
  );
}

export default MobileScoreboard;
