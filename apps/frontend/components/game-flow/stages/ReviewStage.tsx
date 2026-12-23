import { useState } from 'react';
import { useTranslation } from 'next-i18next/pages';
import { Button, Card } from '../../ui';
import { ScorePicker } from '../ScorePicker';
import { VIRTUES, type VirtueValues } from '../virtues';

export interface ReviewItem {
  answerId: string;
  playerName: string;
  answer: string;
  /** The situation the author was answering. */
  question: string;
  /** Upper bound of each score, set by the author's card. */
  max: VirtueValues;
}

export function ReviewStage({
  items,
  onSubmit,
}: {
  items: ReviewItem[];
  onSubmit: (ratings: Record<string, VirtueValues>) => void;
}) {
  const { t } = useTranslation('common');
  const [ratings, setRatings] = useState<Record<string, Partial<VirtueValues>>>({});
  const [index, setIndex] = useState(0);
  const current = items[Math.min(index, items.length - 1)];
  const complete = items.every((item) =>
    VIRTUES.every((virtue) => ratings[item.answerId]?.[virtue] !== undefined),
  );

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (complete) onSubmit(ratings as Record<string, VirtueValues>);
      }}
    >
      <Card>
        {items.length > 1 && (
          <p role="status" className="text-sm text-secondary">
            {t('game.answerOf', { current: index + 1, total: items.length })}
          </p>
        )}
        <p className="text-sm text-secondary">{current.question}</p>
        <p className="mt-3 text-sm font-semibold text-primary">
          {t('game.answerBy', { name: current.playerName })}
        </p>
        {/* The player's own words, shown as written. */}
        <blockquote dir="auto" className="whitespace-pre-wrap break-words text-lg leading-relaxed">
          {current.answer}
        </blockquote>
      </Card>

      <Card className="space-y-5">
        {VIRTUES.map((virtue) => (
          <ScorePicker
            key={`${current.answerId}-${virtue}`}
            label={t(`virtues.${virtue}`)}
            hint={t(`virtues.${virtue}Hint`)}
            max={current.max[virtue]}
            value={ratings[current.answerId]?.[virtue]}
            onChange={(value) =>
              setRatings((previous) => ({
                ...previous,
                [current.answerId]: { ...previous[current.answerId], [virtue]: value },
              }))
            }
          />
        ))}
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {items.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {/* aria-disabled keeps the focus on the button at either end. */}
            <Button
              variant="secondary"
              aria-disabled={index === 0}
              className="aria-disabled:opacity-50"
              onClick={() => setIndex(Math.max(0, index - 1))}
            >
              {t('game.previous')}
            </Button>
            <Button
              variant="secondary"
              aria-disabled={index >= items.length - 1}
              className="aria-disabled:opacity-50"
              onClick={() => setIndex(Math.min(items.length - 1, index + 1))}
            >
              {t('game.next')}
            </Button>
          </div>
        )}
        <div className="ml-auto text-right">
          {!complete && <p className="text-sm text-secondary">{t('game.rateAll')}</p>}
          <Button type="submit" size="lg" disabled={!complete}>
            {t('game.sendRatings')}
          </Button>
        </div>
      </div>
    </form>
  );
}
