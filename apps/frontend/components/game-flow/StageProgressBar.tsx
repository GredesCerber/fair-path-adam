import type { ComponentPropsWithoutRef } from 'react';

const stageAccentClass = {
  answer: 'bg-sky-400',
  review: 'bg-amber-400',
  results: 'bg-emerald-400',
  appeal: 'bg-pink-400',
} as const;

export type StageProgressBarProps = {
  label: string;
  completed: number;
  total: number;
  accent?: keyof typeof stageAccentClass;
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
  const progressClass = stageAccentClass[accent] ?? stageAccentClass.answer;

  return (
    <div
      className={`rounded-xl border border-slate-800/70 bg-slate-950/40 p-4 shadow-inner shadow-slate-950/40 ${className}`.trim()}
      {...rest}
    >
      <div className="flex items-center justify-between text-xs uppercase tracking-wide text-slate-400">
        <span>{label}</span>
        <span>{safeTotal > 0 ? `${safeCompleted}/${safeTotal}` : '—'}</span>
      </div>
      <div className="mt-3 h-2 w-full rounded-full bg-slate-800/60">
        <div className={`h-full rounded-full ${progressClass}`} style={{ width }} />
      </div>
    </div>
  );
}
