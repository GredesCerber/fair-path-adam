import { type ReactNode, useState, useCallback } from 'react';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next';
import Link from 'next/link';
import clsx from 'clsx';
import { BottomNav, type BottomNavItem, Drawer, Header, HeaderIconButton } from '../ui';
import { useIsMobile } from '../../lib/useIsMobile';

export interface MobileLayoutProps {
  children: ReactNode;
  showNav?: boolean;
  showHeader?: boolean;
  headerTitle?: string;
  headerSubtitle?: string;
  headerLeft?: ReactNode;
  headerRight?: ReactNode;
  fullBleed?: boolean;
  className?: string;
}

// Icons
const HomeIcon = () => (
  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
  </svg>
);

const RoomsIcon = () => (
  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
  </svg>
);

const ProfileIcon = () => (
  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
  </svg>
);

const DocsIcon = () => (
  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
  </svg>
);

const MenuIcon = () => (
  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
  </svg>
);

export function MobileLayout({
  children,
  showNav = true,
  showHeader = true,
  headerTitle,
  headerSubtitle,
  headerLeft,
  headerRight,
  fullBleed = false,
  className,
}: MobileLayoutProps) {
  const { t } = useTranslation('common');
  const router = useRouter();
  const isMobile = useIsMobile();
  const [menuOpen, setMenuOpen] = useState(false);

  // Determine active nav item based on route
  const getActiveNavId = useCallback(() => {
    const path = router.pathname;
    if (path === '/') return 'home';
    if (path.startsWith('/rooms') || path.startsWith('/game')) return 'rooms';
    if (path.startsWith('/docs')) return 'docs';
    if (path.startsWith('/profile') || path.startsWith('/auth')) return 'profile';
    return 'home';
  }, [router.pathname]);

  const navItems: BottomNavItem[] = [
    { id: 'home', label: t('nav.home', 'Главная'), icon: <HomeIcon /> },
    { id: 'rooms', label: t('nav.rooms'), icon: <RoomsIcon /> },
    { id: 'docs', label: t('nav.docs'), icon: <DocsIcon /> },
    { id: 'profile', label: t('nav.profile'), icon: <ProfileIcon /> },
  ];

  const handleNavChange = (id: string) => {
    const routes: Record<string, string> = {
      home: '/',
      rooms: '/rooms',
      docs: '/docs',
      profile: '/profile',
    };
    router.push(routes[id] || '/');
  };

  // Check if we're on a game page (full bleed mode)
  const isGamePage = router.pathname.startsWith('/game');
  const shouldUseFullBleed = fullBleed || isGamePage;

  return (
    <div
      className={clsx(
        'flex flex-col min-h-screen min-h-[100dvh] bg-surface-base text-ink-base',
        // Bottom padding for nav on mobile
        showNav && isMobile && 'pb-16',
        className
      )}
    >
      {/* Header */}
      {showHeader && (
        <Header
          title={headerTitle}
          subtitle={headerSubtitle}
          leftContent={
            headerLeft || (
              <Link href="/" className="flex items-center gap-2">
                <img
                  src="/logo_1.svg"
                  alt="FairPath"
                  className="h-8 w-8"
                />
                <span className="hidden sm:block font-display font-semibold text-lg">
                  FairPath
                </span>
              </Link>
            )
          }
          rightContent={
            headerRight || (
              <HeaderIconButton
                icon={<MenuIcon />}
                label={t('nav.menuOpen')}
                onClick={() => setMenuOpen(true)}
                className="md:hidden"
              />
            )
          }
        />
      )}

      {/* Main content */}
      <main
        className={clsx(
          'flex-1',
          !shouldUseFullBleed && [
            'px-4 py-6',
            'sm:px-6',
            'md:px-8',
            'max-w-container mx-auto w-full',
          ],
          shouldUseFullBleed && 'px-0'
        )}
      >
        {children}
      </main>

      {/* Footer - hidden on mobile when nav is shown */}
      {(!isMobile || !showNav) && (
        <footer className="py-6 px-4 text-center text-sm text-ink-subtle border-t border-white/5">
          {t('layout.footer', { year: new Date().getFullYear() })}
        </footer>
      )}

      {/* Bottom navigation (mobile only) */}
      {showNav && (
        <BottomNav
          items={navItems}
          activeId={getActiveNavId()}
          onChange={handleNavChange}
        />
      )}

      {/* Mobile menu drawer */}
      <Drawer
        isOpen={menuOpen}
        onClose={() => setMenuOpen(false)}
        position="right"
        title={t('nav.menuOpen')}
      >
        <nav className="p-4 space-y-2">
          {[
            { href: '/', label: t('nav.home', 'Главная') },
            { href: '/rooms', label: t('nav.rooms') },
            { href: '/docs', label: t('nav.docs') },
            { href: '/feedback', label: t('nav.feedback') },
            { href: '/profile', label: t('nav.profile') },
          ].map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setMenuOpen(false)}
              className={clsx(
                'block px-4 py-3 rounded-lg transition-colors',
                'min-h-touch flex items-center',
                router.pathname === href
                  ? 'bg-primary-500/20 text-primary-400'
                  : 'text-ink-muted hover:bg-surface-muted hover:text-ink-base'
              )}
            >
              {label}
            </Link>
          ))}
        </nav>
      </Drawer>
    </div>
  );
}

export default MobileLayout;
