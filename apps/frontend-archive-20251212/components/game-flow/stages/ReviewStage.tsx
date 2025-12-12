import type { ChangeEventHandler, ReactNode } from 'react';
import type { GameRoundAnswer, GameRoundRating, GameVirtueCard } from '@fairpath/shared';
import clsx from 'clsx';
import { Button, Card } from '@fairpath/ui';

import { StageProgressBar } from '../StageProgressBar';
import type { ActionStatus, TranslateFn } from '../types';
import { getStageAccent } from '../theme';
import { roomBadgeBase, roomMutedText, roomSurfaces } from '../../room-v2/styles';
import { VIRTUE_COLORS } from '../appeals/constants';

export interface ReviewStageProps {
  progressCard: ReactNode;
  progressLabel: string;
  completed: number;
  total: number;
  awaitingLabel: string;
  card: GameVirtueCard | null;
  answer: GameRoundAnswer | null;
  honestyMax: number;
  justiceMax: number;
  responsibilityMax: number;
  honestyValue: number;
  justiceValue: number;
  responsibilityValue: number;
  onHonestyChange: ChangeEventHandler<HTMLInputElement>;
  onJusticeChange: ChangeEventHandler<HTMLInputElement>;
  onResponsibilityChange: ChangeEventHandler<HTMLInputElement>;
  onSubmit: () => void;
  status: ActionStatus;
  existingRating: GameRoundRating | null;
  hasAssignment: boolean;
  pendingAssignmentLabel: string;
  noAssignmentLabel: string;
  readOnly?: boolean;
  readOnlyHint?: string | null;
  submitDisabled?: boolean;
  t: TranslateFn;
}

