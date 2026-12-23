import { useId } from 'react';
import { useTranslation } from 'next-i18next/pages';

/** A score from 0 to `max` as native radio buttons; nothing is preselected. */
export function ScorePicker({
  label,
  hint,
  max,
  value,
  onChange,
}: {
  label: string;
  hint: string;
  max: number;
  value: number | undefined;
  onChange: (value: number) => void;
}) {
  const { t } = useTranslation('common');
  const name = useId();

  return (
    <fieldset aria-describedby={`${name}-hint`}>
      <legend className="font-semibold">{label}</legend>
      <p id={`${name}-hint`} className="mb-2 text-sm text-secondary">
        {hint}
      </p>
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: max + 1 }, (_, score) => (
          <label key={score} className="cursor-pointer">
            <input
              type="radio"
              name={name}
              value={score}
              checked={value === score}
              onChange={() => onChange(score)}
              aria-label={t('game.score', { virtue: label, value: score, max })}
              className="peer sr-only"
            />
            <span className="flex h-11 w-11 items-center justify-center rounded-lg border border-control text-lg font-semibold hover:bg-muted peer-checked:border-primary peer-checked:bg-primary peer-checked:text-on-primary peer-focus-visible:ring-2 peer-focus-visible:ring-primary peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background">
              {score}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
