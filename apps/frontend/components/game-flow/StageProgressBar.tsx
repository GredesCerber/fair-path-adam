import type { ComponentPropsWithoutRef } from 'react';
import clsx from 'clsx';

import { getStageAccent, type StageAccentKey } from './theme';

export type StageProgressBarProps = {
  label: string;
  completed: number;
  total: number;
  accent?: StageAccentKey;
} & Omit<ComponentPropsWithoutRef<'div'>, 'children'>;

export function StageProgressBar({
  label,
  completed,
  total,
  accent = 'answer',
  className = '',
  ...rest
}: StageProgressBarProps) {
  const safeTotal = Number.isFinite(total) && total > 0 ? total : 0;
  const safeCompleted = Number.isFinite(completed) && completed > 0 ? completed : 0;
  const ratio = safeTotal > 0 ? Math.min(1, safeCompleted / safeTotal) : 0;
  const width = `${Math.max(0, Math.min(100, Math.round(ratio * 100)))}%`;
  const accentTheme = getStageAccent(accent);

  return (
    <div
      className={clsx(
        'rounded-2xl p-4 shadow-inner shadow-slate-950/40',
        accentTheme.progressSurface,
        className,
      )}
      {...rest}
    >
      <div className="flex items-center justify-between text-xs uppercase tracking-wide text-slate-400">
        <span>{label}</span>
        <span>{safeTotal > 0 ? `${safeCompleted}/${safeTotal}` : '—'}</span>
      </div>
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-900/50">
        <div
          className={clsx('h-full rounded-full transition-all duration-500 ease-out', accentTheme.progressFill)}
          style={{ width }}
        />
      </div>
    </div>
  );
}
