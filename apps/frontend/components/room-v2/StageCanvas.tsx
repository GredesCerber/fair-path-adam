import type { ReactNode } from 'react';
import clsx from 'clsx';
import { Card } from '@fairpath/ui';

import { roomChrome, roomMutedText, roomSurfaces } from './styles';

export interface StageCanvasProps {
  /** Stage content to render */
  children: ReactNode;
  /** Optional header content (progress bar, stage title) */
  header?: ReactNode;
  /** Optional footer content (CTAs, navigation) */
  footer?: ReactNode;
  /** Additional class names */
  className?: string;
}

/**
 * StageCanvas is the main content area for game phases.
 * It provides a consistent container for swappable stage panels.
 */
export function StageCanvas({
  children,
  header,
  footer,
  className = '',
}: StageCanvasProps) {
  return (
    <div className={clsx('flex flex-col gap-4', className)}>
      {header && (
        <div
          className={clsx(
            roomChrome.sticky,
            '-mx-4 border-x-0 border-t-0 px-4 py-3',
          )}
        >
          {header}
        </div>
      )}
      <div className="flex-1 space-y-4">
        {children}
      </div>
      {footer && (
        <div
          className={clsx(
            roomChrome.sticky,
            '-mx-4 border-b-0 border-x-0 px-4 py-3',
          )}
        >
          {footer}
        </div>
      )}
    </div>
  );
}

export interface StageHeaderProps {
  /** Current stage label */
  stageLabel: string;
  /** Progress text (e.g., "3/5 submitted") */
  progressLabel?: string;
  /** Timer display */
  timerLabel?: string;
  /** Timer tone for styling */
  timerTone?: 'normal' | 'warning' | 'danger';
}

/**
 * Standard header for stage canvas with progress and timer.
 */
export function StageHeader({
  stageLabel,
  progressLabel,
  timerLabel,
  timerTone = 'normal',
}: StageHeaderProps) {
  const timerClasses = {
    normal: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30',
    warning: 'text-amber-300 bg-amber-500/10 border-amber-500/30',
    danger: 'text-rose-300 bg-rose-500/10 border-rose-500/30',
  };

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <span className="inline-flex items-center rounded-full border border-sky-500/40 bg-sky-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-sky-200">
          {stageLabel}
        </span>
        {progressLabel && (
          <span className={clsx('text-sm', roomMutedText)}>{progressLabel}</span>
        )}
      </div>
      {timerLabel && (
        <span className={`inline-flex items-center rounded-lg border px-3 py-1.5 text-sm font-medium ${timerClasses[timerTone]}`}>
          <svg className="w-4 h-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {timerLabel}
        </span>
      )}
    </div>
  );
}

export interface StageFooterProps {
  /** Primary action button */
  primaryAction?: ReactNode;
  /** Secondary action button */
  secondaryAction?: ReactNode;
  /** Helper text */
  helperText?: string;
}

/**
 * Standard footer for stage canvas with action buttons.
 */
export function StageFooter({
  primaryAction,
  secondaryAction,
  helperText,
}: StageFooterProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      {helperText && (
        <p className="text-sm text-slate-400">{helperText}</p>
      )}
      <div className="flex flex-wrap gap-2 sm:ml-auto">
        {secondaryAction}
        {primaryAction}
      </div>
    </div>
  );
}

export interface CardSituationProps {
  /** Card title */
  title: string;
  /** Card description/prompt */
  description: string;
  /** Virtue impacts */
  virtues?: {
    honesty?: number;
    justice?: number;
    responsibility?: number;
  };
  /** Difficulty level */
  difficulty?: 'easy' | 'medium' | 'hard';
  /** Optional guidance text */
  guidance?: string;
  /** Card locale */
  locale?: string;
  /** Labels for localization */
  labels?: {
    honestyLabel?: string;
    justiceLabel?: string;
    responsibilityLabel?: string;
  };
}

/**
 * CardSituation displays the situation card with virtue impacts.
 */
export function CardSituation({
  title,
  description,
  virtues,
  difficulty,
  guidance,
  labels = {},
}: CardSituationProps) {
  const {
    honestyLabel = '🪞 Честность',
    justiceLabel = '⚖ Справедливость',
    responsibilityLabel = '🤝 Ответственность',
  } = labels;

  const difficultyColors = {
    easy: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30',
    medium: 'text-amber-300 bg-amber-500/10 border-amber-500/30',
    hard: 'text-rose-300 bg-rose-500/10 border-rose-500/30',
  };

  return (
    <Card className={clsx(roomSurfaces.primary, 'overflow-hidden')}>
      <div className="space-y-4 p-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-lg font-semibold text-slate-100">{title}</h3>
          {difficulty && (
            <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${difficultyColors[difficulty]}`}>
              {difficulty}
            </span>
          )}
        </div>

        {/* Description */}
        <p className={clsx('text-sm leading-relaxed', roomMutedText)}>{description}</p>

        {/* Virtue impacts */}
        {virtues && (Object.values(virtues).some(v => v !== undefined && v > 0)) && (
          <div className="flex flex-wrap gap-2">
            {virtues.honesty !== undefined && virtues.honesty > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-300">
                <span>{honestyLabel}: {virtues.honesty}</span>
              </span>
            )}
            {virtues.justice !== undefined && virtues.justice > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-xs text-sky-300">
                <span>{justiceLabel}: {virtues.justice}</span>
              </span>
            )}
            {virtues.responsibility !== undefined && virtues.responsibility > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs text-amber-300">
                <span>{responsibilityLabel}: {virtues.responsibility}</span>
              </span>
            )}
          </div>
        )}

        {/* Guidance */}
        {guidance && (
          <div className="rounded-xl border border-slate-800/60 bg-slate-900/70 p-4">
            <p className={clsx('text-xs italic', roomMutedText)}>{guidance}</p>
          </div>
        )}
      </div>
    </Card>
  );
}
