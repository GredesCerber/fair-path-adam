import clsx from 'clsx';
import { type ReactNode } from 'react';

export interface SkeletonProps {
  className?: string;
  variant?: 'text' | 'circular' | 'rectangular' | 'rounded';
  width?: string | number;
  height?: string | number;
  lines?: number;
}

export function Skeleton({
  className,
  variant = 'text',
  width,
  height,
  lines = 1,
}: SkeletonProps) {
  const baseStyles = 'shimmer bg-surface-muted';
  
  const variantStyles = {
    text: 'rounded h-4 w-full',
    circular: 'rounded-full',
    rectangular: 'rounded-none',
    rounded: 'rounded-lg',
  };

  const style: React.CSSProperties = {
    width: width ?? (variant === 'circular' ? height : undefined),
    height: height ?? (variant === 'circular' ? width : undefined),
  };

  if (variant === 'text' && lines > 1) {
    return (
      <div className={clsx('space-y-2', className)}>
        {Array.from({ length: lines }).map((_, i) => (
          <div
            key={i}
            className={clsx(baseStyles, variantStyles.text)}
            style={{
              width: i === lines - 1 ? '75%' : '100%',
            }}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      className={clsx(baseStyles, variantStyles[variant], className)}
      style={style}
      aria-hidden="true"
    />
  );
}

// Card skeleton preset
export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div
      className={clsx(
        'bg-surface-elevated rounded-card p-4 space-y-4',
        className
      )}
    >
      <div className="flex items-center gap-3">
        <Skeleton variant="circular" width={40} height={40} />
        <div className="flex-1 space-y-2">
          <Skeleton width="60%" height={16} variant="rounded" />
          <Skeleton width="40%" height={12} variant="rounded" />
        </div>
      </div>
      <Skeleton lines={3} />
      <div className="flex gap-2">
        <Skeleton width={80} height={32} variant="rounded" />
        <Skeleton width={80} height={32} variant="rounded" />
      </div>
    </div>
  );
}

// Avatar skeleton
export function SkeletonAvatar({
  size = 40,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <Skeleton
      variant="circular"
      width={size}
      height={size}
      className={className}
    />
  );
}

// List item skeleton
export function SkeletonListItem({ className }: { className?: string }) {
  return (
    <div
      className={clsx(
        'flex items-center gap-3 p-3 bg-surface-elevated rounded-lg',
        className
      )}
    >
      <SkeletonAvatar size={48} />
      <div className="flex-1 space-y-2">
        <Skeleton width="70%" height={16} variant="rounded" />
        <Skeleton width="50%" height={12} variant="rounded" />
      </div>
    </div>
  );
}

export default Skeleton;
