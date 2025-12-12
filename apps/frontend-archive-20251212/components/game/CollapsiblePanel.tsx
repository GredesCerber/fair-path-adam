import { useState, type ReactNode } from 'react';
import clsx from 'clsx';

export interface CollapsiblePanelProps {
  title: string;
  icon?: ReactNode;
  badge?: ReactNode;
  defaultExpanded?: boolean;
  disabled?: boolean;
  variant?: 'default' | 'outlined' | 'ghost';
  children: ReactNode;
  className?: string;
}

export function CollapsiblePanel({
  title,
  icon,
  badge,
  defaultExpanded = false,
  disabled = false,
  variant = 'default',
  children,
  className,
}: CollapsiblePanelProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  const variants = {
    default: 'bg-surface-elevated border border-white/5',
    outlined: 'border border-white/10 bg-transparent',
    ghost: 'bg-transparent',
  };

  return (
    <div className={clsx('rounded-card overflow-hidden', variants[variant], className)}>
      {/* Header / Toggle */}
      <button
        type="button"
        onClick={() => !disabled && setIsExpanded(!isExpanded)}
        disabled={disabled}
        className={clsx(
          'w-full flex items-center justify-between gap-3',
          'px-4 py-3 text-left',
          'transition-colors',
          !disabled && 'hover:bg-surface-muted/50',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500',
          disabled && 'cursor-not-allowed opacity-60'
        )}
        aria-expanded={isExpanded}
      >
        <div className="flex items-center gap-2 min-w-0">
          {icon && (
            <span className="text-ink-muted flex-shrink-0">{icon}</span>
          )}
          <span className="font-medium text-ink-base truncate">{title}</span>
          {badge}
        </div>

        {/* Chevron */}
        <svg
          className={clsx(
            'h-5 w-5 text-ink-muted flex-shrink-0 transition-transform duration-200',
            isExpanded && 'rotate-180'
          )}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Content */}
      <div
        className={clsx(
          'grid transition-[grid-template-rows] duration-300',
          isExpanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
        )}
      >
        <div className="overflow-hidden">
          <div className="px-4 pb-4 pt-1">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

// Accordion group for mutually exclusive panels
export interface AccordionProps {
  children: ReactNode;
  defaultExpandedId?: string;
  allowMultiple?: boolean;
  className?: string;
}

export function Accordion({
  children,
  className,
}: AccordionProps) {
  return (
    <div className={clsx('space-y-2', className)}>
      {children}
    </div>
  );
}

export default CollapsiblePanel;
