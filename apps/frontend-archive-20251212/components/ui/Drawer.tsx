import { type ReactNode, useEffect, useRef } from 'react';
import clsx from 'clsx';

export interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  position?: 'left' | 'right' | 'bottom';
  title?: string;
  children: ReactNode;
  className?: string;
}

const positionStyles: Record<NonNullable<DrawerProps['position']>, {
  container: string;
  panel: string;
  openPanel: string;
}> = {
  left: {
    container: 'justify-start',
    panel: 'h-full max-w-[85vw] sm:max-w-sm -translate-x-full',
    openPanel: 'translate-x-0',
  },
  right: {
    container: 'justify-end',
    panel: 'h-full max-w-[85vw] sm:max-w-sm translate-x-full',
    openPanel: 'translate-x-0',
  },
  bottom: {
    container: 'items-end',
    panel: 'w-full max-h-[85vh] translate-y-full rounded-t-soft',
    openPanel: 'translate-y-0',
  },
};

export function Drawer({
  isOpen,
  onClose,
  position = 'right',
  title,
  children,
  className,
}: DrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const styles = positionStyles[position];

  // Lock body scroll when open
  useEffect(() => {
    if (isOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isOpen]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, onClose]);

  return (
    <div
      className={clsx(
        'fixed inset-0 z-modal flex',
        styles.container,
        // Visibility
        isOpen ? 'visible' : 'invisible pointer-events-none'
      )}
      role="dialog"
      aria-modal="true"
      aria-hidden={!isOpen}
    >
      {/* Overlay */}
      <div
        className={clsx(
          'absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300',
          isOpen ? 'opacity-100' : 'opacity-0'
        )}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Panel */}
      <div
        ref={panelRef}
        className={clsx(
          'relative bg-surface-elevated shadow-xl',
          'flex flex-col',
          'transition-transform duration-300 ease-out',
          styles.panel,
          isOpen && styles.openPanel,
          className
        )}
      >
        {/* Header */}
        {title && (
          <div className="flex items-center justify-between gap-4 p-4 border-b border-white/5">
            <h2 className="text-lg font-semibold text-ink-base">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              className={clsx(
                'p-2 -m-2 rounded-lg',
                'text-ink-subtle hover:text-ink-base hover:bg-surface-muted',
                'transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500'
              )}
              aria-label="Close drawer"
            >
              <svg
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto">{children}</div>

        {/* Handle for bottom drawer */}
        {position === 'bottom' && (
          <div
            className="absolute top-2 left-1/2 -translate-x-1/2 w-10 h-1 bg-surface-muted rounded-full"
            aria-hidden="true"
          />
        )}
      </div>
    </div>
  );
}

export default Drawer;
