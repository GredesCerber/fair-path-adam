import React from 'react';
import clsx from 'clsx';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
  showCount?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, helperText, showCount, className, maxLength, ...props }, ref) => {
    const [count, setCount] = React.useState(0);
    
    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setCount(e.target.value.length);
      props.onChange?.(e);
    };
    
    return (
      <div className="w-full space-y-1.5">
        {label && (
          <div className="flex items-center justify-between">
            <label htmlFor={props.id} className="block text-sm font-medium">
              {label}
              {props.required && <span className="text-red-500 ml-1">*</span>}
            </label>
            {showCount && maxLength && (
              <span className="text-xs text-secondary">
                {count}/{maxLength}
              </span>
            )}
          </div>
        )}
        
        <textarea
          ref={ref}
          className={clsx(
            'input min-h-[100px] resize-y',
            error && 'border-red-500 focus:ring-red-500',
            className
          )}
          maxLength={maxLength}
          onChange={handleChange}
          {...props}
        />
        
        {error && (
          <p className="text-sm text-red-500">{error}</p>
        )}
        
        {helperText && !error && (
          <p className="text-sm text-secondary">{helperText}</p>
        )}
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';
