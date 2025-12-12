import clsx from 'clsx';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { Avatar } from '../ui/Avatar';

export interface RoomInfo {
  id: string;
  code: string;
  name: string;
  hostName: string;
  hostAvatar?: string | null;
  playerCount: number;
  maxPlayers: number;
  status: 'waiting' | 'playing' | 'finished';
  isPrivate: boolean;
  hasPassword: boolean;
  currentRound?: number;
  totalRounds?: number;
  createdAt: Date;
}

export interface RoomCardProps {
  room: RoomInfo;
  onJoin: (roomId: string) => void;
  disabled?: boolean;
  className?: string;
}

const statusLabels = {
  waiting: 'Ожидание',
  playing: 'В игре',
  finished: 'Завершена',
};

const statusVariants = {
  waiting: 'success',
  playing: 'warning',
  finished: 'default',
} as const;

export function RoomCard({ room, onJoin, disabled = false, className }: RoomCardProps) {
  const canJoin = room.status === 'waiting' && room.playerCount < room.maxPlayers && !disabled;
  
  const formatTime = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    
    if (minutes < 1) return 'только что';
    if (minutes < 60) return `${minutes} мин назад`;
    
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} ч назад`;
    
    return new Intl.DateTimeFormat('ru', {
      day: 'numeric',
      month: 'short',
    }).format(date);
  };

  return (
    <Card
      variant="elevated"
      padding="md"
      className={clsx(
        'transition-all duration-200',
        canJoin && 'hover:ring-1 hover:ring-primary-500/50 cursor-pointer',
        !canJoin && 'opacity-70',
        className
      )}
      onClick={() => canJoin && onJoin(room.id)}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-ink-base truncate">{room.name}</h3>
            {room.isPrivate && (
              <span className="text-ink-muted" title="Приватная">🔒</span>
            )}
            {room.hasPassword && (
              <span className="text-ink-muted" title="Требуется пароль">🔑</span>
            )}
          </div>
          <p className="text-sm text-ink-muted">
            Код: <span className="font-mono font-medium text-primary-400">{room.code}</span>
          </p>
        </div>
        
        <Badge variant={statusVariants[room.status]} size="sm">
          {statusLabels[room.status]}
        </Badge>
      </div>

      {/* Host info */}
      <div className="flex items-center gap-2 mb-3">
        <Avatar name={room.hostName} src={room.hostAvatar} size="xs" />
        <span className="text-sm text-ink-muted">
          Хост: <span className="text-ink-base">{room.hostName}</span>
        </span>
      </div>

      {/* Stats */}
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center gap-4">
          {/* Players */}
          <span className="flex items-center gap-1 text-ink-muted">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            <span className={clsx(
              room.playerCount >= room.maxPlayers && 'text-error-400'
            )}>
              {room.playerCount}/{room.maxPlayers}
            </span>
          </span>
          
          {/* Round (if playing) */}
          {room.status === 'playing' && room.currentRound !== undefined && (
            <span className="flex items-center gap-1 text-ink-muted">
              <span>🎲</span>
              <span>Раунд {room.currentRound}{room.totalRounds ? `/${room.totalRounds}` : ''}</span>
            </span>
          )}
        </div>
        
        {/* Time */}
        <span className="text-xs text-ink-subtle">
          {formatTime(room.createdAt)}
        </span>
      </div>

      {/* Join indicator */}
      {canJoin && (
        <div className="mt-3 pt-3 border-t border-white/5 flex items-center justify-center">
          <span className="text-sm text-primary-400 font-medium">
            Нажмите чтобы присоединиться →
          </span>
        </div>
      )}
    </Card>
  );
}

// Compact room list item
export interface RoomListItemProps {
  room: RoomInfo;
  onJoin: (roomId: string) => void;
  disabled?: boolean;
  className?: string;
}

export function RoomListItem({ room, onJoin, disabled = false, className }: RoomListItemProps) {
  const canJoin = room.status === 'waiting' && room.playerCount < room.maxPlayers && !disabled;

  return (
    <div
      className={clsx(
        'flex items-center gap-3 p-3 rounded-lg',
        'bg-surface-elevated border border-white/5',
        'transition-colors',
        canJoin && 'hover:bg-surface-muted cursor-pointer',
        !canJoin && 'opacity-60',
        className
      )}
      onClick={() => canJoin && onJoin(room.id)}
      role={canJoin ? 'button' : undefined}
      tabIndex={canJoin ? 0 : undefined}
    >
      {/* Status indicator */}
      <div
        className={clsx(
          'w-2 h-2 rounded-full flex-shrink-0',
          room.status === 'waiting' && 'bg-success-500',
          room.status === 'playing' && 'bg-warning-500 animate-pulse-soft',
          room.status === 'finished' && 'bg-secondary-500'
        )}
      />

      {/* Room info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-medium text-ink-base truncate">{room.name}</span>
          {room.hasPassword && <span className="text-xs">🔑</span>}
        </div>
        <span className="text-xs text-ink-muted font-mono">{room.code}</span>
      </div>

      {/* Player count */}
      <div className="flex items-center gap-1 text-sm text-ink-muted">
        <span className={clsx(
          room.playerCount >= room.maxPlayers && 'text-error-400'
        )}>
          {room.playerCount}/{room.maxPlayers}
        </span>
      </div>

      {/* Arrow */}
      {canJoin && (
        <svg className="h-4 w-4 text-ink-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>
      )}
    </div>
  );
}

export default RoomCard;
