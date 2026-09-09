import React from 'react';
import clsx from 'clsx';

export interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  position?: 'left' | 'right' | 'top' | 'bottom';
  size?: 'sm' | 'md' | 'lg' | 'full';
}

export function Drawer({
  isOpen,
  onClose,
  title,
  children,
  position = 'right',
  size = 'md',
}: DrawerProps) {
  React.useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);
  
  React.useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);
  
  if (!isOpen) return null;
  
  const sizeStyles = {
    sm: position === 'left' || position === 'right' ? 'max-w-sm' : 'max-h-[40vh]',
    md: position === 'left' || position === 'right' ? 'max-w-md' : 'max-h-[60vh]',
    lg: position === 'left' || position === 'right' ? 'max-w-lg' : 'max-h-[80vh]',
    full: position === 'left' || position === 'right' ? 'max-w-full' : 'max-h-full',
  };
  
  const positionStyles = {
    left: 'inset-y-0 left-0',
    right: 'inset-y-0 right-0',
    top: 'inset-x-0 top-0',
    bottom: 'inset-x-0 bottom-0',
  };
  
  const slideAnimation = {
    left: 'animate-slide-in-left',
    right: 'animate-slide-in',
    top: 'animate-slide-in-top',
    bottom: 'animate-slide-in-bottom',
  };
  
  return (
    <div className="fixed inset-0 z-50 animate-fade-in" aria-modal="true" role="dialog">
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
        aria-label="Close drawer"
      />
      
      {/* Drawer Content */}
      <div
        className={clsx(
          'absolute bg-background shadow-2xl',
          'w-full h-full',
          positionStyles[position],
          sizeStyles[size],
          slideAnimation[position],
          'safe-top safe-bottom'
        )}
      >
        {/* Header */}
        {title && (
          <div className="flex items-center justify-between p-6 border-b border-border">
            <h2 className="text-xl font-semibold">{title}</h2>
            <button
              onClick={onClose}
              className="touch-target p-2 hover:bg-muted rounded-lg transition-colors"
              aria-label="Close"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}
        
        {/* Body */}
        <div className="p-6 custom-scrollbar overflow-y-auto h-full">
          {children}
        </div>
      </div>
    </div>
  );
}
