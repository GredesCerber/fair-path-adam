import { useMemo, useState, type ChangeEvent } from 'react';
import type { CardWithTranslation } from '@fairpath/shared/types/entities';
import { Button, Modal } from '@fairpath/ui';
import clsx from 'clsx';
import { useTranslation } from 'next-i18next';

export type EventModalMode = 'prompt' | 'choices' | 'review';

export interface EventModalProps {
  activeCard: CardWithTranslation | null;
  onSubmitAnswer: (choiceId: string, comment?: string) => void;
  onSubmitCustomAnswer?: (payload: { text: string }) => void;
  onSubmitVote?: (payload: {
    choiceId: string;
    value: 'APPROVE' | 'REJECT';
    comment?: string;
  }) => void;
  disabled?: boolean;
  submittingChoiceId?: string | null;
  mode?: EventModalMode;
  allowCustomAnswer?: boolean;
  allowComments?: boolean;
  statusMessage?: string;
}

export const EventModal = ({
  activeCard,
  onSubmitAnswer,
  onSubmitCustomAnswer,
  onSubmitVote,
  disabled = false,
  submittingChoiceId = null,
  mode = 'choices',
  allowCustomAnswer = false,
  allowComments = false,
  statusMessage,
}: EventModalProps) => {
  const { t } = useTranslation('common');
  const [comment, setComment] = useState('');
  const [customAnswer, setCustomAnswer] = useState('');
  const canSubmitCustomAnswer =
    allowCustomAnswer &&
    Boolean(onSubmitCustomAnswer) &&
    customAnswer.trim().length >= 10;
  const commentPlaceholder = useMemo(
    () => t('game.event.commentPlaceholder'),
    [t],
  );
  const hasChoices = (activeCard?.choices?.length ?? 0) > 0;
  const choicesHint = statusMessage ?? t('game.event.actionHint');
  const reviewHint = statusMessage ?? t('game.event.reviewHint');
  const promptHint = allowCustomAnswer
    ? t('game.event.promptHint')
    : statusMessage;

  if (!activeCard) return null;

  const cardChoices = activeCard.choices ?? [];

  const handleChoiceSubmit = (choiceId: string) => {
    if (disabled || submittingChoiceId === choiceId) {
      return;
    }
    onSubmitAnswer(
      choiceId,
      allowComments ? comment.trim() || undefined : undefined,
    );
    setComment('');
  };

  const handleCustomAnswer = () => {
    if (!canSubmitCustomAnswer || !onSubmitCustomAnswer) {
      return;
    }
    onSubmitCustomAnswer({ text: customAnswer.trim() });
    setCustomAnswer('');
  };

  const handleVoteSubmit = (choiceId: string, value: 'APPROVE' | 'REJECT') => {
    if (!onSubmitVote) {
      return;
    }
    onSubmitVote({
      choiceId,
      value,
      comment: allowComments ? comment.trim() || undefined : undefined,
    });
    setComment('');
  };

  return (
    <Modal open>
      <div className="space-y-4">
        <header className="space-y-2">
          <p className="text-xs uppercase tracking-wide text-slate-500">
            {t('game.event.cardLabel')}
          </p>
          <h2 className="text-xl font-semibold text-slate-100">
            {activeCard.title}
          </h2>
          <p className="text-sm text-slate-300">{activeCard.body}</p>
        </header>

        <nav className="flex gap-2 text-xs">
          <span
            className={clsx(
              'rounded-full px-3 py-1',
              mode === 'choices'
                ? 'bg-emerald-500/20 text-emerald-200'
                : 'bg-slate-800 text-slate-400',
            )}
          >
            {t('game.event.tabChoices')}
          </span>
          {allowCustomAnswer && (
            <span
              className={clsx(
                'rounded-full px-3 py-1',
                mode === 'prompt'
                  ? 'bg-indigo-500/20 text-indigo-200'
                  : 'bg-slate-800 text-slate-400',
              )}
            >
              {t('game.event.tabPrompt')}
            </span>
          )}
          {Boolean(onSubmitVote) && (
            <span
              className={clsx(
                'rounded-full px-3 py-1',
                mode === 'review'
                  ? 'bg-amber-500/20 text-amber-200'
                  : 'bg-slate-800 text-slate-400',
              )}
            >
              {t('game.event.tabReview')}
            </span>
          )}
        </nav>

        {mode === 'choices' && (
          <div className="space-y-3">
            <p className="text-xs text-slate-400">{choicesHint}</p>
            {hasChoices ? (
              <div className="flex flex-col gap-2">
                {cardChoices.map((choice) => (
                  <Button
                    key={choice.id}
                    onClick={() => handleChoiceSubmit(choice.id)}
                    variant="secondary"
                    disabled={disabled || submittingChoiceId === choice.id}
                    className="text-left"
                  >
                    <span className="block font-semibold text-slate-100">
                      {choice.label}
                    </span>
                    <span className="block text-xs text-slate-300">
                      {choice.explanation}
                    </span>
                  </Button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                {statusMessage ?? t('game.event.noAnswersYet')}
              </p>
            )}
            {allowComments && hasChoices && (
              <div className="space-y-2">
                <textarea
                  value={comment}
                  onChange={(event: ChangeEvent<HTMLTextAreaElement>) =>
                    setComment(event.target.value)
                  }
                  placeholder={commentPlaceholder}
                  maxLength={280}
                  rows={3}
                  disabled={disabled}
                  className="w-full rounded-md border border-slate-800 bg-slate-900 p-3 text-sm text-slate-200 focus:border-emerald-500 focus:outline-none"
                />
                <p className="text-[11px] text-slate-500">
                  {t('game.event.commentHint', {
                    count: comment.trim().length,
                  })}
                </p>
              </div>
            )}
          </div>
        )}

        {mode === 'prompt' && (
          <div className="space-y-3">
            {promptHint && (
              <p className="text-xs text-slate-400">{promptHint}</p>
            )}
            {allowCustomAnswer ? (
              <>
                <textarea
                  value={customAnswer}
                  onChange={(event: ChangeEvent<HTMLTextAreaElement>) =>
                    setCustomAnswer(event.target.value)
                  }
                  minLength={10}
                  maxLength={600}
                  rows={4}
                  placeholder={t('game.event.promptPlaceholder')}
                  disabled={disabled}
                  className="w-full rounded-md border border-slate-800 bg-slate-900 p-3 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
                />
                <Button
                  onClick={handleCustomAnswer}
                  disabled={!canSubmitCustomAnswer || disabled}
                >
                  {t('game.event.submitCustomAnswer')}
                </Button>
              </>
            ) : null}
          </div>
        )}

        {Boolean(onSubmitVote) && mode === 'review' && (
          <div className="space-y-3">
            <p className="text-xs text-slate-400">{reviewHint}</p>
            {hasChoices ? (
              <div className="flex flex-col gap-2">
                {cardChoices.map((choice) => (
                  <div
                    key={choice.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-900/80 p-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-100">
                        {choice.label}
                      </p>
                      <p className="text-xs text-slate-500">
                        {choice.explanation}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="primary"
                        onClick={() => handleVoteSubmit(choice.id, 'APPROVE')}
                        disabled={disabled || submittingChoiceId === choice.id}
                      >
                        {t('game.event.voteApprove')}
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() => handleVoteSubmit(choice.id, 'REJECT')}
                        disabled={disabled || submittingChoiceId === choice.id}
                      >
                        {t('game.event.voteReject')}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                {statusMessage ?? t('game.event.noAnswersYet')}
              </p>
            )}
            {allowComments && hasChoices && (
              <input
                value={comment}
                onChange={(event: ChangeEvent<HTMLInputElement>) =>
                  setComment(event.target.value)
                }
                placeholder={commentPlaceholder}
                maxLength={160}
                disabled={disabled}
                className="w-full rounded-md border border-slate-800 bg-slate-900 p-2 text-sm text-slate-200 focus:border-amber-500 focus:outline-none"
              />
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};
