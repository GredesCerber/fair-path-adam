import { type ReactNode } from 'react';
import clsx from 'clsx';
import { Card, CardTitle } from '../ui/Card';
import { Badge } from '../ui/Badge';

export interface VirtueCardProps {
  title: string;
  description?: string;
  honesty?: number;
  justice?: number;
  responsibility?: number;
  category?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
  compact?: boolean;
  className?: string;
  children?: ReactNode;
}

const difficultyLabels = {
  easy: 'Легко',
  medium: 'Средне',
  hard: 'Сложно',
};

const difficultyColors = {
  easy: 'success',
  medium: 'warning',
  hard: 'error',
} as const;

export function MobileVirtueCard({
  title,
  description,
  honesty,
  justice,
  responsibility,
  category,
  difficulty,
  compact = false,
  className,
  children,
}: VirtueCardProps) {
  const hasVirtues = honesty !== undefined || justice !== undefined || responsibility !== undefined;

  return (
    <Card
      variant="elevated"
      padding={compact ? 'sm' : 'md'}
      className={clsx(
        'border border-white/5',
        className
      )}
    >
      {/* Header with badges */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex-1 min-w-0">
          <CardTitle className="text-base sm:text-lg leading-snug">
            {title}
          </CardTitle>
        </div>
        
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {difficulty && (
            <Badge variant={difficultyColors[difficulty]} size="sm">
              {difficultyLabels[difficulty]}
            </Badge>
          )}
          {category && (
            <Badge variant="default" size="sm">
              {category}
            </Badge>
          )}
        </div>
      </div>

      {/* Description */}
      {description && !compact && (
        <p className="text-sm text-ink-muted mb-4 whitespace-pre-wrap">
          {description}
        </p>
      )}

      {/* Virtue meters */}
      {hasVirtues && (
        <div className={clsx(
          'grid gap-2',
          compact ? 'grid-cols-3' : 'grid-cols-1 sm:grid-cols-3'
        )}>
          {honesty !== undefined && (
            <VirtueMeter
              label="Честность"
              value={honesty}
              color="blue"
              icon="💎"
              compact={compact}
            />
          )}
          {justice !== undefined && (
            <VirtueMeter
              label="Справедливость"
              value={justice}
              color="yellow"
              icon="⚖️"
              compact={compact}
            />
          )}
          {responsibility !== undefined && (
            <VirtueMeter
              label="Ответственность"
              value={responsibility}
              color="green"
              icon="🤝"
              compact={compact}
            />
          )}
        </div>
      )}

      {/* Additional content */}
      {children && (
        <div className="mt-4 pt-4 border-t border-white/5">
          {children}
        </div>
      )}
    </Card>
  );
}

interface VirtueMeterProps {
  label: string;
  value: number;
  color: 'blue' | 'yellow' | 'green';
  icon: string;
  compact?: boolean;
}

function VirtueMeter({ label, value, color, icon, compact }: VirtueMeterProps) {
  const colors = {
    blue: {
      bg: 'bg-blue-500/20',
      fill: 'bg-blue-500',
      text: 'text-blue-400',
    },
    yellow: {
      bg: 'bg-yellow-500/20',
      fill: 'bg-yellow-500',
      text: 'text-yellow-400',
    },
    green: {
      bg: 'bg-green-500/20',
      fill: 'bg-green-500',
      text: 'text-green-400',
    },
  };

  const c = colors[color];
  const percentage = Math.min(100, Math.max(0, value * 100));

  if (compact) {
    return (
      <div className="flex flex-col items-center gap-1">
        <span className="text-sm" aria-hidden="true">{icon}</span>
        <span className={clsx('text-xs font-mono font-bold', c.text)}>
          {value.toFixed(1)}
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="flex items-center gap-1">
          <span aria-hidden="true">{icon}</span>
          <span className="text-ink-muted hidden sm:inline">{label}</span>
        </span>
        <span className={clsx('font-mono font-bold', c.text)}>
          {value.toFixed(1)}
        </span>
      </div>
      <div className={clsx('h-1.5 rounded-full', c.bg)}>
        <div
          className={clsx('h-full rounded-full transition-all duration-500', c.fill)}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

export default MobileVirtueCard;
