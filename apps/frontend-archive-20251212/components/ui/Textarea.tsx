import { forwardRef, type TextareaHTMLAttributes, useState } from 'react';
import clsx from 'clsx';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
  maxLength?: number;
  showCount?: boolean;
  resize?: 'none' | 'vertical' | 'horizontal' | 'both';
  fullWidth?: boolean;
}

const resizeStyles = {
  none: 'resize-none',
  vertical: 'resize-y',
  horizontal: 'resize-x',
  both: 'resize',
};

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      label,
      error,
      hint,
      maxLength,
      showCount = false,
      resize = 'vertical',
      fullWidth = true,
      className,
      id,
      disabled,
      value,
      ...props
    },
    ref
  ) => {
    const [isFocused, setIsFocused] = useState(false);
    const textareaId = id || `textarea-${Math.random().toString(36).slice(2, 9)}`;
    const hasError = Boolean(error);
    const currentLength = String(value ?? '').length;

    return (
      <div className={clsx('flex flex-col gap-1.5', fullWidth && 'w-full')}>
        {/* Label */}
        {label && (
          <label
            htmlFor={textareaId}
            className="text-sm font-medium text-ink-base"
          >
            {label}
          </label>
        )}

        {/* Textarea */}
        <textarea
          ref={ref}
          id={textareaId}
          disabled={disabled}
          value={value}
          maxLength={maxLength}
          className={clsx(
            'w-full px-4 py-3 bg-surface-muted text-ink-base rounded-input',
            'border-2 transition-colors duration-250',
            'placeholder:text-ink-subtle',
            'focus:outline-none',
            'min-h-[120px]',
            resizeStyles[resize],
            // States
            hasError
              ? 'border-error-500 focus:border-error-500 focus:ring-2 focus:ring-error-500/20'
              : 'border-transparent focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20',
            // Disabled
            disabled && 'opacity-50 cursor-not-allowed',
            className
          )}
          aria-invalid={hasError}
          aria-describedby={
            error ? `${textareaId}-error` : hint ? `${textareaId}-hint` : undefined
          }
          onFocus={(e) => {
            setIsFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            props.onBlur?.(e);
          }}
          {...props}
        />

        {/* Footer: Error/Hint + Counter */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1">
            {/* Error message */}
            {error && (
              <p
                id={`${textareaId}-error`}
                className="text-sm text-error-500 flex items-center gap-1"
                role="alert"
              >
                <svg
                  className="h-4 w-4 flex-shrink-0"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                    clipRule="evenodd"
                  />
                </svg>
                {error}
              </p>
            )}

            {/* Hint */}
            {!error && hint && (
              <p id={`${textareaId}-hint`} className="text-sm text-ink-subtle">
                {hint}
              </p>
            )}
          </div>

          {/* Character count */}
          {showCount && maxLength && (
            <span
              className={clsx(
                'text-xs flex-shrink-0',
                currentLength >= maxLength ? 'text-error-500' : 'text-ink-subtle'
              )}
            >
              {currentLength}/{maxLength}
            </span>
          )}
        </div>
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';

export default Textarea;
