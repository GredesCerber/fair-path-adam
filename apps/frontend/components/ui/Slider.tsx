import clsx from 'clsx';

export type SliderSize = 'sm' | 'md' | 'lg';

export interface SliderProps {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (value: number) => void;
  label?: string;
  showValue?: boolean;
  disabled?: boolean;
  size?: SliderSize;
  color?: 'primary' | 'success' | 'warning' | 'error';
  className?: string;
  id?: string;
}

const sizeStyles: Record<SliderSize, { track: string; thumb: string }> = {
  sm: {
    track: 'h-1',
    thumb: 'h-4 w-4 -mt-1.5',
  },
  md: {
    track: 'h-2',
    thumb: 'h-5 w-5 -mt-1.5',
  },
  lg: {
    track: 'h-3',
    thumb: 'h-6 w-6 -mt-1.5',
  },
};

const colorStyles: Record<NonNullable<SliderProps['color']>, string> = {
  primary: 'bg-primary-500',
  success: 'bg-success-500',
  warning: 'bg-warning-500',
  error: 'bg-error-500',
};

export function Slider({
  value,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  label,
  showValue = true,
  disabled = false,
  size = 'md',
  color = 'primary',
  className,
  id,
}: SliderProps) {
  const sliderId = id || `slider-${Math.random().toString(36).slice(2, 9)}`;
  const percentage = ((value - min) / (max - min)) * 100;
  const styles = sizeStyles[size];

  return (
    <div className={clsx('w-full', className)}>
      {/* Label & Value */}
      {(label || showValue) && (
        <div className="flex items-center justify-between mb-2">
          {label && (
            <label
              htmlFor={sliderId}
              className="text-sm font-medium text-ink-base"
            >
              {label}
            </label>
          )}
          {showValue && (
            <span className="text-sm font-mono text-ink-muted">
              {value.toFixed(step < 1 ? 1 : 0)}
            </span>
          )}
        </div>
      )}

      {/* Slider */}
      <div className="relative">
        {/* Track background */}
        <div
          className={clsx(
            'w-full rounded-full bg-surface-muted',
            styles.track
          )}
        />

        {/* Filled track */}
        <div
          className={clsx(
            'absolute top-0 left-0 rounded-full transition-all',
            styles.track,
            colorStyles[color],
            disabled && 'opacity-50'
          )}
          style={{ width: `${percentage}%` }}
        />

        {/* Native input (for accessibility) */}
        <input
          id={sliderId}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          disabled={disabled}
          className={clsx(
            'absolute inset-0 w-full cursor-pointer opacity-0',
            'focus-visible:opacity-100',
            disabled && 'cursor-not-allowed'
          )}
          style={{ height: '100%' }}
        />

        {/* Custom thumb */}
        <div
          className={clsx(
            'absolute top-1/2 rounded-full shadow-md',
            'border-2 border-white',
            'pointer-events-none transition-all',
            styles.thumb,
            colorStyles[color],
            disabled && 'opacity-50'
          )}
          style={{ left: `calc(${percentage}% - ${size === 'sm' ? 8 : size === 'md' ? 10 : 12}px)` }}
        />
      </div>

      {/* Min/Max labels */}
      <div className="flex items-center justify-between mt-1">
        <span className="text-xs text-ink-subtle">{min}</span>
        <span className="text-xs text-ink-subtle">{max}</span>
      </div>
    </div>
  );
}

export default Slider;