export function ReviewStage({
  progressCard,
  progressLabel,
  completed,
  total,
  awaitingLabel,
  card,
  answer,
  honestyMax,
  justiceMax,
  responsibilityMax,
  honestyValue,
  justiceValue,
  responsibilityValue,
  onHonestyChange,
  onJusticeChange,
  onResponsibilityChange,
  onSubmit,
  status,
  existingRating,
  hasAssignment,
  pendingAssignmentLabel,
  noAssignmentLabel,
  readOnly,
  readOnlyHint,
  submitDisabled,
  t,
}: ReviewStageProps) {
  const accent = getStageAccent('review');
  const isReadOnly = Boolean(readOnly);
  const controlsDisabled = status.isPending || isReadOnly;

  return (
    <div className="space-y-4">
      {progressCard}
      <StageProgressBar
        label={progressLabel}
        completed={completed}
        total={total}
        accent="review"
      />
      <Card className={clsx(roomSurfaces.primary, accent.surface, 'p-6 text-slate-100')}>
        <div className="space-y-5">
          <div>
            <h3 className={clsx('text-lg font-semibold', accent.highlightText)}>
              {t('gameFlow.reviewTitle')}
            </h3>
            <p className="mt-1 text-sm text-slate-200">
              {t('gameFlow.reviewPrompt')}
            </p>
            <p className={clsx('mt-2 text-xs', roomMutedText)}>{awaitingLabel}</p>
          </div>

          {!hasAssignment ? (
            <p className="text-sm text-slate-400">{noAssignmentLabel}</p>
          ) : answer == null ? (
            <p className="text-sm text-slate-400">{pendingAssignmentLabel}</p>
          ) : (
            <div className="space-y-5">
              {card ? (
                <div className={clsx('space-y-3 rounded-xl p-4', accent.secondarySurface)}>
                  <p className={clsx('text-xs font-semibold uppercase tracking-wide', accent.label)}>
                    {t('gameFlow.reviewCardLabel')}
                  </p>
                  <h4 className="text-base font-semibold text-slate-100">
                    {card.title}
                  </h4>
                  <p className="text-sm text-slate-200 whitespace-pre-wrap">
                    {card.description}
                  </p>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <span
                      className={clsx(
                        roomBadgeBase,
                        VIRTUE_COLORS.honesty.bg,
                        VIRTUE_COLORS.honesty.border,
                        VIRTUE_COLORS.honesty.text,
                      )}
                    >
                      {VIRTUE_COLORS.honesty.icon} {card.honesty.toFixed(1)}
                    </span>
                    <span
                      className={clsx(
                        roomBadgeBase,
                        VIRTUE_COLORS.justice.bg,
                        VIRTUE_COLORS.justice.border,
                        VIRTUE_COLORS.justice.text,
                      )}
                    >
                      {VIRTUE_COLORS.justice.icon} {card.justice.toFixed(1)}
                    </span>
                    <span
                      className={clsx(
                        roomBadgeBase,
                        VIRTUE_COLORS.responsibility.bg,
                        VIRTUE_COLORS.responsibility.border,
                        VIRTUE_COLORS.responsibility.text,
                      )}
                    >
                      {VIRTUE_COLORS.responsibility.icon} {card.responsibility.toFixed(1)}
                    </span>
                  </div>
                </div>
              ) : null}

              <div className="space-y-2">
                <p className={clsx('text-xs font-semibold uppercase tracking-wide', accent.label)}>
                  {t('gameFlow.reviewAnswerLabel')}
                </p>
                <p className="rounded-lg border border-slate-800/70 bg-slate-950/70 p-3 text-sm text-slate-100 whitespace-pre-wrap">
                  {answer.text}
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <label className="flex flex-col gap-2 text-sm text-slate-200">
                  <span className={clsx('font-medium', VIRTUE_COLORS.honesty.text)}>
                    {t('gameFlow.honestyLabel')}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={honestyMax}
                    step={0.1}
                    value={honestyValue}
                    onChange={onHonestyChange}
                    disabled={controlsDisabled}
                    className={clsx('h-2 w-full rounded-lg bg-slate-800/60', VIRTUE_COLORS.honesty.accent)}
                  />
                  <span className={clsx('text-xs font-semibold', VIRTUE_COLORS.honesty.text)}>
                    {honestyValue.toFixed(1)} / {honestyMax}
                  </span>
                </label>
                <label className="flex flex-col gap-2 text-sm text-slate-200">
                  <span className={clsx('font-medium', VIRTUE_COLORS.justice.text)}>
                    {t('gameFlow.justiceLabel')}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={justiceMax}
                    step={0.1}
                    value={justiceValue}
                    onChange={onJusticeChange}
                    disabled={controlsDisabled}
                    className={clsx('h-2 w-full rounded-lg bg-slate-800/60', VIRTUE_COLORS.justice.accent)}
                  />
                  <span className={clsx('text-xs font-semibold', VIRTUE_COLORS.justice.text)}>
                    {justiceValue.toFixed(1)} / {justiceMax}
                  </span>
                </label>
                <label className="flex flex-col gap-2 text-sm text-slate-200">
                  <span className={clsx('font-medium', VIRTUE_COLORS.responsibility.text)}>
                    {t('gameFlow.responsibilityLabel')}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={responsibilityMax}
                    step={0.1}
                    value={responsibilityValue}
                    onChange={onResponsibilityChange}
                    disabled={controlsDisabled}
                    className={clsx('h-2 w-full rounded-lg bg-slate-800/60', VIRTUE_COLORS.responsibility.accent)}
                  />
                  <span className={clsx('text-xs font-semibold', VIRTUE_COLORS.responsibility.text)}>
                    {responsibilityValue.toFixed(1)} / {responsibilityMax}
                  </span>
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
                {readOnlyHint ? (
                  <span className="text-slate-400">{readOnlyHint}</span>
                ) : status.error ? (
                  <span className="text-rose-300">{status.error}</span>
                ) : existingRating ? (
                  <span className="text-emerald-300">
                    {t('gameFlow.ratingSaved')}
                  </span>
                ) : null}
                <Button onClick={onSubmit} disabled={controlsDisabled || Boolean(submitDisabled)}>
                  {existingRating
                    ? t('gameFlow.ratingSaved')
                    : t('gameFlow.ratingSubmit')}
                </Button>
              </div>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
