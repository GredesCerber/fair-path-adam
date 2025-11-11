import type { ReactNode } from 'react';
import clsx from 'clsx';

export type RoomTopBarTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

export interface RoomTopBarProps {
  title: string;
  subtitle?: string;
  statusLabel?: string;
  statusTone?: RoomTopBarTone;
  meta?: ReactNode;
  actions?: ReactNode;
}

const toneClassName: Record<RoomTopBarTone, string> = {
  neutral: 'bg-slate-800/80 text-slate-200 border-slate-700/70',
  success: 'bg-emerald-500/10 text-emerald-200 border-emerald-500/40',
  warning: 'bg-amber-500/10 text-amber-200 border-amber-500/40',
  danger: 'bg-rose-500/10 text-rose-200 border-rose-500/40',
  info: 'bg-sky-500/10 text-sky-200 border-sky-500/40',
};

export function RoomTopBar({
  title,
  subtitle,
  statusLabel,
  statusTone = 'neutral',
  meta,
  actions,
}: RoomTopBarProps) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold text-slate-50 lg:text-3xl">{title}</h1>
          {statusLabel ? (
            <span
              className={clsx(
                'inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wide',
                toneClassName[statusTone],
              )}
            >
              {statusLabel}
            </span>
          ) : null}
        </div>
        {subtitle ? <p className="text-sm text-slate-300 lg:text-base">{subtitle}</p> : null}
        {meta ? <div className="text-sm text-slate-400">{meta}</div> : null}
      </div>

      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
