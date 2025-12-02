import { useState, useCallback, type ChangeEvent } from 'react';
import clsx from 'clsx';
import { Button, Card } from '@fairpath/ui';

import { roomMutedText, roomSubtleText, roomSurfaces } from './styles';

export interface EvaluationPanelProps {
  /** Answer text being evaluated */
  answerText: string;
  /** Author display name (hidden in anonymous mode) */
  authorName?: string | null;
  /** Show author name */
  showAuthor?: boolean;
  /** Virtue maximums from card */
  maxHonesty: number;
  maxJustice: number;
  maxResponsibility: number;
  /** Current values */
  honestyValue: number;
  justiceValue: number;
  responsibilityValue: number;
  /** Change handlers */
  onHonestyChange: (value: number) => void;
  onJusticeChange: (value: number) => void;
  onResponsibilityChange: (value: number) => void;
  /** Submit handler */
  onSubmit: () => void;
  /** Is submission pending */
  isPending?: boolean;
  /** Error message */
  error?: string | null;
  /** Already submitted rating */
  existingRating?: boolean;
  /** Labels */
  labels?: {
    honestyLabel?: string;
    justiceLabel?: string;
    responsibilityLabel?: string;
    submitLabel?: string;
    pendingLabel?: string;
    submittedLabel?: string;
    hintLabel?: string;
  };
}

/**
 * Clamp value to range [0, max].
 */
function clamp(value: number, max: number): number {
  return Math.max(0, Math.min(max, value));
}

/**
 * VirtueSlider with +/- buttons and visual feedback.
 */
function VirtueSlider({
  label,
  icon,
  value,
  max,
  onChange,
  disabled,
  colorClass,
}: {
  label: string;
  icon: string;
  value: number;
  max: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  colorClass: string;
}) {
  const handleDecrease = () => {
    onChange(clamp(value - 0.5, max));
  };

  const handleIncrease = () => {
    onChange(clamp(value + 0.5, max));
  };

  const handleSliderChange = (e: ChangeEvent<HTMLInputElement>) => {
    onChange(Number(e.target.value));
  };

  const percentage = max > 0 ? (value / max) * 100 : 0;

  return (
    <div className="space-y-2">
      {/* Header */}
      <div className="flex items-center justify-between text-sm">
        <span className={`flex items-center gap-1.5 font-medium ${colorClass}`}>
          <span>{icon}</span>
          <span>{label}</span>
        </span>
        <span className="font-semibold text-slate-100">
          {value.toFixed(1)} / {max.toFixed(1)}
        </span>
      </div>

      {/* Slider with buttons */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleDecrease}
          disabled={disabled || value <= 0}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800/60 bg-slate-900/70 text-slate-300 transition-colors hover:bg-slate-800 hover:text-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
          </svg>
        </button>

        <div className="relative flex-1">
          <input
            type="range"
            min={0}
            max={max}
            step={0.1}
            value={value}
            onChange={handleSliderChange}
            disabled={disabled}
            className="w-full h-2 rounded-lg appearance-none cursor-pointer bg-slate-700 accent-emerald-500"
          />
          {/* Progress indicator */}
          <div
            className={`pointer-events-none absolute top-0 left-0 h-2 rounded-l-lg opacity-40 ${colorClass.replace('text-', 'bg-')}`}
            style={{ width: `${percentage}%` }}
          />
        </div>

        <button
          type="button"
          onClick={handleIncrease}
          disabled={disabled || value >= max}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800/60 bg-slate-900/70 text-slate-300 transition-colors hover:bg-slate-800 hover:text-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
        </button>
      </div>
    </div>
  );
}

/**
 * EvaluationPanel provides scoring UI for reviewing answers.
 */
