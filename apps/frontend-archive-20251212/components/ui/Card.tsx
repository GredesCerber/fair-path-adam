import { type ReactNode, type HTMLAttributes } from 'react';
import clsx from 'clsx';

export type CardVariant = 'default' | 'elevated' | 'outlined' | 'glass';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  interactive?: boolean;
  selected?: boolean;
  disabled?: boolean;
  header?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}

const variantStyles: Record<CardVariant, string> = {
  default: 'bg-surface-elevated border border-white/5',
  elevated: 'bg-surface-elevated shadow-card',
  outlined: 'bg-transparent border-2 border-surface-muted',
  glass: 'glass-dark',
};

const paddingStyles = {
  none: 'p-0',
  sm: 'p-3',
  md: 'p-4 sm:p-5',
  lg: 'p-5 sm:p-6',
};

export function Card({
  variant = 'default',
  padding = 'md',
  interactive = false,
  selected = false,
  disabled = false,
  header,
  footer,
  children,
  className,
  ...props
}: CardProps) {
  const isClickable = interactive && !disabled;

  return (
    <div
      className={clsx(
        'rounded-card overflow-hidden',
        variantStyles[variant],
        // Interactive styles
        isClickable && [
          'cursor-pointer transition-all duration-250',
          'hover:shadow-card-hover hover:scale-[1.01]',
          'active:scale-[0.99]',
        ],
        // Selected state
        selected && 'ring-2 ring-primary-500',
        // Disabled state
        disabled && 'opacity-50 cursor-not-allowed',
        className
      )}
      role={isClickable ? 'button' : undefined}
      tabIndex={isClickable ? 0 : undefined}
      aria-disabled={disabled}
      {...props}
    >
      {/* Header */}
      {header && (
        <div className="px-4 py-3 border-b border-white/5 bg-surface-muted/50">
          {header}
        </div>
      )}

      {/* Content */}
      <div className={paddingStyles[padding]}>{children}</div>

      {/* Footer */}
      {footer && (
        <div className="px-4 py-3 border-t border-white/5 bg-surface-muted/30">
          {footer}
        </div>
      )}
    </div>
  );
}

// Sub-component for card title
export function CardTitle({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <h3 className={clsx('text-lg font-semibold text-ink-base', className)}>
      {children}
    </h3>
  );
}

// Sub-component for card description
export function CardDescription({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p className={clsx('text-sm text-ink-muted mt-1', className)}>
      {children}
    </p>
  );
}

export default Card;
