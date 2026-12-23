import { useId, useState } from 'react';
import { useTranslation } from 'next-i18next/pages';
import { Button, Card } from '../../ui';

const MAX_LENGTH = 500;

export function AnswerStage({
  title,
  situation,
  onSubmit,
  sent,
}: {
  title: string;
  situation: string;
  onSubmit: (answer: string) => void;
  sent: boolean;
}) {
  const { t } = useTranslation('common');
  const [answer, setAnswer] = useState('');
  const id = useId();

  return (
    <div className="space-y-4">
      <Card className="border-primary/40">
        <p className="text-sm font-semibold text-primary">
          {t('game.situation')}: {title}
        </p>
        <p className="mt-2 text-lg leading-relaxed">{situation}</p>
      </Card>

      {/* Always mounted, so that screen readers hear the text appear. */}
      <p
        role="status"
        className={sent ? 'rounded-lg bg-success/10 p-4 font-medium text-success' : 'sr-only'}
      >
        {sent ? t('game.sent') : ''}
      </p>
      {sent ? null : (
        <form
          className="space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (answer.trim()) onSubmit(answer.trim());
          }}
        >
          <label htmlFor={id} className="block font-medium">
            {t('game.yourAnswer')}
          </label>
          <textarea
            id={id}
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            placeholder={t('game.answerPlaceholder')}
            maxLength={MAX_LENGTH}
            rows={4}
            aria-describedby={`${id}-count`}
            className="input resize-y"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span id={`${id}-count`} className="text-sm text-secondary">
              {t('game.characters', { count: answer.length, max: MAX_LENGTH })}
            </span>
            <Button type="submit" size="lg" disabled={!answer.trim()}>
              {t('game.send')}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
