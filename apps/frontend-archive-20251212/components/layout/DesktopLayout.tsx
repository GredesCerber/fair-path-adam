import { type ReactNode } from 'react';
import clsx from 'clsx';
import { Header } from '../ui/Header';
import { useIsMobile } from '../../hooks/useIsMobile';

export interface DesktopLayoutProps {
  children: ReactNode;
  sidebar?: ReactNode;
  header?: ReactNode;
  footer?: ReactNode;
  sidebarPosition?: 'left' | 'right';
  sidebarWidth?: 'sm' | 'md' | 'lg';
  sidebarCollapsible?: boolean;
  showHeader?: boolean;
  fullBleed?: boolean;
  className?: string;
}

const sidebarWidths = {
  sm: 'w-64',
  md: 'w-80',
  lg: 'w-96',
};

export function DesktopLayout({
  children,
  sidebar,
  header,
  footer,
  sidebarPosition = 'left',
  sidebarWidth = 'md',
  sidebarCollapsible = false,
  showHeader = true,
  fullBleed = false,
  className,
}: DesktopLayoutProps) {
  const isMobile = useIsMobile();

  // Don't render sidebar on mobile
  const showSidebar = sidebar && !isMobile;

  return (
    <div className={clsx('flex flex-col min-h-screen bg-surface-base', className)}>
      {/* Header */}
      {showHeader && (header || <Header />)}

      {/* Main content with sidebar */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left sidebar */}
        {showSidebar && sidebarPosition === 'left' && (
          <aside
            className={clsx(
              'flex-shrink-0 border-r border-white/5',
              'bg-surface-elevated/50 backdrop-blur-sm',
              'overflow-y-auto scrollbar-thin',
              sidebarWidths[sidebarWidth]
            )}
          >
            {sidebar}
          </aside>
        )}

        {/* Main content */}
        <main
          className={clsx(
            'flex-1 overflow-y-auto scrollbar-thin',
            !fullBleed && 'px-4 py-6 lg:px-8 lg:py-8'
          )}
        >
          <div className={clsx(!fullBleed && 'max-w-7xl mx-auto')}>
            {children}
          </div>
        </main>

        {/* Right sidebar */}
        {showSidebar && sidebarPosition === 'right' && (
          <aside
            className={clsx(
              'flex-shrink-0 border-l border-white/5',
              'bg-surface-elevated/50 backdrop-blur-sm',
              'overflow-y-auto scrollbar-thin',
              sidebarWidths[sidebarWidth]
            )}
          >
            {sidebar}
          </aside>
        )}
      </div>

      {/* Footer */}
      {footer && (
        <footer className="flex-shrink-0 border-t border-white/5 bg-surface-elevated/50">
          {footer}
        </footer>
      )}
    </div>
  );
}

export default DesktopLayout;
