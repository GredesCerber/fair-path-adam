import { type ReactNode, forwardRef, type HTMLAttributes } from 'react';
import clsx from 'clsx';

export interface HeaderProps extends HTMLAttributes<HTMLElement> {
  leftContent?: ReactNode;
  centerContent?: ReactNode;
  rightContent?: ReactNode;
  title?: string;
  subtitle?: string;
  transparent?: boolean;
  sticky?: boolean;
  bordered?: boolean;
}

export const Header = forwardRef<HTMLElement, HeaderProps>(
  (
    {
      leftContent,
      centerContent,
      rightContent,
      title,
      subtitle,
      transparent = false,
      sticky = true,
      bordered = true,
      className,
      ...props
    },
    ref
  ) => {
    return (
      <header
        ref={ref}
        className={clsx(
          'z-header',
          // Position
          sticky ? 'sticky top-0' : 'relative',
          // Background
          transparent
            ? 'bg-transparent'
            : 'bg-surface-elevated/95 backdrop-blur-lg',
          // Border
          bordered && !transparent && 'border-b border-white/5',
          // Safe area
          'safe-area-top',
          className
        )}
        {...props}
      >
        <div className="flex items-center justify-between h-14 sm:h-16 px-4 sm:px-6">
          {/* Left section */}
          <div className="flex items-center gap-3 min-w-0 flex-1">
            {leftContent}
          </div>

          {/* Center section */}
          {(centerContent || title) && (
            <div className="flex flex-col items-center justify-center flex-shrink-0 px-4">
              {centerContent || (
                <>
                  {title && (
                    <h1 className="text-base sm:text-lg font-semibold text-ink-base truncate">
                      {title}
                    </h1>
                  )}
                  {subtitle && (
                    <p className="text-xs text-ink-muted truncate">{subtitle}</p>
                  )}
                </>
              )}
            </div>
          )}

          {/* Right section */}
          <div className="flex items-center justify-end gap-3 min-w-0 flex-1">
            {rightContent}
          </div>
        </div>
      </header>
    );
  }
);

Header.displayName = 'Header';

// Icon button for header actions
export interface HeaderIconButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: ReactNode;
  badge?: number | string;
  label: string;
}

export function HeaderIconButton({
  icon,
  badge,
  label,
  className,
  ...props
}: HeaderIconButtonProps) {
  return (
    <button
      type="button"
      className={clsx(
        'relative p-2 rounded-lg',
        'text-ink-muted hover:text-ink-base',
        'hover:bg-surface-muted active:bg-surface-muted',
        'transition-colors duration-200',
        'min-h-touch min-w-touch flex items-center justify-center',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
        className
      )}
      aria-label={label}
      {...props}
    >
      <span className="h-5 w-5">{icon}</span>
      
      {badge !== undefined && (
        <span
          className={clsx(
            'absolute top-1 right-1 min-w-[16px] h-[16px]',
            'flex items-center justify-center',
            'text-[10px] font-bold text-white',
            'bg-error-500 rounded-full px-1'
          )}
        >
          {typeof badge === 'number' && badge > 99 ? '99+' : badge}
        </span>
      )}
    </button>
  );
}

export default Header;
