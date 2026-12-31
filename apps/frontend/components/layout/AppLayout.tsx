import React, { useSyncExternalStore } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import clsx from 'clsx';
import {
  ArrowRightEndOnRectangleIcon,
  BookOpenIcon,
  PlusCircleIcon,
  UserCircleIcon,
  UsersIcon,
} from '@heroicons/react/24/outline';
import { isSignedIn } from '../../lib/identity';
import { ThemeToggle } from '../ui/ThemeToggle';
import { LanguageSwitcher } from './LanguageSwitcher';

const NAVIGATION = [
  { key: 'nav.rooms', href: '/rooms', Icon: UsersIcon },
  { key: 'nav.create', href: '/rooms/create', Icon: PlusCircleIcon },
  { key: 'nav.rules', href: '/rules', Icon: BookOpenIcon },
  { key: 'nav.profile', href: '/profile', Icon: UserCircleIcon },
];

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="flex min-h-[44px] items-center gap-2">
      <span
        aria-hidden
        className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary font-bold text-on-primary"
      >
        F
      </span>
      <span className={clsx('font-bold', compact && 'max-[399px]:sr-only')}>
        FairPathAdam
      </span>
    </Link>
  );
}

// Signing in and out both open another page, which reads the token again.
const noUpdates = () => () => undefined;

/** One tree at every width, so that resizing never resets what a page holds. */
export function AppLayout({
  title,
  children,
}: {
  title?: string;
  children: React.ReactNode;
}) {
  const { t } = useTranslation('common');
  const { pathname } = useRouter();
  const signedIn = useSyncExternalStore(noUpdates, isSignedIn, () => false);

  const links = (bottom: boolean) =>
    NAVIGATION.map(({ key, href, Icon }) => (
      <Link
        key={href}
        href={href}
        aria-current={pathname === href ? 'page' : undefined}
        className={clsx(
          'flex rounded-lg transition-colors',
          bottom
            ? 'min-h-[56px] flex-1 flex-col items-center justify-center gap-0.5 px-1 text-center text-xs leading-tight'
            : 'min-h-[44px] items-center gap-3 px-4',
          pathname === href
            ? 'bg-primary/10 font-semibold text-primary'
            : 'text-secondary hover:bg-muted hover:text-foreground',
        )}
      >
        <Icon aria-hidden className="h-6 w-6 shrink-0" />
        <span>{t(key)}</span>
      </Link>
    ));

  return (
    <div className="min-h-screen bg-background lg:flex">
      <Head>
        <title>{title ? `${title} · FairPathAdam` : 'FairPathAdam'}</title>
        <meta name="description" content={t('app.description')} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-card focus:px-4 focus:py-2"
      >
        {t('nav.skip')}
      </a>

      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col gap-4 border-r border-border p-4 lg:flex">
        <Logo />
        <nav aria-label={t('nav.label')} className="space-y-1">
          {links(false)}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-[60px] items-center justify-between gap-2 border-b border-border px-3 sm:px-6">
          <div className="lg:invisible">
            <Logo compact />
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
            {!signedIn && (
              <Link
                href="/auth/login"
                className="hidden min-h-[44px] items-center gap-2 rounded-lg px-3 font-medium text-primary hover:bg-muted sm:flex"
              >
                <ArrowRightEndOnRectangleIcon aria-hidden className="h-5 w-5" />
                {t('nav.login')}
              </Link>
            )}
          </div>
        </header>

        <main id="main" className="flex-1 pb-24 lg:pb-8">
          {children}
        </main>
      </div>

      <nav
        aria-label={t('nav.label')}
        className="safe-bottom fixed inset-x-0 bottom-0 z-40 flex gap-1 border-t border-border bg-background px-1 lg:hidden"
      >
        {links(true)}
      </nav>
    </div>
  );
}
