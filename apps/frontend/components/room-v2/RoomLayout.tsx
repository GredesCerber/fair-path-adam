import type { ReactNode } from 'react';
import clsx from 'clsx';

export interface RoomLayoutProps {
  topBar?: ReactNode;
  sidebar?: ReactNode;
  main: ReactNode;
  timeline?: ReactNode;
  footer?: ReactNode;
  mobileNav?: ReactNode;
  className?: string;
}

export function RoomLayout({
  topBar,
  sidebar,
  main,
  timeline,
  footer,
  mobileNav,
  className,
}: RoomLayoutProps) {
  return (
    <div className={clsx('relative flex min-h-screen flex-col bg-slate-950 text-slate-100', className)}>
      {topBar ? (
        <header className="border-b border-slate-800/80 bg-slate-900/80 px-6 py-4 shadow-sm shadow-slate-900/40 backdrop-blur">
          {topBar}
        </header>
      ) : null}

      <div
        className={clsx(
          'flex flex-1 flex-col px-4 pt-4 sm:px-6 sm:pt-6',
          mobileNav ? 'pb-24 sm:pb-6' : 'pb-6',
        )}
      >
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 lg:flex-row lg:flex-wrap xl:flex-nowrap">
          {sidebar ? (
            <aside className="order-last w-full min-w-0 space-y-4 rounded-xl border border-slate-800/70 bg-slate-900/60 p-4 shadow-inner shadow-slate-900/40 lg:order-first lg:w-72 xl:w-80">
              {sidebar}
            </aside>
          ) : null}

          <main className="min-w-0 flex-1 space-y-4 rounded-xl border border-slate-800/70 bg-slate-900/40 p-4 shadow-inner shadow-slate-900/40 lg:p-6">
            {main}
          </main>

          {timeline ? (
            <aside className="w-full min-w-0 rounded-xl border border-slate-800/70 bg-slate-900/60 p-4 shadow-inner shadow-slate-900/40 lg:w-72 xl:w-80">
              {timeline}
            </aside>
          ) : null}
        </div>
      </div>

      {mobileNav ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto max-w-2xl px-4 pb-4 lg:hidden">
          <div className="pointer-events-auto rounded-2xl border border-slate-800/70 bg-slate-900/95 p-2 shadow-xl shadow-slate-950/60 backdrop-blur">
            {mobileNav}
          </div>
        </div>
      ) : null}

      {footer ? (
        <footer className="border-t border-slate-800/80 bg-slate-900/80 px-6 py-4 text-sm text-slate-300 backdrop-blur">
          {footer}
        </footer>
      ) : null}
    </div>
  );
}
