import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next';
import clsx from 'clsx';
import { Drawer } from '../ui/Drawer';

export interface MobileLayoutProps {
  children: React.ReactNode;
}

export function MobileLayout({ children }: MobileLayoutProps) {
  const { t } = useTranslation('common');
  const router = useRouter();
  const [isMenuOpen, setIsMenuOpen] = React.useState(false);
  
  const navigation = [
    { name: t('nav.rooms'), href: '/rooms', icon: '🏠' },
    { name: t('nav.rules'), href: '/rules', icon: '📖' },
    { name: t('nav.profile'), href: '/profile', icon: '👤' },
  ];
  
  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Top Header */}
      <header className="safe-top flex-none border-b border-border bg-background/95 backdrop-blur">
        <div className="flex items-center justify-between h-14 px-4">
          <button
            onClick={() => setIsMenuOpen(true)}
            className="touch-target p-2 -ml-2 hover:bg-muted rounded-lg transition-colors"
            aria-label="Open menu"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-white font-bold text-sm">
              F
            </div>
            <span className="font-bold text-base">FairPathAdam</span>
          </Link>
          
          <div className="w-10" /> {/* Spacer for centering */}
        </div>
      </header>
      
      {/* Main Content */}
      <main className="flex-1 overflow-y-auto custom-scrollbar">
        {children}
      </main>
      
      {/* Bottom Navigation */}
      <nav className="safe-bottom flex-none border-t border-border bg-background">
        <div className="flex items-center justify-around h-16">
          {navigation.map((item) => {
            const isActive = router.pathname === item.href || router.pathname.startsWith(item.href + '/');
            
            return (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  'touch-target flex flex-col items-center justify-center gap-1 px-3 py-2 rounded-lg transition-colors',
                  isActive
                    ? 'text-primary bg-primary/10'
                    : 'text-secondary hover:text-foreground hover:bg-muted'
                )}
              >
                <span className="text-xl">{item.icon}</span>
                <span className="text-xs font-medium">{item.name}</span>
              </Link>
            );
          })}
        </div>
      </nav>
      
      {/* Menu Drawer */}
      <Drawer
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        position="left"
        title="Меню"
      >
        <nav className="space-y-2">
          <Link
            href="/"
            className="block px-4 py-3 rounded-lg hover:bg-muted transition-colors"
            onClick={() => setIsMenuOpen(false)}
          >
            Главная
          </Link>
          <Link
            href="/rooms"
            className="block px-4 py-3 rounded-lg hover:bg-muted transition-colors"
            onClick={() => setIsMenuOpen(false)}
          >
            {t('nav.rooms')}
          </Link>
          <Link
            href="/rooms/create"
            className="block px-4 py-3 rounded-lg hover:bg-muted transition-colors"
            onClick={() => setIsMenuOpen(false)}
          >
            Создать комнату
          </Link>
          <Link
            href="/rules"
            className="block px-4 py-3 rounded-lg hover:bg-muted transition-colors"
            onClick={() => setIsMenuOpen(false)}
          >
            {t('nav.rules')}
          </Link>
          <Link
            href="/cards"
            className="block px-4 py-3 rounded-lg hover:bg-muted transition-colors"
            onClick={() => setIsMenuOpen(false)}
          >
            Карточки
          </Link>
          <Link
            href="/profile"
            className="block px-4 py-3 rounded-lg hover:bg-muted transition-colors"
            onClick={() => setIsMenuOpen(false)}
          >
            {t('nav.profile')}
          </Link>
          <div className="border-t border-border my-2" />
          <Link
            href="/auth/login"
            className="block px-4 py-3 rounded-lg hover:bg-muted transition-colors"
            onClick={() => setIsMenuOpen(false)}
          >
            {t('nav.login')}
          </Link>
        </nav>
      </Drawer>
    </div>
  );
}
