import { FormEvent, useState } from 'react';

export interface FeedbackFormLabels {
  title: string;
  subtitle: string;
  nameLabel: string;
  nameOptional: string;
  namePlaceholder: string;
  ratingLabel: string;
  ratingOptional: string;
  ratingNone: string;
  ratingHint: string;
  messageLabel: string;
  messagePlaceholder: string;
  submit: string;
  submitting: string;
  counterLabel: (current: number, max: number) => string;
  tooShortError: (min: number) => string;
}

export interface FeedbackFormProps {
  labels: FeedbackFormLabels;
  onSubmit: (payload: {
    message: string;
    rating: number | null;
    authorName: string;
  }) => Promise<void>;
  isSubmitting?: boolean;
  minLength?: number;
  maxLength?: number;
  errorMessage?: string | null;
  successMessage?: string | null;
  defaultName?: string;
}

const RATING_OPTIONS = [1, 2, 3, 4, 5];

export function FeedbackForm({
  labels,
  onSubmit,
  isSubmitting = false,
  minLength = 10,
  maxLength = 2000,
  errorMessage,
  successMessage,
  defaultName = '',
}: FeedbackFormProps) {
  const [message, setMessage] = useState('');
  const [rating, setRating] = useState<number | null>(null);
  const [authorName, setAuthorName] = useState(defaultName);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = message.trim();

    if (trimmed.length < minLength) {
      setLocalError(labels.tooShortError(minLength));
      return;
    }

    setLocalError(null);

    await onSubmit({
      message: trimmed,
      rating,
      authorName: authorName.trim(),
    });
    setMessage('');
    setRating(null);
  };

  const resolvedError = errorMessage ?? localError;

  return (
    <section className="space-y-4 rounded-xl border border-slate-800/70 bg-slate-900/60 p-6 shadow-inner shadow-slate-950/20">
      <header>
        <h2 className="text-lg font-semibold text-slate-100">{labels.title}</h2>
        <p className="mt-1 text-sm text-slate-400">{labels.subtitle}</p>
      </header>

      <form className="space-y-4" onSubmit={handleSubmit}>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm text-slate-200">
            <span>
              {labels.nameLabel}
              <span className="ml-2 text-xs text-slate-500">
                {labels.nameOptional}
              </span>
            </span>
            <input
              type="text"
              value={authorName}
              maxLength={80}
              onChange={(event) => setAuthorName(event.target.value)}
              placeholder={labels.namePlaceholder}
              className="rounded-md border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </label>

          <label className="flex flex-col gap-1 text-sm text-slate-200">
            <span>
              {labels.ratingLabel}
              <span className="ml-2 text-xs text-slate-500">
                {labels.ratingOptional}
              </span>
            </span>
            <select
              value={rating ?? ''}
              onChange={(event) => {
                const value = event.target.value;
                setRating(value ? Number.parseInt(value, 10) : null);
              }}
              className="rounded-md border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              <option value="">{labels.ratingNone}</option>
              {RATING_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
            <span className="text-xs text-slate-500">{labels.ratingHint}</span>
          </label>
        </div>

        <label className="flex flex-col gap-2 text-sm text-slate-200">
          <span>{labels.messageLabel}</span>
          <textarea
            value={message}
            onChange={(event) => {
              if (event.target.value.length <= maxLength) {
                setMessage(event.target.value);
              }
            }}
            rows={6}
            placeholder={labels.messagePlaceholder}
            className="rounded-md border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            maxLength={maxLength}
          />
          <div className="flex justify-end text-xs text-slate-500">
            <span>{labels.counterLabel(message.length, maxLength)}</span>
          </div>
        </label>

        {resolvedError ? (
          <div className="rounded-md border border-rose-500/60 bg-rose-950/50 px-3 py-2 text-sm text-rose-100">
            {resolvedError}
          </div>
        ) : null}

        {successMessage ? (
          <div className="rounded-md border border-emerald-500/60 bg-emerald-950/50 px-3 py-2 text-sm text-emerald-200">
            {successMessage}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? labels.submitting : labels.submit}
        </button>
      </form>
    </section>
  );
}
