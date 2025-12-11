import type { ReactNode } from 'react';
import clsx from 'clsx';

import { roomChrome, roomSurfaces } from './styles';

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
        <header className={clsx(roomChrome.topBar, 'px-6 py-5 shadow-lg shadow-slate-950/50')}>
          {topBar}
        </header>
      ) : null}

      <div
        className={clsx(
          'flex flex-1 flex-col px-3 pt-3 sm:px-5 sm:pt-5 lg:px-6 lg:pt-6',
          mobileNav ? 'pb-24 sm:pb-6' : 'pb-6',
        )}
      >
        <div className="flex w-full flex-col gap-6 lg:flex-row lg:flex-wrap xl:flex-nowrap xl:mx-auto xl:max-w-[1500px]">
          {sidebar ? (
            <aside className={clsx(
              roomSurfaces.secondary,
              'order-last w-full min-w-0 space-y-4 p-5 lg:order-first lg:w-72 xl:w-80',
            )}
            >
              {sidebar}
            </aside>
          ) : null}

          <main className={clsx(roomSurfaces.primary, 'min-w-0 flex-1 space-y-5 p-5 lg:p-6')}>
            {main}
          </main>

          {timeline ? (
            <aside className={clsx(roomSurfaces.secondary, 'w-full min-w-0 p-5 lg:w-72 xl:w-80')}>
              {timeline}
            </aside>
          ) : null}
        </div>
      </div>

      {mobileNav ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-3 lg:hidden">
          <div className={clsx('pointer-events-auto rounded-2xl p-2 shadow-xl shadow-slate-950/60', roomChrome.mobileNav)}>
            {mobileNav}
          </div>
        </div>
      ) : null}

      {footer ? (
        <footer className={clsx(roomChrome.footer, 'px-6 py-4 text-sm text-slate-300')}>
          {footer}
        </footer>
      ) : null}
    </div>
  );
}
