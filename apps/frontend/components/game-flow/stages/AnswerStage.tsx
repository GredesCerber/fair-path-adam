import type { ChangeEventHandler, ReactNode } from 'react';
import type { GameRoundAnswer, GameVirtueCard } from '@fairpath/shared';
import { Button, Card } from '@fairpath/ui';

import { StageProgressBar } from '../StageProgressBar';
import type { ActionStatus, TranslateFn } from '../types';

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
  t,
}: AnswerStageProps) {
  return (
    <div className="space-y-4">
      {progressCard}
      <StageProgressBar
        label={progressLabel}
        completed={completed}
        total={total}
        accent="answer"
      />
      <Card className="border border-slate-800/70 bg-slate-900/70 p-6 text-slate-100">
        <div className="space-y-3">
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-wide text-sky-300">
              {t('gameFlow.answerCardTitle')}
            </p>
            {assignment ? (
              <>
                <h3 className="text-lg font-semibold text-emerald-200 md:text-xl">
                  {assignment.title}
                </h3>
                <p className="hidden whitespace-pre-wrap text-sm text-slate-200 md:block">
                  {assignment.description}
                </p>
                <div className="hidden flex-wrap gap-3 text-xs text-slate-400 md:flex">
                  <span>🪞 {assignment.honesty}</span>
                  <span>⚖ {assignment.justice}</span>
                  <span>🤝 {assignment.responsibility}</span>
                </div>
                <details className="block text-sm text-slate-200 md:hidden">
                  <summary className="cursor-pointer text-slate-300">
                    {t('gameFlow.assignmentDetails')}
                  </summary>
                  <div className="mt-2 space-y-2 text-slate-200">
                    <p className="whitespace-pre-wrap">{assignment.description}</p>
                    <div className="flex flex-wrap gap-3 text-xs text-slate-400">
                      <span>🪞 {assignment.honesty}</span>
                      <span>⚖ {assignment.justice}</span>
                      <span>🤝 {assignment.responsibility}</span>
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
          <p className="text-xs text-slate-400">{awaitingLabel}</p>
        </div>
      </Card>
      <Card className="border border-slate-800/70 bg-slate-900/70 p-6 text-slate-100">
        <div className="space-y-3">
          <label className="flex flex-col gap-2 text-sm text-slate-200">
            <span className="text-xs uppercase tracking-wide text-slate-400">
              {t('gameFlow.answerPromptLabel')}
            </span>
            <textarea
              className="min-h-[160px] w-full rounded-lg border border-slate-700 bg-slate-950/80 p-3 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
              minLength={5}
              value={answerDraft}
              onChange={onAnswerDraftChange}
              placeholder={placeholder}
              disabled={status.isPending || Boolean(existingAnswer)}
            />
          </label>
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
            {status.error ? (
              <span className="text-rose-300">{status.error}</span>
            ) : existingAnswer ? (
              <span className="text-emerald-300">
                {t('gameFlow.answerSubmitted')}
              </span>
            ) : null}
            <Button onClick={onSubmit} disabled={submitDisabled}>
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
