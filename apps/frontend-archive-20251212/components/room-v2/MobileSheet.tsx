import type { ReactNode } from 'react';

export interface MobileSheetProps {
  title: string;
  children: ReactNode;
  onClose: () => void;
}

export function RoomMobileSheet({ title, children, onClose }: MobileSheetProps) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950/70 backdrop-blur">
      <button
        type="button"
        aria-label="Close overlay"
        onClick={onClose}
        className="flex-1"
      />
      <div className="mt-auto w-full rounded-t-3xl border-t border-slate-800/80 bg-slate-950/95 p-5 shadow-2xl shadow-slate-950/80">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-100">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-slate-700/60 bg-slate-900/80 px-3 py-1 text-xs text-slate-300 hover:border-slate-600"
          >
            ✕
          </button>
        </div>
        <div className="max-h-[60vh] overflow-y-auto pr-1 text-sm text-slate-200">
          {children}
        </div>
      </div>
    </div>
  );
}
