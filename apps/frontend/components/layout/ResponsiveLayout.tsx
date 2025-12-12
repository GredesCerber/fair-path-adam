import { type ReactNode } from 'react';
import { useIsMobile } from '../../hooks/useIsMobile';
import { MobileLayout, type MobileLayoutProps } from './MobileLayout';
import { DesktopLayout, type DesktopLayoutProps } from './DesktopLayout';

export interface ResponsiveLayoutProps {
  children: ReactNode;
  
  // Mobile-specific props
  showMobileNav?: MobileLayoutProps['showNav'];
  mobileHeaderTitle?: MobileLayoutProps['headerTitle'];
  mobileHeaderLeft?: MobileLayoutProps['headerLeft'];
  mobileHeaderRight?: MobileLayoutProps['headerRight'];
  
  // Desktop-specific props
  sidebar?: DesktopLayoutProps['sidebar'];
  sidebarPosition?: DesktopLayoutProps['sidebarPosition'];
  sidebarWidth?: DesktopLayoutProps['sidebarWidth'];
  desktopFooter?: DesktopLayoutProps['footer'];
  
  // Shared props
  fullBleed?: boolean;
  showHeader?: boolean;
  className?: string;
}

export function ResponsiveLayout({
  children,
  showMobileNav = true,
  mobileHeaderTitle,
  mobileHeaderLeft,
  mobileHeaderRight,
  sidebar,
  sidebarPosition = 'left',
  sidebarWidth = 'md',
  desktopFooter,
  fullBleed = false,
  showHeader = true,
  className,
}: ResponsiveLayoutProps) {
  const isMobile = useIsMobile();

  if (isMobile) {
    return (
      <MobileLayout
        showNav={showMobileNav}
        showHeader={showHeader}
        headerTitle={mobileHeaderTitle}
        headerLeft={mobileHeaderLeft}
        headerRight={mobileHeaderRight}
        fullBleed={fullBleed}
        className={className}
      >
        {children}
      </MobileLayout>
    );
  }

  return (
    <DesktopLayout
      sidebar={sidebar}
      sidebarPosition={sidebarPosition}
      sidebarWidth={sidebarWidth}
      footer={desktopFooter}
      showHeader={showHeader}
      fullBleed={fullBleed}
      className={className}
    >
      {children}
    </DesktopLayout>
  );
}

export default ResponsiveLayout;
