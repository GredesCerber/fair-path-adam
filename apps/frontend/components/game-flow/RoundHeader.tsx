import { useEffect, useRef } from 'react';
import { useTranslation } from 'next-i18next/pages';
import clsx from 'clsx';
import { clock } from '../../lib/format';

const STEPS = ['answer', 'review', 'results'] as const;

/** Where the round is, what to do now and how long is left. */
export function RoundHeader({
  step,
  round,
  totalRounds,
  heading,
  instruction,
  secondsLeft,
  totalSeconds,
}: {
  step: (typeof STEPS)[number];
  round: number;
  totalRounds: number;
  heading: string;
  instruction?: string;
  secondsLeft?: number;
  totalSeconds?: number;
}) {
  const { t } = useTranslation('common');
  const low = secondsLeft !== undefined && secondsLeft <= 10;
  const title = useRef<HTMLHeadingElement>(null);
  // Each stage replaces the form that had the focus; continue from its heading.
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
  }, [step, round]);
  // Said twice per stage, not every second.
  const warning = !secondsLeft ? null : secondsLeft <= 10 ? 10 : secondsLeft <= 30 ? 30 : null;

  return (
    <div className="space-y-4">
      <ol aria-label={t('game.steps.label')} className="grid grid-cols-3 gap-2">
        {STEPS.map((name, index) => (
          <li
            key={name}
            aria-current={name === step ? 'step' : undefined}
            className={clsx(
              'border-t-4 pt-1 text-xs sm:text-sm',
              name === step
                ? 'border-primary font-semibold text-foreground'
                : index < STEPS.indexOf(step)
                  ? 'border-primary/40 text-secondary'
                  : 'border-border text-secondary',
            )}
          >
            {index + 1}. {t(`game.steps.${name}`)}
          </li>
        ))}
      </ol>

      <p aria-live="polite" className="sr-only">
        {warning ? `${t('game.timeLeft')}: ${t('rooms.seconds', { count: warning })}` : ''}
      </p>

      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-secondary">
            {t('game.round', { current: round, total: totalRounds })}
          </p>
          <h2 ref={title} tabIndex={-1} className="text-xl font-bold sm:text-2xl">
            {heading}
          </h2>
          {instruction && <p className="text-secondary">{instruction}</p>}
        </div>
        {secondsLeft !== undefined && (
          <div
            role="timer"
            aria-label={t('game.timeLeft')}
            className={clsx(
              'shrink-0 text-right font-mono text-2xl font-bold tabular-nums sm:text-3xl',
              low && 'text-destructive',
            )}
          >
            {clock(secondsLeft)}
            {totalSeconds ? (
              <div aria-hidden className="mt-1 h-1.5 w-20 overflow-hidden rounded-full bg-muted">
                <div
                  className={clsx('h-full', low ? 'bg-destructive' : 'bg-primary')}
                  style={{ width: `${Math.min(100, (secondsLeft / totalSeconds) * 100)}%` }}
                />
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
