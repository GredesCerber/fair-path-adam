import { useState, useEffect, useCallback, useRef, type ChangeEvent } from 'react';
import clsx from 'clsx';
import { Button, Card } from '@fairpath/ui';

import { roomSubtleText, roomSurfaces } from './styles';

const AUTOSAVE_KEY_PREFIX = 'fairpath.answerDraft.';
const AUTOSAVE_DEBOUNCE_MS = 1000;

export interface AnswerPanelProps {
  /** Assignment ID for autosave key */
  assignmentId?: string | null;
  /** Current answer text */
  value: string;
  /** Change handler */
  onChange: (value: string) => void;
  /** Submit handler */
  onSubmit: () => void;
  /** Maximum character length */
  maxLength?: number;
  /** Minimum character length for validation */
  minLength?: number;
  /** Submit button disabled state */
  disabled?: boolean;
  /** Is submission pending */
  isPending?: boolean;
  /** Error message */
  error?: string | null;
  /** Already submitted answer (locks input) */
  existingAnswer?: string | null;
  /** Placeholder text */
  placeholder?: string;
  /** Submit button label */
  submitLabel?: string;
  /** Pending button label */
  pendingLabel?: string;
  /** Character count label */
  charCountLabel?: string;
  /** Locked state label */
  lockedLabel?: string;
  /** Enable autosave to localStorage */
  enableAutosave?: boolean;
}

/**
 * AnswerPanel provides a multiline text input for answers with autosave.
 */
export function AnswerPanel({
  assignmentId,
  value,
  onChange,
  onSubmit,
  maxLength = 2000,
  minLength = 5,
  disabled = false,
  isPending = false,
  error = null,
  existingAnswer = null,
  placeholder = 'Опишите ваше решение...',
  submitLabel = 'Отправить ответ',
  pendingLabel = 'Отправляем...',
  charCountLabel = '{{count}} / {{max}} символов',
  lockedLabel = 'Ответ уже отправлен',
  enableAutosave = true,
}: AnswerPanelProps) {
  const [localValue, setLocalValue] = useState(value);
  const autosaveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isLocked = Boolean(existingAnswer);

  // Sync with external value
  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  // Load autosaved draft on mount
  useEffect(() => {
    if (!enableAutosave || !assignmentId || existingAnswer) {
      return;
    }

    try {
      const saved = localStorage.getItem(`${AUTOSAVE_KEY_PREFIX}${assignmentId}`);
      if (saved && !value) {
        onChange(saved);
      }
    } catch {
      // Ignore localStorage errors
    }
  }, [assignmentId, enableAutosave, existingAnswer, onChange, value]);

  // Autosave effect
  useEffect(() => {
    if (!enableAutosave || !assignmentId || isLocked) {
      return;
    }

    if (autosaveTimeoutRef.current) {
      clearTimeout(autosaveTimeoutRef.current);
    }

    autosaveTimeoutRef.current = setTimeout(() => {
      try {
        if (localValue.trim()) {
          localStorage.setItem(`${AUTOSAVE_KEY_PREFIX}${assignmentId}`, localValue);
        } else {
          localStorage.removeItem(`${AUTOSAVE_KEY_PREFIX}${assignmentId}`);
        }
      } catch {
        // Ignore localStorage errors
      }
    }, AUTOSAVE_DEBOUNCE_MS);

    return () => {
      if (autosaveTimeoutRef.current) {
        clearTimeout(autosaveTimeoutRef.current);
      }
    };
  }, [assignmentId, enableAutosave, isLocked, localValue]);

  // Clear autosaved draft after successful submission
  useEffect(() => {
    if (existingAnswer && assignmentId && enableAutosave) {
      try {
        localStorage.removeItem(`${AUTOSAVE_KEY_PREFIX}${assignmentId}`);
      } catch {
        // Ignore localStorage errors
      }
    }
  }, [assignmentId, enableAutosave, existingAnswer]);

  const handleChange = useCallback(
    (e: ChangeEvent<HTMLTextAreaElement>) => {
      const newValue = e.target.value;
      setLocalValue(newValue);
      onChange(newValue);
    },
    [onChange],
  );

  const handleSubmit = useCallback(() => {
    if (localValue.trim().length < minLength || disabled || isPending || isLocked) {
      return;
    }
    onSubmit();
  }, [disabled, isPending, isLocked, localValue, minLength, onSubmit]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && e.ctrlKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const charCount = localValue.length;
  const isOverLimit = maxLength > 0 && charCount > maxLength;
  const isTooShort = localValue.trim().length < minLength;
  const canSubmit = !disabled && !isPending && !isLocked && !isOverLimit && !isTooShort;

  const charCountText = charCountLabel
    .replace('{{count}}', String(charCount))
    .replace('{{max}}', String(maxLength));

  return (
    <Card className={clsx(roomSurfaces.primary, 'overflow-hidden')}>
      <div className="space-y-4 p-5">
        {/* Locked state */}
        {isLocked ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-emerald-300">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span className="text-sm font-medium">{lockedLabel}</span>
            </div>
            <div className="rounded-xl border border-slate-800/60 bg-slate-900/70 p-4">
              <p className="text-sm text-slate-200 whitespace-pre-wrap">{existingAnswer}</p>
            </div>
          </div>
        ) : (
          <>
            {/* Text area */}
            <textarea
              className={clsx(
                'w-full min-h-[150px] resize-none rounded-2xl border bg-slate-950/80 p-4 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-1',
                isOverLimit
                  ? 'border-rose-500/50 focus:border-rose-500 focus:ring-rose-500/30'
                  : 'border-slate-800/60 focus:border-emerald-500 focus:ring-emerald-500/30',
              )}
              value={localValue}
              onChange={handleChange}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              disabled={disabled || isPending}
              maxLength={maxLength > 0 ? maxLength + 100 : undefined}
            />

            {/* Character count and hints */}
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className={isOverLimit ? 'text-rose-400' : roomSubtleText}>
                  {charCountText}
                </span>
                {isTooShort && localValue.length > 0 && (
                  <span className="text-amber-400">
                    Минимум {minLength} символов
                  </span>
                )}
              </div>
              <span className={roomSubtleText}>Ctrl+Enter для отправки</span>
            </div>

            {/* Error */}
            {error && (
              <p className="text-xs text-rose-400">{error}</p>
            )}

            {/* Submit button */}
            <Button
              className="w-full h-11"
              onClick={handleSubmit}
              disabled={!canSubmit}
            >
              {isPending ? (
                <>
                  <svg className="w-4 h-4 mr-2 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  {pendingLabel}
                </>
              ) : (
                <>
                  <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                  {submitLabel}
                </>
              )}
            </Button>
          </>
        )}
      </div>
    </Card>
  );
}