export function EvaluationPanel({
  answerText,
  authorName,
  showAuthor = false,
  maxHonesty,
  maxJustice,
  maxResponsibility,
  honestyValue,
  justiceValue,
  responsibilityValue,
  onHonestyChange,
  onJusticeChange,
  onResponsibilityChange,
  onSubmit,
  isPending = false,
  error = null,
  existingRating = false,
  labels = {},
}: EvaluationPanelProps) {
  const {
    honestyLabel = 'Честность',
    justiceLabel = 'Справедливость',
    responsibilityLabel = 'Ответственность',
    submitLabel = 'Отправить оценку',
    pendingLabel = 'Отправляем...',
    submittedLabel = 'Оценка отправлена',
    hintLabel = 'Оцените ответ по трём добродетелям',
  } = labels;

  const isLocked = existingRating;
  const totalScore = honestyValue + justiceValue + responsibilityValue;
  const maxTotal = maxHonesty + maxJustice + maxResponsibility;

  return (
    <Card className={clsx(roomSurfaces.primary, 'overflow-hidden')}>
      <div className="space-y-4 p-5">
        {/* Answer preview */}
        <div className="space-y-2">
          {showAuthor && authorName && (
            <div className={clsx('flex items-center gap-2 text-xs', roomMutedText)}>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <span>{authorName}</span>
            </div>
          )}
          <div className="rounded-xl border border-slate-800/60 bg-slate-900/70 p-4">
            <p className="text-sm text-slate-200 whitespace-pre-wrap">{answerText}</p>
          </div>
        </div>

        {/* Locked state */}
        {isLocked ? (
          <div className="flex items-center gap-2 text-emerald-400 py-2">
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            <span className="text-sm font-medium">{submittedLabel}</span>
          </div>
        ) : (
          <>
            {/* Hint */}
            <p className={clsx('text-xs', roomSubtleText)}>{hintLabel}</p>

            {/* Sliders */}
            <div className="space-y-4">
              <VirtueSlider
                label={honestyLabel}
                icon="🪞"
                value={honestyValue}
                max={maxHonesty}
                onChange={onHonestyChange}
                disabled={isPending}
                colorClass="text-emerald-300"
              />
              <VirtueSlider
                label={justiceLabel}
                icon="⚖"
                value={justiceValue}
                max={maxJustice}
                onChange={onJusticeChange}
                disabled={isPending}
                colorClass="text-sky-300"
              />
              <VirtueSlider
                label={responsibilityLabel}
                icon="🤝"
                value={responsibilityValue}
                max={maxResponsibility}
                onChange={onResponsibilityChange}
                disabled={isPending}
                colorClass="text-amber-300"
              />
            </div>

            {/* Total score */}
            <div className="flex items-center justify-between border-t border-slate-800/60 py-2">
              <span className={clsx('text-sm', roomMutedText)}>Общий балл</span>
              <span className="text-lg font-semibold text-slate-100">
                {totalScore.toFixed(1)} / {maxTotal.toFixed(1)}
              </span>
            </div>

            {/* Error */}
            {error && (
              <p className="text-xs text-rose-400">{error}</p>
            )}

            {/* Submit button */}
            <Button
              className="w-full h-11"
              onClick={onSubmit}
              disabled={isPending}
            >
              {isPending ? (
                <>
                  <svg className="w-4 h-4 mr-2 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  {pendingLabel}
                </>
              ) : (
                <>
                  <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  {submitLabel}
                </>
              )}
            </Button>
          </>
        )}
      </div>
    </Card>
  );
}

export interface ProgressMeterProps {
  /** Completed count */
  completed: number;
  /** Total count */
  total: number;
  /** Progress label */
  label: string;
  /** Completed label */
  completedLabel?: string;
}

/**
 * ProgressMeter shows completion status with visual indicator.
 */
export function ProgressMeter({
  completed,
  total,
  label,
  completedLabel = 'Все готовы!',
}: ProgressMeterProps) {
  const percentage = total > 0 ? (completed / total) * 100 : 0;
  const isComplete = completed >= total;

  return (
    <Card className={clsx(roomSurfaces.primary, 'p-4')}>
      <div className="space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className={roomMutedText}>{label}</span>
          <span className={isComplete ? 'font-medium text-emerald-400' : roomMutedText}>
            {isComplete ? completedLabel : `${completed} / ${total}`}
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-800">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              isComplete ? 'bg-emerald-500' : 'bg-sky-500'
            }`}
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>
    </Card>
  );
}
