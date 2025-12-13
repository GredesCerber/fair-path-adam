import React from 'react';
import { useIsMobile } from '../../hooks/useBreakpoint';
import { MobileLayout } from './MobileLayout';
import { DesktopLayout } from './DesktopLayout';

export interface ResponsiveLayoutProps {
  children: React.ReactNode;
  breakpoint?: number;
}

export function ResponsiveLayout({ children, breakpoint = 768 }: ResponsiveLayoutProps) {
  const isMobile = useIsMobile(breakpoint);
  
  // Prevent hydration mismatch by rendering on client side only for layout
  const [mounted, setMounted] = React.useState(false);
  
  React.useEffect(() => {
    setMounted(true);
  }, []);
  
  if (!mounted) {
    // Return a basic layout during SSR to prevent mismatch
    return <div className="min-h-screen bg-background">{children}</div>;
  }
  
  return isMobile ? (
    <MobileLayout>{children}</MobileLayout>
  ) : (
    <DesktopLayout>{children}</DesktopLayout>
  );
}
