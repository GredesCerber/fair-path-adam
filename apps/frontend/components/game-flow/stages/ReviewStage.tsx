import type { ChangeEventHandler, ReactNode } from 'react';
import type { GameRoundAnswer, GameRoundRating, GameVirtueCard } from '@fairpath/shared';
import { Button, Card } from '@fairpath/ui';

import { StageProgressBar } from '../StageProgressBar';
import type { ActionStatus, TranslateFn } from '../types';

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
  t,
}: ReviewStageProps) {
  return (
    <div className="space-y-4">
      {progressCard}
      <StageProgressBar
        label={progressLabel}
        completed={completed}
        total={total}
        accent="review"
      />
      <Card className="border border-slate-800/70 bg-slate-900/70 p-6 text-slate-100">
        <div className="space-y-4">
          <div>
            <h3 className="text-lg font-semibold text-amber-200">
              {t('gameFlow.reviewTitle')}
            </h3>
            <p className="mt-1 text-sm text-slate-300">
              {t('gameFlow.reviewPrompt')}
            </p>
            <p className="mt-2 text-xs text-slate-400">{awaitingLabel}</p>
          </div>

          {!hasAssignment ? (
            <p className="text-sm text-slate-400">{noAssignmentLabel}</p>
          ) : answer == null ? (
            <p className="text-sm text-slate-400">{pendingAssignmentLabel}</p>
          ) : (
            <div className="space-y-4">
              {card ? (
                <div className="space-y-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-4">
                  <p className="text-xs uppercase tracking-wide text-amber-300">
                    {t('gameFlow.reviewCardLabel')}
                  </p>
                  <h4 className="text-base font-semibold text-amber-100">
                    {card.title}
                  </h4>
                  <p className="text-sm text-slate-100 whitespace-pre-wrap">
                    {card.description}
                  </p>
                  <div className="flex flex-wrap gap-3 text-xs text-slate-300">
                    <span>🪞 {card.honesty}</span>
                    <span>⚖ {card.justice}</span>
                    <span>🤝 {card.responsibility}</span>
                  </div>
                </div>
              ) : null}

              <div className="space-y-2">
                <p className="text-xs uppercase tracking-wide text-slate-400">
                  {t('gameFlow.reviewAnswerLabel')}
                </p>
                <p className="rounded-lg border border-slate-800/70 bg-slate-950/70 p-3 text-sm text-slate-100 whitespace-pre-wrap">
                  {answer.text}
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <label className="flex flex-col gap-2 text-sm text-slate-200">
                  <span>{t('gameFlow.honestyLabel')}</span>
                  <input
                    type="range"
                    min={0}
                    max={honestyMax}
                    step={0.1}
                    value={honestyValue}
                    onChange={onHonestyChange}
                    disabled={status.isPending}
                  />
                  <span className="text-xs text-slate-400">
                    {honestyValue.toFixed(1)} / {honestyMax}
                  </span>
                </label>
                <label className="flex flex-col gap-2 text-sm text-slate-200">
                  <span>{t('gameFlow.justiceLabel')}</span>
                  <input
                    type="range"
                    min={0}
                    max={justiceMax}
                    step={0.1}
                    value={justiceValue}
                    onChange={onJusticeChange}
                    disabled={status.isPending}
                  />
                  <span className="text-xs text-slate-400">
                    {justiceValue.toFixed(1)} / {justiceMax}
                  </span>
                </label>
                <label className="flex flex-col gap-2 text-sm text-slate-200">
                  <span>{t('gameFlow.responsibilityLabel')}</span>
                  <input
                    type="range"
                    min={0}
                    max={responsibilityMax}
                    step={0.1}
                    value={responsibilityValue}
                    onChange={onResponsibilityChange}
                    disabled={status.isPending}
                  />
                  <span className="text-xs text-slate-400">
                    {responsibilityValue.toFixed(1)} / {responsibilityMax}
                  </span>
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
                {status.error ? (
                  <span className="text-rose-300">{status.error}</span>
                ) : existingRating ? (
                  <span className="text-emerald-300">
                    {t('gameFlow.ratingSaved')}
                  </span>
                ) : null}
                <Button onClick={onSubmit} disabled={status.isPending}>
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
