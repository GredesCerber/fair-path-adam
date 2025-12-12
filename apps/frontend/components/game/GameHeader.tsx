import { type ReactNode } from 'react';
import clsx from 'clsx';
import { Badge } from '../ui/Badge';
import { CircularProgress } from '../ui/Progress';

export interface GameHeaderProps {
  phase: 'answer' | 'review' | 'appeal' | 'results' | 'final' | 'idle';
  phaseLabel: string;
  roundNumber?: number;
  totalRounds?: number;
  remainingSeconds?: number;
  totalSeconds?: number;
  showTimer?: boolean;
  leftContent?: ReactNode;
  rightContent?: ReactNode;
  onBack?: () => void;
  className?: string;
}

const phaseColors = {
  idle: 'bg-secondary-500/20 text-secondary-400',
  answer: 'bg-phase-answer/20 text-phase-answer',
  review: 'bg-phase-review/20 text-phase-review',
  appeal: 'bg-phase-appeal/20 text-phase-appeal',
  results: 'bg-phase-results/20 text-phase-results',
  final: 'bg-success-500/20 text-success-400',
};

const timerColors = {
  idle: 'primary',
  answer: 'primary',
  review: 'warning',
  appeal: 'error',
  results: 'success',
  final: 'success',
} as const;

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function GameHeader({
  phase,
  phaseLabel,
  roundNumber,
  totalRounds,
  remainingSeconds = 0,
  totalSeconds = 60,
  showTimer = true,
  leftContent,
  rightContent,
  onBack,
  className,
}: GameHeaderProps) {
  const timerProgress = totalSeconds > 0 
    ? Math.max(0, Math.min(100, (remainingSeconds / totalSeconds) * 100))
    : 0;
  
  const isTimerLow = remainingSeconds <= 10;
  const isTimerCritical = remainingSeconds <= 5;

  return (
    <header
      className={clsx(
        'sticky top-0 z-header',
        'bg-surface-elevated/95 backdrop-blur-lg',
        'border-b border-white/5',
        'safe-area-top',
        className
      )}
    >
      <div className="flex items-center justify-between gap-3 h-14 px-3 sm:px-4">
        {/* Left section */}
        <div className="flex items-center gap-2 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className={clsx(
                'flex items-center justify-center',
                'h-10 w-10 rounded-lg',
                'text-ink-muted hover:text-ink-base hover:bg-surface-muted',
                'transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500'
              )}
              aria-label="Назад"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          )}
          
          {leftContent || (
            <div className="flex flex-col min-w-0">
              {/* Phase badge */}
              <Badge className={phaseColors[phase]} size="sm">
                {phaseLabel}
              </Badge>
              
              {/* Round info */}
              {roundNumber !== undefined && (
                <span className="text-xs text-ink-subtle mt-0.5 truncate">
                  Раунд {roundNumber}{totalRounds ? ` / ${totalRounds}` : ''}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Timer (center/right) */}
        {showTimer && remainingSeconds !== undefined && (
          <div className="flex items-center gap-2">
            {/* Circular timer for mobile */}
            <div className="relative">
              <CircularProgress
                value={timerProgress}
                max={100}
                size={40}
                strokeWidth={3}
                color={isTimerCritical ? 'error' : isTimerLow ? 'warning' : timerColors[phase]}
                showValue={false}
              />
              <span
                className={clsx(
                  'absolute inset-0 flex items-center justify-center',
                  'text-xs font-mono font-bold',
                  isTimerCritical && 'text-error-500 animate-pulse-soft',
                  isTimerLow && !isTimerCritical && 'text-warning-500'
                )}
              >
                {remainingSeconds}
              </span>
            </div>
            
            {/* Text timer for larger screens */}
            <span
              className={clsx(
                'hidden sm:block text-sm font-mono font-medium',
                isTimerCritical && 'text-error-500',
                isTimerLow && !isTimerCritical && 'text-warning-500'
              )}
            >
              {formatTime(remainingSeconds)}
            </span>
          </div>
        )}

        {/* Right section */}
        {rightContent && (
          <div className="flex items-center gap-2">
            {rightContent}
          </div>
        )}
      </div>
    </header>
  );
}

export default GameHeader;
