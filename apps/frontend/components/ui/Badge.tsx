import { type ReactNode } from 'react';
import clsx from 'clsx';

export type BadgeVariant = 'default' | 'primary' | 'success' | 'warning' | 'error' | 'info';
export type BadgeSize = 'sm' | 'md' | 'lg';

export interface BadgeProps {
  variant?: BadgeVariant;
  size?: BadgeSize;
  icon?: ReactNode;
  dot?: boolean;
  children: ReactNode;
  className?: string;
}

const variantStyles: Record<BadgeVariant, string> = {
  default: 'bg-surface-muted text-ink-muted',
  primary: 'bg-primary-500/20 text-primary-400',
  success: 'bg-success-500/20 text-success-400',
  warning: 'bg-warning-500/20 text-warning-400',
  error: 'bg-error-500/20 text-error-400',
  info: 'bg-blue-500/20 text-blue-400',
};

const dotStyles: Record<BadgeVariant, string> = {
  default: 'bg-ink-muted',
  primary: 'bg-primary-500',
  success: 'bg-success-500',
  warning: 'bg-warning-500',
  error: 'bg-error-500',
  info: 'bg-blue-500',
};

const sizeStyles: Record<BadgeSize, string> = {
  sm: 'px-1.5 py-0.5 text-xs',
  md: 'px-2 py-1 text-xs',
  lg: 'px-2.5 py-1.5 text-sm',
};

export function Badge({
  variant = 'default',
  size = 'md',
  icon,
  dot = false,
  children,
  className,
}: BadgeProps) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 font-medium rounded-badge',
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
    >
      {/* Dot indicator */}
      {dot && (
        <span
          className={clsx('h-1.5 w-1.5 rounded-full', dotStyles[variant])}
          aria-hidden="true"
        />
      )}

      {/* Icon */}
      {!dot && icon && (
        <span className="flex-shrink-0" aria-hidden="true">
          {icon}
        </span>
      )}

      {children}
    </span>
  );
}

export default Badge;
