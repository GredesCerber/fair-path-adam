import { type ReactNode } from 'react';
import clsx from 'clsx';

export interface BottomNavItem {
  id: string;
  label: string;
  icon: ReactNode;
  badge?: number | string;
}

export interface BottomNavProps {
  items: BottomNavItem[];
  activeId: string;
  onChange: (id: string) => void;
  className?: string;
}

export function BottomNav({ items, activeId, onChange, className }: BottomNavProps) {
  return (
    <nav
      className={clsx(
        'fixed bottom-0 left-0 right-0 z-header',
        'bg-surface-elevated/95 backdrop-blur-lg',
        'border-t border-white/5',
        'safe-area-bottom',
        // Only show on mobile
        'md:hidden',
        className
      )}
      role="navigation"
      aria-label="Main navigation"
    >
      <ul className="flex items-stretch justify-around h-16 px-2">
        {items.map((item) => {
          const isActive = item.id === activeId;
          
          return (
            <li key={item.id} className="flex-1">
              <button
                type="button"
                onClick={() => onChange(item.id)}
                className={clsx(
                  'w-full h-full flex flex-col items-center justify-center gap-1',
                  'transition-colors duration-200',
                  'min-w-touch',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500',
                  isActive
                    ? 'text-primary-500'
                    : 'text-ink-subtle hover:text-ink-muted'
                )}
                aria-current={isActive ? 'page' : undefined}
                aria-label={item.label}
              >
                {/* Icon container with badge */}
                <span className="relative">
                  <span className="block h-6 w-6">{item.icon}</span>
                  
                  {/* Badge */}
                  {item.badge !== undefined && (
                    <span
                      className={clsx(
                        'absolute -top-1 -right-1 min-w-[18px] h-[18px]',
                        'flex items-center justify-center',
                        'text-[10px] font-bold text-white',
                        'bg-error-500 rounded-full px-1'
                      )}
                    >
                      {typeof item.badge === 'number' && item.badge > 99
                        ? '99+'
                        : item.badge}
                    </span>
                  )}
                </span>

                {/* Label */}
                <span
                  className={clsx(
                    'text-xs font-medium truncate max-w-full',
                    isActive && 'font-semibold'
                  )}
                >
                  {item.label}
                </span>

                {/* Active indicator */}
                {isActive && (
                  <span
                    className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-primary-500 rounded-full"
                    aria-hidden="true"
                  />
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export default BottomNav;
