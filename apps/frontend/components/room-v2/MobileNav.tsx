import type { ReactNode } from 'react';
import clsx from 'clsx';

export type MobileNavAction = 'players' | 'timeline' | 'info';

export interface MobileNavProps {
  items: Array<{
    id: MobileNavAction;
    label: string;
    icon?: ReactNode;
    onSelect?: () => void;
    disabled?: boolean;
    active?: boolean;
  }>;
}

export function RoomMobileNav({ items }: MobileNavProps) {
  if (!items.length) {
    return null;
  }

  const columnCount = Math.min(Math.max(items.length, 1), 4);

  return (
    <nav
      className="grid gap-2 text-sm"
      style={{ gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))` }}
    >
      {items.map(({ id, label, icon, onSelect, disabled, active }) => (
        <button
          key={id}
          type="button"
          onClick={onSelect}
          disabled={disabled}
          className={clsx(
            'flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition-colors',
            disabled
              ? 'cursor-not-allowed border border-slate-800/70 text-slate-600'
              : active
                ? 'border border-emerald-400/60 bg-emerald-500/10 text-emerald-200 shadow-inner shadow-emerald-500/20'
                : 'border border-slate-800/70 bg-slate-950/60 text-slate-200 hover:border-slate-700 hover:bg-slate-900/80'
          )}
        >
          {icon ? <span className="text-base">{icon}</span> : null}
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
}
