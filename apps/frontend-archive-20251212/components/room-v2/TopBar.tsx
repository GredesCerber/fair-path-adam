import type { ReactNode } from 'react';
import clsx from 'clsx';

import { roomBadgeBase, roomMutedText } from './styles';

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
  neutral: 'border-slate-700/70 bg-slate-900/70 text-slate-200',
  success: 'border-emerald-400/40 bg-emerald-500/10 text-emerald-200',
  warning: 'border-amber-400/40 bg-amber-500/10 text-amber-200',
  danger: 'border-rose-400/40 bg-rose-500/10 text-rose-200',
  info: 'border-sky-400/40 bg-sky-500/10 text-sky-200',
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
              className={clsx(roomBadgeBase, toneClassName[statusTone])}
            >
              {statusLabel}
            </span>
          ) : null}
        </div>
        {subtitle ? <p className="text-sm text-slate-300 lg:text-base">{subtitle}</p> : null}
        {meta ? <div className={clsx('text-sm', roomMutedText)}>{meta}</div> : null}
      </div>

      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
