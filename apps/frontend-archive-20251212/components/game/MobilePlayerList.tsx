import { type ReactNode } from 'react';
import clsx from 'clsx';
import { Avatar } from '../ui/Avatar';
import { Badge } from '../ui/Badge';

export interface PlayerInfo {
  id: string;
  name: string;
  avatar?: string | null;
  status: 'active' | 'disconnected' | 'waiting' | 'ready' | 'spectator';
  isHost?: boolean;
  isSelf?: boolean;
  score?: number;
  hasSubmitted?: boolean;
}

export interface MobilePlayerListProps {
  players: PlayerInfo[];
  maxVisible?: number;
  onPlayerClick?: (player: PlayerInfo) => void;
  className?: string;
}

const statusColors = {
  active: 'online' as const,
  ready: 'online' as const,
  waiting: 'away' as const,
  disconnected: 'offline' as const,
  spectator: 'busy' as const,
};

export function MobilePlayerList({
  players,
  maxVisible = 5,
  onPlayerClick,
  className,
}: MobilePlayerListProps) {
  const visiblePlayers = players.slice(0, maxVisible);
  const hiddenCount = Math.max(0, players.length - maxVisible);

  return (
    <div className={clsx('flex items-center', className)}>
      {/* Avatar stack */}
      <div className="flex -space-x-2">
        {visiblePlayers.map((player, index) => (
          <button
            key={player.id}
            type="button"
            onClick={() => onPlayerClick?.(player)}
            className={clsx(
              'relative rounded-full ring-2 ring-surface-base transition-transform',
              'hover:scale-110 hover:z-10',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
              player.isSelf && 'ring-primary-500'
            )}
            style={{ zIndex: visiblePlayers.length - index }}
            aria-label={`${player.name}${player.isHost ? ' (Хост)' : ''}`}
          >
            <Avatar
              name={player.name}
              src={player.avatar}
              size="sm"
              status={statusColors[player.status]}
            />
            
            {/* Host crown */}
            {player.isHost && (
              <span className="absolute -top-1 -right-1 text-yellow-400 text-xs">
                👑
              </span>
            )}
            
            {/* Submitted checkmark */}
            {player.hasSubmitted && (
              <span
                className={clsx(
                  'absolute -bottom-0.5 -right-0.5',
                  'flex items-center justify-center',
                  'h-3.5 w-3.5 rounded-full',
                  'bg-success-500 text-white'
                )}
              >
                <svg className="h-2 w-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </span>
            )}
          </button>
        ))}
        
        {/* Hidden count */}
        {hiddenCount > 0 && (
          <div
            className={clsx(
              'flex items-center justify-center',
              'h-8 w-8 rounded-full',
              'bg-surface-muted text-ink-muted text-xs font-medium',
              'ring-2 ring-surface-base'
            )}
          >
            +{hiddenCount}
          </div>
        )}
      </div>
    </div>
  );
}

// Detailed player card for expanded view
export interface PlayerCardProps {
  player: PlayerInfo;
  expanded?: boolean;
  onClick?: () => void;
  className?: string;
}

export function PlayerCard({
  player,
  expanded = false,
  onClick,
  className,
}: PlayerCardProps) {
  return (
    <div
      className={clsx(
        'flex items-center gap-3 p-3 rounded-lg',
        'bg-surface-elevated border border-white/5',
        onClick && 'cursor-pointer hover:bg-surface-muted transition-colors',
        player.isSelf && 'ring-1 ring-primary-500/50',
        className
      )}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      <Avatar
        name={player.name}
        src={player.avatar}
        size="md"
        status={statusColors[player.status]}
      />
      
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-medium text-ink-base truncate">
            {player.name}
          </span>
          {player.isHost && (
            <Badge variant="warning" size="sm">Хост</Badge>
          )}
          {player.status === 'spectator' && (
            <Badge variant="default" size="sm">Зритель</Badge>
          )}
        </div>
        
        {expanded && player.score !== undefined && (
          <span className="text-sm text-ink-muted">
            Очки: {player.score}
          </span>
        )}
      </div>
      
      {/* Status indicators */}
      <div className="flex items-center gap-1">
        {player.hasSubmitted && (
          <Badge variant="success" size="sm">
            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </Badge>
        )}
        
        {player.status === 'disconnected' && (
          <Badge variant="error" size="sm">Офлайн</Badge>
        )}
      </div>
    </div>
  );
}

export default MobilePlayerList;
