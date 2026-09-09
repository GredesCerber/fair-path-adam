import React from 'react';
import clsx from 'clsx';

export interface AvatarProps {
  src?: string;
  alt?: string;
  name?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  fallback?: string;
  status?: 'online' | 'offline' | 'away';
  className?: string;
}

export function Avatar({
  src,
  alt,
  name,
  size = 'md',
  fallback,
  status,
  className,
}: AvatarProps) {
  // Generate fallback from name if provided
  const displayFallback = fallback || (name ? name[0].toUpperCase() : '?');
  const [imageError, setImageError] = React.useState(false);
  
  const sizeStyles = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
    xl: 'w-16 h-16 text-lg',
  };
  
  const statusSizeStyles = {
    sm: 'w-2 h-2',
    md: 'w-2.5 h-2.5',
    lg: 'w-3 h-3',
    xl: 'w-4 h-4',
  };
  
  const statusColorStyles = {
    online: 'bg-green-500',
    offline: 'bg-gray-400',
    away: 'bg-yellow-500',
  };
  
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };
  
  const showFallback = !src || imageError;
  
  return (
    <div className={clsx('relative inline-block', className)}>
      <div
        className={clsx(
          'flex items-center justify-center rounded-full overflow-hidden',
          'bg-primary text-white font-semibold',
          sizeStyles[size]
        )}
      >
        {!showFallback ? (
          <img
            src={src}
            alt={alt || name || displayFallback || 'Avatar'}
            className="w-full h-full object-cover"
            onError={() => setImageError(true)}
          />
        ) : (
          <span>{getInitials(displayFallback)}</span>
        )}
      </div>
      
      {status && (
        <span
          className={clsx(
            'absolute bottom-0 right-0 rounded-full border-2 border-background',
            statusSizeStyles[size],
            statusColorStyles[status]
          )}
          aria-label={`Status: ${status}`}
        />
      )}
    </div>
  );
}
