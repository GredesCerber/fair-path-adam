import clsx from 'clsx';

export type SpinnerSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export interface SpinnerProps {
  size?: SpinnerSize;
  color?: 'primary' | 'white' | 'current';
  label?: string;
  className?: string;
}

const sizeStyles: Record<SpinnerSize, string> = {
  xs: 'h-3 w-3',
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-8 w-8',
  xl: 'h-12 w-12',
};

const colorStyles: Record<NonNullable<SpinnerProps['color']>, string> = {
  primary: 'text-primary-500',
  white: 'text-white',
  current: 'text-current',
};

export function Spinner({
  size = 'md',
  color = 'primary',
  label = 'Loading...',
  className,
}: SpinnerProps) {
  return (
    <div
      className={clsx('inline-flex items-center justify-center', className)}
      role="status"
      aria-label={label}
    >
      <svg
        className={clsx(
          'animate-spin',
          sizeStyles[size],
          colorStyles[color]
        )}
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <circle
          className="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="4"
        />
        <path
          className="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
        />
      </svg>
      <span className="sr-only">{label}</span>
    </div>
  );
}

export default Spinner;
