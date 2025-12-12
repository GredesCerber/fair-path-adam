import { forwardRef, type TextareaHTMLAttributes, type ChangeEvent, useState } from 'react';
import clsx from 'clsx';
import { Button } from '../ui/Button';

export interface MobileAnswerInputProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'> {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  isSubmitting?: boolean;
  isSubmitted?: boolean;
  minLength?: number;
  maxLength?: number;
  placeholder?: string;
  submitLabel?: string;
  submittedLabel?: string;
  className?: string;
}

export const MobileAnswerInput = forwardRef<HTMLTextAreaElement, MobileAnswerInputProps>(
  (
    {
      value,
      onChange,
      onSubmit,
      isSubmitting = false,
      isSubmitted = false,
      minLength = 10,
      maxLength = 1000,
      placeholder = 'Напишите ваш ответ...',
      submitLabel = 'Отправить',
      submittedLabel = 'Отправлено ✓',
      className,
      ...props
    },
    ref
  ) => {
    const [isFocused, setIsFocused] = useState(false);
    const currentLength = value.length;
    const isValid = currentLength >= minLength && currentLength <= maxLength;
    const isDisabled = isSubmitting || isSubmitted || !isValid;
    
    const handleChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
      onChange(e.target.value);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      // Submit on Enter (without Shift)
      if (e.key === 'Enter' && !e.shiftKey && isValid && !isDisabled) {
        e.preventDefault();
        onSubmit();
      }
    };

    return (
      <div className={clsx('flex flex-col', className)}>
        {/* Textarea */}
        <div className="relative">
          <textarea
            ref={ref}
            value={value}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            placeholder={placeholder}
            disabled={isSubmitted}
            maxLength={maxLength}
            rows={4}
            className={clsx(
              'w-full px-4 py-3 rounded-card resize-none',
              'bg-surface-muted text-ink-base placeholder:text-ink-subtle',
              'border-2 transition-colors duration-250',
              'focus:outline-none',
              // States
              isSubmitted
                ? 'border-success-500/50 bg-success-500/10'
                : isFocused
                  ? 'border-primary-500 ring-2 ring-primary-500/20'
                  : 'border-transparent',
              // Disabled
              isSubmitted && 'cursor-not-allowed opacity-70'
            )}
            aria-describedby="answer-hint"
            {...props}
          />
          
          {/* Submitted overlay */}
          {isSubmitted && (
            <div className="absolute inset-0 flex items-center justify-center bg-success-500/5 rounded-card">
              <span className="flex items-center gap-2 text-success-500 font-medium">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                {submittedLabel}
              </span>
            </div>
          )}
        </div>

        {/* Footer: hints + submit button */}
        <div className="flex items-center justify-between gap-3 mt-3">
          {/* Character count */}
          <div className="flex items-center gap-2 text-xs">
            <span
              id="answer-hint"
              className={clsx(
                'transition-colors',
                currentLength < minLength
                  ? 'text-warning-500'
                  : currentLength >= maxLength
                    ? 'text-error-500'
                    : 'text-ink-subtle'
              )}
            >
              {currentLength}/{maxLength}
            </span>
            
            {currentLength < minLength && (
              <span className="text-ink-subtle">
                (мин. {minLength})
              </span>
            )}
          </div>

          {/* Submit button */}
          <Button
            variant={isSubmitted ? 'success' : 'primary'}
            size="md"
            onClick={onSubmit}
            disabled={isDisabled}
            loading={isSubmitting}
            className="min-w-[120px]"
          >
            {isSubmitted ? submittedLabel : submitLabel}
          </Button>
        </div>
        
        {/* Hint */}
        <p className="text-xs text-ink-subtle mt-2">
          Enter — отправить, Shift+Enter — новая строка
        </p>
      </div>
    );
  }
);

MobileAnswerInput.displayName = 'MobileAnswerInput';

export default MobileAnswerInput;
