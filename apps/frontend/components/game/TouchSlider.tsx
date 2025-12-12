import { useState, useRef, useCallback, useEffect, type TouchEvent as ReactTouchEvent } from 'react';
import clsx from 'clsx';

export interface TouchSliderProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  label?: string;
  showValue?: boolean;
  formatValue?: (value: number) => string;
  color?: 'primary' | 'success' | 'warning' | 'error';
  size?: 'sm' | 'md' | 'lg';
  marks?: { value: number; label?: string }[];
  className?: string;
}

const colors = {
  primary: {
    track: 'bg-primary-500',
    thumb: 'bg-primary-500 ring-primary-500/30',
  },
  success: {
    track: 'bg-success-500',
    thumb: 'bg-success-500 ring-success-500/30',
  },
  warning: {
    track: 'bg-warning-500',
    thumb: 'bg-warning-500 ring-warning-500/30',
  },
  error: {
    track: 'bg-error-500',
    thumb: 'bg-error-500 ring-error-500/30',
  },
};

const sizes = {
  sm: { track: 'h-1', thumb: 'h-4 w-4', label: 'text-xs' },
  md: { track: 'h-2', thumb: 'h-6 w-6', label: 'text-sm' },
  lg: { track: 'h-3', thumb: 'h-8 w-8', label: 'text-base' },
};

export function TouchSlider({
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  disabled = false,
  label,
  showValue = true,
  formatValue = (v) => v.toString(),
  color = 'primary',
  size = 'md',
  marks,
  className,
}: TouchSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [localValue, setLocalValue] = useState(value);

  // Sync local value with prop
  useEffect(() => {
    if (!isDragging) {
      setLocalValue(value);
    }
  }, [value, isDragging]);

  const percentage = ((localValue - min) / (max - min)) * 100;

  const calculateValue = useCallback(
    (clientX: number) => {
      if (!trackRef.current) return value;

      const rect = trackRef.current.getBoundingClientRect();
      const x = clientX - rect.left;
      const percent = Math.max(0, Math.min(1, x / rect.width));
      const rawValue = min + percent * (max - min);
      const steppedValue = Math.round(rawValue / step) * step;
      return Math.max(min, Math.min(max, steppedValue));
    },
    [min, max, step, value]
  );

  const handleTouchStart = (e: ReactTouchEvent) => {
    if (disabled) return;
    setIsDragging(true);
    const newValue = calculateValue(e.touches[0].clientX);
    setLocalValue(newValue);
  };

  const handleTouchMove = (e: ReactTouchEvent) => {
    if (disabled || !isDragging) return;
    e.preventDefault();
    const newValue = calculateValue(e.touches[0].clientX);
    setLocalValue(newValue);
  };

  const handleTouchEnd = () => {
    if (isDragging) {
      onChange(localValue);
      setIsDragging(false);
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    if (disabled) return;
    const newValue = calculateValue(e.clientX);
    setLocalValue(newValue);
    onChange(newValue);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;

    let newValue = value;
    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowUp':
        newValue = Math.min(max, value + step);
        break;
      case 'ArrowLeft':
      case 'ArrowDown':
        newValue = Math.max(min, value - step);
        break;
      case 'Home':
        newValue = min;
        break;
      case 'End':
        newValue = max;
        break;
      default:
        return;
    }

    e.preventDefault();
    setLocalValue(newValue);
    onChange(newValue);
  };

  const colorStyles = colors[color];
  const sizeStyles = sizes[size];

  return (
    <div className={clsx('space-y-2', className)}>
      {/* Label + value */}
      {(label || showValue) && (
        <div className="flex items-center justify-between">
          {label && (
            <label className={clsx('text-ink-base font-medium', sizeStyles.label)}>
              {label}
            </label>
          )}
          {showValue && (
            <span
              className={clsx(
                'font-mono font-bold tabular-nums',
                sizeStyles.label,
                isDragging ? 'text-primary-400 scale-110' : 'text-ink-muted',
                'transition-all'
              )}
            >
              {formatValue(localValue)}
            </span>
          )}
        </div>
      )}

      {/* Slider track */}
      <div
        ref={trackRef}
        className={clsx(
          'relative rounded-full bg-surface-muted cursor-pointer',
          sizeStyles.track,
          disabled && 'opacity-50 cursor-not-allowed'
        )}
        onClick={handleClick}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        role="slider"
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={localValue}
        aria-disabled={disabled}
        tabIndex={disabled ? -1 : 0}
        onKeyDown={handleKeyDown}
      >
        {/* Filled track */}
        <div
          className={clsx('absolute inset-y-0 left-0 rounded-full transition-all', colorStyles.track)}
          style={{ width: `${percentage}%` }}
        />

        {/* Thumb */}
        <div
          className={clsx(
            'absolute top-1/2 -translate-y-1/2 -translate-x-1/2 rounded-full',
            'shadow-md transition-transform',
            colorStyles.thumb,
            sizeStyles.thumb,
            isDragging && 'scale-125 ring-4',
            !isDragging && 'hover:scale-110 ring-2',
            'focus-visible:ring-4 focus-visible:outline-none'
          )}
          style={{ left: `${percentage}%` }}
        />

        {/* Marks */}
        {marks && marks.length > 0 && (
          <div className="absolute inset-x-0 top-full mt-2">
            {marks.map((mark) => {
              const markPercent = ((mark.value - min) / (max - min)) * 100;
              return (
                <div
                  key={mark.value}
                  className="absolute -translate-x-1/2"
                  style={{ left: `${markPercent}%` }}
                >
                  <div className="w-1 h-1 rounded-full bg-ink-subtle mx-auto" />
                  {mark.label && (
                    <span className="text-xs text-ink-subtle mt-1 block text-center whitespace-nowrap">
                      {mark.label}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default TouchSlider;
