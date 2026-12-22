import React, { useId } from 'react';
import clsx from 'clsx';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string | null;
  hint?: string;
  hideLabel?: boolean;
}

export function Input({
  label,
  error,
  hint,
  hideLabel = false,
  className,
  id,
  ...props
}: InputProps) {
  const generated = useId();
  const inputId = id ?? generated;
  const noteId = `${inputId}-note`;
  const note = error || hint;

  return (
    <div className="w-full space-y-1.5">
      <label
        htmlFor={inputId}
        className={clsx('block text-sm font-medium', hideLabel && 'sr-only')}
      >
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? noteId : undefined}
        className={clsx('input', error && 'border-destructive', className)}
        {...props}
      />
      {note && (
        <p
          id={noteId}
          role={error ? 'alert' : undefined}
          className={clsx('text-sm', error ? 'text-destructive' : 'text-secondary')}
        >
          {note}
        </p>
      )}
    </div>
  );
}
