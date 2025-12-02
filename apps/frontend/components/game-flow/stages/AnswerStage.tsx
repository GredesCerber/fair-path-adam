import type { ChangeEventHandler, KeyboardEventHandler, ReactNode } from 'react';
import type { GameRoundAnswer, GameVirtueCard } from '@fairpath/shared';
import clsx from 'clsx';
import { Button, Card } from '@fairpath/ui';

import { StageProgressBar } from '../StageProgressBar';
import type { ActionStatus, TranslateFn } from '../types';
import { getStageAccent } from '../theme';
import { roomBadgeBase, roomMutedText, roomSurfaces } from '../../room-v2/styles';
import { VIRTUE_COLORS } from '../appeals/constants';

export interface AnswerStageProps {
  progressCard: ReactNode;
  progressLabel: string;
  completed: number;
  total: number;
  awaitingLabel: string;
  assignment: GameVirtueCard | null;
  answerDraft: string;
  onAnswerDraftChange: ChangeEventHandler<HTMLTextAreaElement>;
  onSubmit: () => void;
  status: ActionStatus;
  submitDisabled: boolean;
  existingAnswer: GameRoundAnswer | null;
  placeholder: string;
  readOnly?: boolean;
  readOnlyHint?: string | null;
  t: TranslateFn;
}

export function AnswerStage({
  progressCard,
  progressLabel,
  completed,
  total,
  awaitingLabel,
  assignment,
  answerDraft,
  onAnswerDraftChange,
  onSubmit,
  status,
  submitDisabled,
  existingAnswer,
  placeholder,
  readOnly,
  readOnlyHint,
  t,
}: AnswerStageProps) {
  const accent = getStageAccent('answer');
  const isReadOnly = Boolean(readOnly);

  const handleKeyDown: KeyboardEventHandler<HTMLTextAreaElement> = (event) => {
    if (
      event.key === 'Enter' &&
      !event.shiftKey &&
      !status.isPending &&
      !existingAnswer &&
      !isReadOnly
    ) {
      event.preventDefault();
      onSubmit();
    }
  };

  return (
    <div className="space-y-4">
      {progressCard}
      <StageProgressBar
        label={progressLabel}
        completed={completed}
        total={total}
        accent="answer"
      />
      <Card className={clsx(roomSurfaces.primary, accent.surface, 'p-6 text-slate-100')}>
        <div className="space-y-4">
          <div className="space-y-3">
            <p className={clsx('text-xs font-semibold uppercase tracking-wide', accent.label)}>
              {t('gameFlow.answerCardTitle')}
            </p>
            {assignment ? (
              <>
                <h3 className="text-lg font-semibold text-slate-100 md:text-xl">
                  {assignment.title}
                </h3>
                <p className="hidden whitespace-pre-wrap text-sm text-slate-200 md:block">
                  {assignment.description}
                </p>
                <div className="hidden flex-wrap gap-2 text-xs md:flex">
                  <span
                    className={clsx(
                      roomBadgeBase,
                      VIRTUE_COLORS.honesty.bg,
                      VIRTUE_COLORS.honesty.border,
                      VIRTUE_COLORS.honesty.text,
                    )}
                  >
                    {VIRTUE_COLORS.honesty.icon} {assignment.honesty.toFixed(1)}
                  </span>
                  <span
                    className={clsx(
                      roomBadgeBase,
                      VIRTUE_COLORS.justice.bg,
                      VIRTUE_COLORS.justice.border,
                      VIRTUE_COLORS.justice.text,
                    )}
                  >
                    {VIRTUE_COLORS.justice.icon} {assignment.justice.toFixed(1)}
                  </span>
                  <span
                    className={clsx(
                      roomBadgeBase,
                      VIRTUE_COLORS.responsibility.bg,
                      VIRTUE_COLORS.responsibility.border,
                      VIRTUE_COLORS.responsibility.text,
                    )}
                  >
                    {VIRTUE_COLORS.responsibility.icon} {assignment.responsibility.toFixed(1)}
                  </span>
                </div>
                <details className="block text-sm text-slate-200 md:hidden">
                  <summary className="cursor-pointer text-slate-300">
                    {t('gameFlow.assignmentDetails')}
                  </summary>
                  <div className="mt-2 space-y-2 text-slate-200">
                    <p className="whitespace-pre-wrap">{assignment.description}</p>
                    <div className="flex flex-wrap gap-2 text-xs">
                      <span
                        className={clsx(
                          roomBadgeBase,
                          VIRTUE_COLORS.honesty.bg,
                          VIRTUE_COLORS.honesty.border,
                          VIRTUE_COLORS.honesty.text,
                        )}
                      >
                        {VIRTUE_COLORS.honesty.icon} {assignment.honesty.toFixed(1)}
                      </span>
                      <span
                        className={clsx(
                          roomBadgeBase,
                          VIRTUE_COLORS.justice.bg,
                          VIRTUE_COLORS.justice.border,
                          VIRTUE_COLORS.justice.text,
                        )}
                      >
                        {VIRTUE_COLORS.justice.icon} {assignment.justice.toFixed(1)}
                      </span>
                      <span
                        className={clsx(
                          roomBadgeBase,
                          VIRTUE_COLORS.responsibility.bg,
                          VIRTUE_COLORS.responsibility.border,
                          VIRTUE_COLORS.responsibility.text,
                        )}
                      >
                        {VIRTUE_COLORS.responsibility.icon} {assignment.responsibility.toFixed(1)}
                      </span>
                    </div>
                  </div>
                </details>
              </>
            ) : (
              <p className="text-sm text-slate-400">
                {t('gameFlow.noAssignment')}
              </p>
            )}
          </div>
          <p className={clsx('text-xs', roomMutedText)}>{awaitingLabel}</p>
        </div>
      </Card>
      <Card className={clsx(roomSurfaces.primary, accent.secondarySurface, 'p-6 text-slate-100')}>
        <div className="space-y-4">
          <label className="flex flex-col gap-2 text-sm text-slate-200">
            <span className={clsx('text-xs font-semibold uppercase tracking-wide', accent.label)}>
              {t('gameFlow.answerPromptLabel')}
            </span>
            <textarea
              className="min-h-[160px] w-full rounded-lg border border-slate-700 bg-slate-950/80 p-3 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-phase-answer/40"
              minLength={5}
              value={answerDraft}
              onChange={onAnswerDraftChange}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              disabled={status.isPending || Boolean(existingAnswer) || isReadOnly}
            />
          </label>
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
            {readOnlyHint ? (
              <span className="text-slate-400">{readOnlyHint}</span>
            ) : status.error ? (
              <span className="text-rose-300">{status.error}</span>
            ) : existingAnswer ? (
              <span className="text-emerald-300">
                {t('gameFlow.answerSubmitted')}
              </span>
            ) : null}
            <Button onClick={onSubmit} disabled={submitDisabled || isReadOnly}>
              {existingAnswer
                ? t('gameFlow.answerSubmitted')
                : t('gameFlow.answerSubmit')}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
