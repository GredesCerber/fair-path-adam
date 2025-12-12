import { useEffect, useState, useCallback, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';

export type ToastVariant = 'default' | 'success' | 'error' | 'warning' | 'info';

export interface ToastProps {
  id: string;
  message: string;
  description?: string;
  variant?: ToastVariant;
  duration?: number;
  icon?: ReactNode;
  action?: {
    label: string;
    onClick: () => void;
  };
  onDismiss: (id: string) => void;
}

const variantStyles: Record<ToastVariant, { bg: string; icon: string }> = {
  default: {
    bg: 'bg-surface-elevated',
    icon: 'text-ink-muted',
  },
  success: {
    bg: 'bg-surface-elevated border-l-4 border-success-500',
    icon: 'text-success-500',
  },
  error: {
    bg: 'bg-surface-elevated border-l-4 border-error-500',
    icon: 'text-error-500',
  },
  warning: {
    bg: 'bg-surface-elevated border-l-4 border-warning-500',
    icon: 'text-warning-500',
  },
  info: {
    bg: 'bg-surface-elevated border-l-4 border-primary-500',
    icon: 'text-primary-500',
  },
};

const defaultIcons: Record<ToastVariant, ReactNode> = {
  default: null,
  success: (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
    </svg>
  ),
  error: (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
  ),
  warning: (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
    </svg>
  ),
  info: (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
};

export function Toast({
  id,
  message,
  description,
  variant = 'default',
  duration = 5000,
  icon,
  action,
  onDismiss,
}: ToastProps) {
  const [isVisible, setIsVisible] = useState(true);
  const [isLeaving, setIsLeaving] = useState(false);

  const handleDismiss = useCallback(() => {
    setIsLeaving(true);
    setTimeout(() => {
      setIsVisible(false);
      onDismiss(id);
    }, 200);
  }, [id, onDismiss]);

  useEffect(() => {
    if (duration > 0) {
      const timer = setTimeout(handleDismiss, duration);
      return () => clearTimeout(timer);
    }
  }, [duration, handleDismiss]);

  if (!isVisible) return null;

  const styles = variantStyles[variant];
  const iconToShow = icon ?? defaultIcons[variant];

  return (
    <div
      className={clsx(
        'flex items-start gap-3 p-4 rounded-card shadow-card-hover',
        'w-full max-w-sm pointer-events-auto',
        styles.bg,
        isLeaving ? 'animate-fade-out' : 'animate-slide-up'
      )}
      role="alert"
      aria-live="polite"
    >
      {/* Icon */}
      {iconToShow && (
        <span className={clsx('flex-shrink-0 mt-0.5', styles.icon)}>
          {iconToShow}
        </span>
      )}

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-ink-base">{message}</p>
        {description && (
          <p className="mt-1 text-sm text-ink-muted">{description}</p>
        )}
        {action && (
          <button
            type="button"
            onClick={action.onClick}
            className="mt-2 text-sm font-medium text-primary-500 hover:text-primary-400"
          >
            {action.label}
          </button>
        )}
      </div>

      {/* Close button */}
      <button
        type="button"
        onClick={handleDismiss}
        className={clsx(
          'flex-shrink-0 p-1 -m-1 rounded-lg',
          'text-ink-subtle hover:text-ink-base hover:bg-surface-muted',
          'transition-colors'
        )}
        aria-label="Dismiss"
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}

// Toast container
export interface ToastContainerProps {
  toasts: ToastProps[];
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center';
}

const positionStyles: Record<NonNullable<ToastContainerProps['position']>, string> = {
  'top-right': 'top-4 right-4',
  'top-left': 'top-4 left-4',
  'bottom-right': 'bottom-4 right-4',
  'bottom-left': 'bottom-4 left-4',
  'top-center': 'top-4 left-1/2 -translate-x-1/2',
  'bottom-center': 'bottom-4 left-1/2 -translate-x-1/2',
};

export function ToastContainer({ toasts, position = 'top-right' }: ToastContainerProps) {
  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className={clsx(
        'fixed z-toast flex flex-col gap-2 pointer-events-none',
        'safe-area-top safe-area-bottom safe-area-left safe-area-right',
        positionStyles[position]
      )}
      aria-live="polite"
      aria-label="Notifications"
    >
      {toasts.map((toast) => (
        <Toast key={toast.id} {...toast} />
      ))}
    </div>,
    document.body
  );
}

export default Toast;
