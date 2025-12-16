import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next';
import clsx from 'clsx';

export interface DesktopLayoutProps {
  children: React.ReactNode;
}

export function DesktopLayout({ children }: DesktopLayoutProps) {
  const { t } = useTranslation('common');
  const router = useRouter();
  
  const navigation = [
    { name: t('nav.rooms'), href: '/rooms', icon: '🏠' },
    { name: t('nav.rules'), href: '/rules', icon: '📖' },
    { name: t('nav.profile'), href: '/profile', icon: '👤' },
  ];
  
  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <aside className="flex-none w-64 border-r border-border bg-background">
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex-none p-6 border-b border-border">
            <Link href="/" className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center text-white font-bold">
                F
              </div>
              <span className="font-bold text-lg">FairPathAdam</span>
            </Link>
          </div>
          
          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-2 overflow-y-auto custom-scrollbar">
            {navigation.map((item) => {
              const isActive = router.pathname === item.href || router.pathname.startsWith(item.href + '/');
              
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={clsx(
                    'flex items-center gap-3 px-4 py-3 rounded-lg transition-colors',
                    isActive
                      ? 'text-primary bg-primary/10 font-medium'
                      : 'text-secondary hover:text-foreground hover:bg-muted'
                  )}
                >
                  <span className="text-xl">{item.icon}</span>
                  <span>{item.name}</span>
                </Link>
              );
            })}
            
            <div className="border-t border-border my-4" />
            
            <Link
              href="/rooms/create"
              className="flex items-center gap-3 px-4 py-3 rounded-lg bg-primary text-white hover:bg-primary/90 transition-colors font-medium"
            >
              <span className="text-xl">➕</span>
              <span>Создать комнату</span>
            </Link>
          </nav>
          
          {/* User section */}
          <div className="flex-none p-4 border-t border-border">
            <Link
              href="/auth/login"
              className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-muted transition-colors"
            >
              <span className="text-xl">👤</span>
              <span>{t('nav.login')}</span>
            </Link>
          </div>
        </div>
      </aside>
      
      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="flex-none h-16 border-b border-border bg-background/95 backdrop-blur">
          <div className="flex items-center justify-between h-full px-6">
            <div className="flex items-center gap-4">
              {/* Breadcrumbs or page title can go here */}
            </div>
            
            <div className="flex items-center gap-2">
              {/* Actions, notifications, etc. */}
            </div>
          </div>
        </header>
        
        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto custom-scrollbar">
          {children}
        </main>
      </div>
    </div>
  );
}
